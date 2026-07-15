import { cn } from "@/lib/utils";

export function SkillTag({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "brand" | "emerald" | "amber";
  className?: string;
}) {
  const variants = {
    default: "bg-muted text-foreground/80 border border-border",
    brand: "bg-brand/10 text-brand border border-brand/20",
    emerald: "bg-emerald/15 text-emerald-foreground border border-emerald/30",
    amber: "bg-amber/15 text-amber-foreground border border-amber/30",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
