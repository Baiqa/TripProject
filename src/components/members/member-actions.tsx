"use client";

import { useState } from "react";
import { MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useMemberMutations } from "@/hooks/use-member-mutations";
import { memberActionErrorMessage } from "@/lib/members/errors";
import type { TripMemberWithProfile } from "@/lib/supabase/trip-data";

interface MemberActionsProps {
  tripId: string;
  member: TripMemberWithProfile;
  balanceMinor: number;
}

// MEM-05: меню организатора — смена роли и исключение (BR-09).
export function MemberActions({ tripId, member, balanceMinor }: MemberActionsProps) {
  const { changeRole, removeMember } = useMemberMutations(tripId);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (member.role === "organizer" || member.status !== "active") return null;

  const nextRole = member.role === "observer" ? "member" : "observer";
  const canRemove = balanceMinor === 0;
  const testIdSuffix = member.user_id;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Действия с участником ${member.display_name}`}
              data-testid={`member-actions-${testIdSuffix}`}
            />
          }
        >
          <MoreVertical className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            disabled={changeRole.isPending}
            onClick={() =>
              changeRole.mutate(
                { userId: member.user_id, role: nextRole },
                { onError: (e) => setError(memberActionErrorMessage(e)) },
              )
            }
            data-testid={`member-change-role-${testIdSuffix}`}
          >
            {nextRole === "observer" ? "Сделать наблюдателем" : "Сделать участником"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={!canRemove}
            onClick={() => {
              setError(null);
              setConfirmOpen(true);
            }}
            data-testid={`member-remove-${testIdSuffix}`}
          >
            {canRemove ? "Исключить из поездки" : "Исключить нельзя: баланс не нулевой"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {error && !confirmOpen && (
        <p className="text-xs text-destructive" role="alert" data-testid={`member-action-error-${testIdSuffix}`}>
          {error}
        </p>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Исключить {member.display_name}?</DialogTitle>
            <DialogDescription>
              Участник потеряет доступ к поездке, но останется в истории расходов со статусом «покинул».
              Вернуться он сможет только по новому приглашению.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Отмена
            </Button>
            <Button
              variant="destructive"
              disabled={removeMember.isPending}
              onClick={() =>
                removeMember.mutate(member.user_id, {
                  onSuccess: () => setConfirmOpen(false),
                  onError: (e) => setError(memberActionErrorMessage(e)),
                })
              }
              data-testid="confirm-remove-member"
            >
              Исключить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
