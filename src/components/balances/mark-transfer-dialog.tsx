"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import { minorToDecimalString, parseMoneyInput } from "@/lib/money";

interface MarkTransferDialogProps {
  tripId: string;
  fromUserId: string;
  toUserId: string;
  fromDisplayName: string;
  toDisplayName: string;
  defaultAmountMinor: number;
  baseCurrency: string;
  triggerTestId: string;
}

// BAL-04: отметка перевода — сумма по умолчанию из рекомендации упрощения
// долгов (BR-06), но пользователь может указать частичную сумму.
export function MarkTransferDialog({
  tripId,
  fromUserId,
  toUserId,
  fromDisplayName,
  toDisplayName,
  defaultAmountMinor,
  baseCurrency,
  triggerTestId,
}: MarkTransferDialogProps) {
  const [open, setOpen] = useState(false);
  const [amountInput, setAmountInput] = useState(() => minorToDecimalString(defaultAmountMinor, baseCurrency));
  const [settledOn, setSettledOn] = useState(() => new Date().toISOString().slice(0, 10));
  const queryClient = useQueryClient();
  const supabase = createClient();

  const parsedAmount = parseMoneyInput(amountInput, baseCurrency);
  const amountError =
    parsedAmount === null ? "Введите число" : parsedAmount <= 0 ? "Сумма должна быть больше нуля" : null;

  const mutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("create_transfer", {
        p_trip_id: tripId,
        p_from_user: fromUserId,
        p_to_user: toUserId,
        p_amount_minor: parsedAmount!,
        p_settled_on: settledOn,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.balances.detail(tripId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.tripMembers.list(tripId) });
      setOpen(false);
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" data-testid={triggerTestId} />}>
        Отметить выполненным
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Отметить перевод</DialogTitle>
          <DialogDescription>
            {fromDisplayName} → {toDisplayName}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="transfer-amount">Сумма ({baseCurrency})</Label>
            <Input
              id="transfer-amount"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              inputMode="decimal"
              data-testid="transfer-amount"
            />
            {amountError && <p className="text-sm text-destructive">{amountError}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="transfer-date">Дата</Label>
            <Input
              id="transfer-date"
              type="date"
              value={settledOn}
              onChange={(e) => setSettledOn(e.target.value)}
              data-testid="transfer-date"
            />
          </div>
          {mutation.isError && <p className="text-sm text-destructive">Не удалось отметить перевод</p>}
        </div>
        <DialogFooter>
          <Button
            disabled={amountError !== null || mutation.isPending}
            onClick={() => mutation.mutate()}
            data-testid="transfer-confirm"
          >
            Подтвердить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
