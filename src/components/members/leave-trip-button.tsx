"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { useMemberMutations } from "@/hooks/use-member-mutations";
import { memberActionErrorMessage } from "@/lib/members/errors";

interface LeaveTripButtonProps {
  tripId: string;
  balanceMinor: number;
}

// MEM-06/07: участник сам покидает поездку, только при нулевом балансе (BR-09).
export function LeaveTripButton({ tripId, balanceMinor }: LeaveTripButtonProps) {
  const router = useRouter();
  const { leaveTrip } = useMemberMutations(tripId);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canLeave = balanceMinor === 0;

  return (
    <div className="flex flex-col items-start gap-1">
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setError(null);
        }}
      >
        <DialogTrigger
          render={<Button variant="outline" disabled={!canLeave} data-testid="leave-trip-button" />}
        >
          Покинуть поездку
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Покинуть поездку?</DialogTitle>
            <DialogDescription>
              Вы потеряете доступ к поездке. Ваши расходы останутся в истории. Вернуться можно только по
              новому приглашению.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button
              variant="destructive"
              disabled={leaveTrip.isPending}
              onClick={() =>
                leaveTrip.mutate(undefined, {
                  onSuccess: () => {
                    router.push("/trips");
                    router.refresh();
                  },
                  onError: (e) => setError(memberActionErrorMessage(e)),
                })
              }
              data-testid="confirm-leave-trip"
            >
              Покинуть
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {!canLeave && (
        <p className="text-xs text-muted-foreground" data-testid="leave-trip-blocked-hint">
          Выйти можно только при нулевом балансе. Сначала рассчитайтесь с участниками.
        </p>
      )}
    </div>
  );
}
