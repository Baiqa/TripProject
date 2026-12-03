"use client";

import { useQuery } from "@tanstack/react-query";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TripHeader } from "@/components/trips/trip-header";
import { createClient } from "@/lib/supabase/client";
import { getTrip, type TripMemberWithProfile } from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { formatMoney } from "@/lib/money";
import { useTripBalances } from "@/hooks/use-trip-balances";
import { MoreVertical } from "lucide-react";

const ROLE_LABEL: Record<string, string> = {
  organizer: "Организатор",
  member: "Участник",
  observer: "Наблюдатель",
};

// MEM-05/08 (смена роли, передача организатора) — вне рамок этого спринта,
// кнопки оставлены декорацией.
function MemberActions({ member }: { member: TripMemberWithProfile }) {
  if (member.role === "organizer") return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label="Действия с участником" />}
      >
        <MoreVertical className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem>Сделать наблюдателем</DropdownMenuItem>
        <DropdownMenuItem variant="destructive">Исключить из поездки</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MembersList({ tripId }: { tripId: string }) {
  const supabase = createClient();
  const { members, balances } = useTripBalances(tripId);
  const { data: trip } = useQuery({
    queryKey: queryKeys.trip.detail(tripId),
    queryFn: () => getTrip(supabase, tripId),
  });
  const baseCurrency = trip?.base_currency ?? "KZT";

  return (
    <>
      <TripHeader title="Участники" subtitle={`${members.length} человек`} />

      <div className="flex flex-col gap-4 p-4 md:p-6">
        <div className="flex justify-end">
          <Button data-testid="create-invite-button">Создать приглашение</Button>
        </div>

        {/* Мобильные — карточки, таблица на такой ширине не помещается без горизонтальной прокрутки */}
        <div className="flex flex-col divide-y rounded-lg border sm:hidden">
          {members.map((member) => {
            const balance = balances[member.user_id] ?? 0;
            return (
              <div key={member.user_id} className="flex items-center gap-3 p-3" data-testid={`member-row-${member.user_id}`}>
                <Avatar className="size-8 shrink-0">
                  <AvatarFallback className="text-xs">{member.display_name.slice(0, 2)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{member.display_name}</p>
                  <div className="flex items-center gap-2">
                    <Badge variant={member.role === "organizer" ? "default" : "secondary"}>
                      {ROLE_LABEL[member.role]}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {member.status === "active" ? "Активен" : "Покинул"}
                    </span>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-sm font-medium ${balance >= 0 ? "text-emerald-600" : "text-destructive"}`}
                >
                  {balance >= 0 ? "+" : ""}
                  {formatMoney(balance, baseCurrency)}
                </span>
                <MemberActions member={member} />
              </div>
            );
          })}
        </div>

        {/* Планшет и десктоп — таблица */}
        <div className="hidden rounded-lg border sm:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Участник</TableHead>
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
                  <TableRow key={member.user_id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7 shrink-0">
                          <AvatarFallback className="text-xs">{member.display_name.slice(0, 2)}</AvatarFallback>
                        </Avatar>
                        {member.display_name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={member.role === "organizer" ? "default" : "secondary"}>
                        {ROLE_LABEL[member.role]}
                      </Badge>
                    </TableCell>
                    <TableCell className={balance >= 0 ? "text-emerald-600" : "text-destructive"}>
                      {balance >= 0 ? "+" : ""}
                      {formatMoney(balance, baseCurrency)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {member.status === "active" ? "Активен" : "Покинул"}
                    </TableCell>
                    <TableCell>
                      <MemberActions member={member} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <p className="text-xs text-muted-foreground">
          Выход и исключение возможны только при нулевом балансе (BR-09).
        </p>
      </div>
    </>
  );
}
