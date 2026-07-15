import { cn } from "@/lib/utils";

type Props = {
  initials: string;
  color?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
  ring?: boolean;
  imageUrl?: string | null;
};

const sizes = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-xl",
  "2xl": "h-24 w-24 text-3xl",
};

export function Avatar({ initials, color = "from-blue-500 to-indigo-600", size = "md", className, ring, imageUrl }: Props) {
  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br font-semibold text-white shadow-soft",
        color,
        sizes[size],
        ring && "ring-2 ring-background",
        className,
      )}
    >
      {imageUrl ? (
        <img src={imageUrl} alt={initials} className="h-full w-full object-cover" />
      ) : (
        initials
      )}
    </div>
  );
}
