"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ListSkeleton } from "@/components/common/loading-state";
import { MemberAvatar } from "@/components/common/member-avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createClient } from "@/lib/supabase/client";
import { getTrip, getTripMembers, getExpenseSplits, type TripMemberWithProfile } from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { checkExactSplit, formatMoney, minorToDecimalString, parseMoneyInput, splitEqual } from "@/lib/money";

const CATEGORY_LABEL: Record<string, string> = {
  accommodation: "Проживание",
  transport: "Транспорт",
  food: "Еда",
  activities: "Развлечения",
  shopping: "Покупки",
  other: "Прочее",
};

interface InitialExpenseValues {
  title: string;
  amountInput: string;
  expenseDate: string;
  payerId: string;
  category: string;
  splitType: "equal" | "exact";
  participantIds: string[];
  exactShares: Record<string, string>;
}

/**
 * Загружает поездку, активных участников и (при редактировании) сам расход,
 * затем передаёт их как начальные значения в ExpenseFormFields. Данные
 * приходят асинхронно, поэтому форма с полями монтируется только когда они
 * готовы — состояние полей инициализируется из props, без useEffect.
 */
export function ExpenseForm({ tripId, expenseId }: { tripId: string; expenseId?: string }) {
  const supabase = createClient();
  const isEdit = Boolean(expenseId);

  const { data: trip } = useQuery({
    queryKey: queryKeys.trip.detail(tripId),
    queryFn: () => getTrip(supabase, tripId),
  });

  const { data: members } = useQuery({
    queryKey: queryKeys.tripMembers.list(tripId),
    queryFn: () => getTripMembers(supabase, tripId),
  });

  const { data: expenseData } = useQuery({
    queryKey: queryKeys.expenses.detail(tripId, expenseId ?? ""),
    queryFn: async () => {
      const { data: expense, error } = await supabase.from("expenses").select("*").eq("id", expenseId!).single();
      if (error) throw error;
      const splits = await getExpenseSplits(supabase, [expense.id]);
      return { expense, splits };
    },
    enabled: isEdit,
  });

  if (!trip || !members || (isEdit && !expenseData)) {
    return <ListSkeleton rows={3} />;
  }

  const activeMembers = members.filter((m) => m.status === "active");
  const baseCurrency = trip.base_currency;

  const initialValues: InitialExpenseValues = expenseData
    ? {
        title: expenseData.expense.title,
        amountInput: minorToDecimalString(expenseData.expense.amount_base_minor, expenseData.expense.currency),
        expenseDate: expenseData.expense.expense_date,
        payerId: expenseData.expense.payer_id,
        category: expenseData.expense.category,
        splitType: expenseData.expense.split_type as "equal" | "exact",
        participantIds: expenseData.splits.map((s) => s.user_id),
        exactShares: Object.fromEntries(
          expenseData.splits.map((s) => [s.user_id, minorToDecimalString(s.share_minor, expenseData.expense.currency)]),
        ),
      }
    : {
        title: "",
        amountInput: "",
        expenseDate: "",
        payerId: activeMembers[0]?.user_id ?? "",
        category: "other",
        splitType: "equal",
        participantIds: activeMembers.map((m) => m.user_id),
        exactShares: {},
      };

  return (
    <ExpenseFormFields
      tripId={tripId}
      expenseId={expenseId}
      baseCurrency={baseCurrency}
      activeMembers={activeMembers}
      initialValues={initialValues}
    />
  );
}

