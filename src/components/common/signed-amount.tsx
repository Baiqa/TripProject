import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Баланс со знаком: плюс — зелёный, минус — красный, ноль — нейтральный. */
export function SignedAmount({
  amountMinor,
  currency,
  className,
  ...props
}: {
  amountMinor: number;
  currency: string;
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <span
      className={cn(
        "font-semibold tabular-nums",
        amountMinor > 0 && "text-success",
        amountMinor < 0 && "text-destructive",
        amountMinor === 0 && "text-muted-foreground",
        className,
      )}
      {...props}
    >
      {amountMinor >= 0 ? "+" : ""}
      {formatMoney(amountMinor, currency)}
    </span>
  );
}
