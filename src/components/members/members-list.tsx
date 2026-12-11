"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, Copy, UserPlus } from "lucide-react";
import { MemberAvatar } from "@/components/common/member-avatar";
import { SignedAmount } from "@/components/common/signed-amount";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TripHeader, TripPageBody } from "@/components/trips/trip-header";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { getTrip } from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { useCurrentUserId } from "@/hooks/use-current-user";
import { useTripBalances } from "@/hooks/use-trip-balances";
import { LeaveTripButton } from "@/components/members/leave-trip-button";
import { MemberActions } from "@/components/members/member-actions";

const ROLE_LABEL: Record<string, string> = {
  organizer: "Организатор",
  member: "Участник",
  observer: "Наблюдатель",
};

export function MembersList({ tripId }: { tripId: string }) {
  const supabase = createClient();
  const userId = useCurrentUserId();
  const { members, balances } = useTripBalances(tripId);
  const { data: trip } = useQuery({
    queryKey: queryKeys.trip.detail(tripId),
    queryFn: () => getTrip(supabase, tripId),
  });
  const baseCurrency = trip?.base_currency ?? "KZT";
  const me = members.find((m) => m.user_id === userId && m.status === "active");
  const isOrganizer = me?.role === "organizer";
  const myBalance = userId ? (balances[userId] ?? 0) : 0;

  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [copied, setCopied] = useState(false);

  const createInviteMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("trip_invites")
        .insert({ trip_id: tripId, created_by: userId! })
        .select("token")
        .single();
      if (error) throw error;
      return data.token;
    },
    onSuccess: (token) => {
      setInviteLink(`${window.location.origin}/invite/${token}`);
      setCopied(false);
      setInviteDialogOpen(true);
    },
  });

  return (
    <>
      <TripHeader
        title="Участники"
        subtitle={`Активных: ${members.filter((m) => m.status === "active").length}`}
        actions={
          // MEM-01: приглашения создаёт только организатор (RLS всё равно не даст другим)
          isOrganizer && (
            <Button
              disabled={createInviteMutation.isPending}
              onClick={() => createInviteMutation.mutate()}
              data-testid="create-invite-button"
            >
              <UserPlus />
              Пригласить
            </Button>
          )
        }
      />

      <TripPageBody>
        {createInviteMutation.isError && (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
            Не удалось создать приглашение. Попробуйте ещё раз.
          </p>
        )}

        <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Ссылка-приглашение</DialogTitle>
              <DialogDescription>Ссылка действует 7 дней. Отправьте её тому, кого хотите пригласить в поездку.</DialogDescription>
            </DialogHeader>
            <Input readOnly value={inviteLink} data-testid="invite-link-input" onFocus={(e) => e.target.select()} />
            <DialogFooter>
              <Button
                onClick={() => {
                  void navigator.clipboard.writeText(inviteLink).then(() => setCopied(true));
                }}
                data-testid="copy-invite-link"
              >
                {copied ? <Check /> : <Copy />}
                {copied ? "Скопировано" : "Скопировать"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Мобильные — карточки, таблица на такой ширине не помещается без горизонтальной прокрутки */}
        <div className="flex flex-col divide-y overflow-hidden rounded-xl border bg-card shadow-xs sm:hidden">
          {members.map((member) => {
            const balance = balances[member.user_id] ?? 0;
            return (
              <div
                key={member.user_id}
                className={cn("flex items-center gap-3 px-4 py-3", member.status !== "active" && "opacity-60")}
                data-testid={`member-row-${member.user_id}`}
              >
                <MemberAvatar name={member.display_name} seed={member.user_id} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{member.display_name}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant={member.role === "organizer" ? "default" : "secondary"}>
                      {ROLE_LABEL[member.role]}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {member.status === "active" ? "Активен" : "Покинул"}
                    </span>
                  </div>
                </div>
                <SignedAmount amountMinor={balance} currency={baseCurrency} className="shrink-0 text-sm" />
                {isOrganizer && <MemberActions tripId={tripId} member={member} balanceMinor={balance} />}
              </div>
            );
          })}
        </div>

        {/* Планшет и десктоп — таблица */}
        <div className="hidden overflow-hidden rounded-xl border bg-card shadow-xs sm:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Участник</TableHead>
                <TableHead>Роль</TableHead>
                <TableHead>Баланс</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => {
                const balance = balances[member.user_id] ?? 0;
                return (
                  <TableRow key={member.user_id} className={cn(member.status !== "active" && "opacity-60")}>
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-3 py-1 font-medium">
                        <MemberAvatar name={member.display_name} seed={member.user_id} size="sm" />
                        {member.display_name}
                        {member.user_id === userId && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">вы</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={member.role === "organizer" ? "default" : "secondary"}>
                        {ROLE_LABEL[member.role]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <SignedAmount amountMinor={balance} currency={baseCurrency} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {member.status === "active" ? "Активен" : "Покинул"}
                    </TableCell>
                    <TableCell>
                      {isOrganizer && <MemberActions tripId={tripId} member={member} balanceMinor={balance} />}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <p className="text-xs text-muted-foreground">
          Выйти из поездки или исключить участника можно только при нулевом балансе.
        </p>

        {me && !isOrganizer && <LeaveTripButton tripId={tripId} balanceMinor={myBalance} />}
      </TripPageBody>
    </>
  );
}
