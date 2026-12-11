import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { avatarTone, getInitials } from "@/lib/initials";
import { cn } from "@/lib/utils";

const TONE_CLASSES = [
  "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
  "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200",
  "bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200",
  "bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-200",
];

const SIZE_CLASSES = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-16 text-xl",
} as const;

export function MemberAvatar({
  name,
  seed,
  size = "sm",
  className,
}: {
  name: string | null | undefined;
  /** Обычно user_id — от него зависит цвет. */
  seed?: string;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
}) {
  const tone = TONE_CLASSES[avatarTone(seed ?? name ?? "")];
  return (
    <Avatar className={cn(SIZE_CLASSES[size], className)}>
      <AvatarFallback className={cn("font-semibold", tone)}>{getInitials(name)}</AvatarFallback>
    </Avatar>
  );
}
