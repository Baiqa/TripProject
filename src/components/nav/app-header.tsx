"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MemberAvatar } from "@/components/common/member-avatar";
import { Logo } from "@/components/nav/logo";
import { useCurrentUserProfile } from "@/hooks/use-current-user";
import { cn } from "@/lib/utils";

export function AppHeader() {
  const pathname = usePathname();
  const { userId, displayName } = useCurrentUserProfile();

  return (
    <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 md:px-8">
        <Logo />
        <nav className="flex items-center gap-1">
          <Link
            href="/trips"
            className={cn(
              "hidden rounded-lg px-3 py-2 text-sm font-medium transition-colors sm:inline-flex",
              pathname === "/trips" ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            Мои поездки
          </Link>
          <Link
            href="/profile"
            data-testid="nav-profile"
            aria-label="Профиль"
            className={cn(
              "flex items-center gap-2 rounded-full py-1 pr-1 pl-1 transition-colors hover:bg-muted sm:pr-3",
              pathname === "/profile" && "bg-muted",
            )}
          >
            <MemberAvatar name={displayName} seed={userId ?? undefined} size="sm" />
            <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">{displayName ?? ""}</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