function ExpenseFormFields({
  tripId,
  expenseId,
  baseCurrency,
  activeMembers,
  initialValues,
}: {
  tripId: string;
  expenseId?: string;
  baseCurrency: string;
  activeMembers: TripMemberWithProfile[];
  initialValues: InitialExpenseValues;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();
  const isEdit = Boolean(expenseId);

  const [title, setTitle] = useState(initialValues.title);
  const [amountInput, setAmountInput] = useState(initialValues.amountInput);
  const [expenseDate, setExpenseDate] = useState(initialValues.expenseDate);
  const [payerId, setPayerId] = useState(initialValues.payerId);
  const [category, setCategory] = useState(initialValues.category);
  const [splitType, setSplitType] = useState<"equal" | "exact">(initialValues.splitType);
  const [participantIds, setParticipantIds] = useState<string[]>(initialValues.participantIds);
  const [exactShares, setExactShares] = useState<Record<string, string>>(initialValues.exactShares);

  const parsedAmount = parseMoneyInput(amountInput, baseCurrency);
  const amountError =
    amountInput.trim() === ""
      ? null
      : parsedAmount === null
        ? "Введите число"
        : parsedAmount <= 0
          ? "Сумма должна быть больше нуля"
          : null;
  const totalMinor = parsedAmount !== null && parsedAmount > 0 ? parsedAmount : 0;

  const equalPreview = splitEqual(totalMinor, participantIds);

  const exactShareValues = participantIds.reduce<Record<string, number>>((acc, id) => {
    const parsed = parseMoneyInput(exactShares[id] ?? "", baseCurrency);
    acc[id] = parsed !== null && parsed > 0 ? parsed : 0;
    return acc;
  }, {});
  const { balanced: exactBalanced, remainder } = checkExactSplit(totalMinor, exactShareValues);

  function toggleParticipant(id: string) {
    setParticipantIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  }

  const canSave =
    amountError === null &&
    totalMinor > 0 &&
    participantIds.length > 0 &&
    title.trim() !== "" &&
    payerId !== "" &&
    (splitType === "equal" || exactBalanced);

  const mutation = useMutation({
    mutationFn: async () => {
      const shares = splitType === "equal" ? equalPreview : exactShareValues;
      if (isEdit) {
        const { error } = await supabase.rpc("update_expense", {
          p_expense_id: expenseId!,
          p_payer_id: payerId,
          p_title: title,
          p_category: category,
          p_expense_date: expenseDate,
          p_amount_minor: totalMinor,
          p_split_type: splitType,
          p_shares: shares,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.rpc("create_expense", {
          p_trip_id: tripId,
          p_payer_id: payerId,
          p_title: title,
          p_category: category,
          p_expense_date: expenseDate,
          p_amount_minor: totalMinor,
          p_split_type: splitType,
          p_shares: shares,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.expenses.list(tripId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.balances.detail(tripId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.tripMembers.list(tripId) });
      router.push(`/trips/${tripId}/expenses`);
    },
  });

  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="expense-title">Название</Label>
          <Input
            id="expense-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например, Ужин в Стамбуле"
            data-testid="expense-title"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="expense-amount">Сумма ({baseCurrency})</Label>
            <Input
              id="expense-amount"
              type="text"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              data-testid="expense-amount"
            />
            {amountError && (
              <p className="text-sm text-destructive" data-testid="expense-amount-error">
                {amountError}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="expense-date">Дата</Label>
            <Input
              id="expense-date"
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              data-testid="expense-date"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="expense-payer">Плательщик</Label>
            <Select
              value={payerId}
              items={Object.fromEntries(activeMembers.map((m) => [m.user_id, m.display_name]))}
              onValueChange={(value) => setPayerId(value ?? "")}
            >
              <SelectTrigger id="expense-payer" className="w-full" data-testid="expense-payer">
                <SelectValue placeholder="Выберите плательщика" />
              </SelectTrigger>
              <SelectContent>
                {activeMembers.map((m) => (
                  <SelectItem key={m.user_id} value={m.user_id}>
                    {m.display_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="expense-category">Категория</Label>
            <Select value={category} items={CATEGORY_LABEL} onValueChange={(value) => setCategory(value ?? "other")}>
              <SelectTrigger id="expense-category" className="w-full" data-testid="expense-category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Участники расхода</Label>
          <div className="flex flex-col divide-y overflow-hidden rounded-lg border">
            {activeMembers.map((member) => (
              <label
                key={member.user_id}
                className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm transition-colors hover:bg-muted/60"
              >
                <Checkbox
                  checked={participantIds.includes(member.user_id)}
                  onCheckedChange={() => toggleParticipant(member.user_id)}
                  data-testid={`expense-participant-${member.user_id}`}
                />
                <MemberAvatar name={member.display_name} seed={member.user_id} size="xs" />
                {member.display_name}
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Label>Деление</Label>
          <Tabs value={splitType} onValueChange={(v) => setSplitType(v as "equal" | "exact")}>
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="equal" data-testid="split-equal-tab">
                Поровну
              </TabsTrigger>
              <TabsTrigger value="exact" data-testid="split-exact-tab">
                Точными суммами
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {splitType === "equal" ? (
            <div className="flex flex-col divide-y rounded-lg border bg-muted/30 text-sm">
              {participantIds.map((id) => {
                const member = activeMembers.find((m) => m.user_id === id);
                return (
                  <div key={id} className="flex justify-between px-3 py-2.5">
                    <span>{member?.display_name}</span>
                    <span className="font-medium tabular-nums">{formatMoney(equalPreview[id] ?? 0, baseCurrency)}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {participantIds.map((id) => {
                const member = activeMembers.find((m) => m.user_id === id);
                return (
                  <div key={id} className="flex items-center justify-between gap-3">
                    <span className="text-sm">{member?.display_name}</span>
                    <Input
                      type="text"
                      inputMode="decimal"
                      className="w-32"
                      value={exactShares[id] ?? ""}
                      onChange={(e) => setExactShares((prev) => ({ ...prev, [id]: e.target.value }))}
                      data-testid={`expense-exact-share-${id}`}
                    />
                  </div>
                );
              })}
              <p
                className={`text-sm ${remainder === 0 ? "text-muted-foreground" : "text-destructive"}`}
                data-testid="split-remainder"
              >
                {remainder === 0
                  ? "Сумма долей сходится с суммой расхода"
                  : `Не распределено: ${formatMoney(remainder, baseCurrency)}`}
              </p>
            </div>
          )}
        </div>

        {mutation.isError && (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert" data-testid="expense-submit-error">
            Не удалось сохранить расход. Проверьте данные и попробуйте снова.
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 border-t pt-5 sm:flex-row sm:justify-end">
          <Link href={`/trips/${tripId}/expenses`} className={buttonVariants({ variant: "outline" })}>
            Отмена
          </Link>
          <Button
            disabled={!canSave || mutation.isPending}
            onClick={() => mutation.mutate()}
            data-testid="expense-submit"
          >
            Сохранить
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
