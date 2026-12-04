"use client";

import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useCurrentUserProfile } from "@/hooks/use-current-user";

export function AppHeader() {
  const { displayName } = useCurrentUserProfile();
  const initials = displayName ? displayName.slice(0, 2).toUpperCase() : "—";

  return (
    <header className="flex items-center justify-between border-b px-4 py-3 md:px-6">
      <Link href="/trips" className="text-lg font-semibold">
        TripProject
      </Link>
      <Link href="/profile" data-testid="nav-profile">
        <Avatar className="size-8">
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
      </Link>
    </header>
  );
}
