import Link from "next/link";
import { Plane } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ href = "/trips", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}>
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Plane className="size-4 -rotate-45" aria-hidden />
      </span>
      <span className="font-heading text-lg font-bold tracking-tight">TripProject</span>
    </Link>
  );
}
