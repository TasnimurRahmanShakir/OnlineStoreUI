import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "dark" | "light";
  iconOnly?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function BrandLogo({
  variant = "dark",
  iconOnly = false,
  size = "md",
  className,
}: BrandLogoProps) {
  const isLight = variant === "light";

  const iconSizes = {
    sm: "h-7 w-7",
    md: "h-9 w-9",
    lg: "h-11 w-11",
  };

  const textSizes = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
  };

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconSizes[size], "shrink-0")}
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          className={isLight ? "fill-white" : "fill-zinc-900"}
        />
        {/* Rabbit ears rising into a house roofline */}
        <path
          d="M14.5 16.5V10.5C14.5 8.84315 15.8431 7.5 17.5 7.5C18.6046 7.5 19.5 8.39543 19.5 9.5V14.5"
          stroke={isLight ? "#18181b" : "#ffffff"}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M25.5 16.5V10.5C25.5 8.84315 24.1569 7.5 22.5 7.5C21.3954 7.5 20.5 8.39543 20.5 9.5V14.5"
          stroke={isLight ? "#18181b" : "#ffffff"}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Minimalist home silhouette */}
        <path
          d="M10 21.5L20 14L30 21.5"
          stroke={isLight ? "#18181b" : "#ffffff"}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 19.5V29.5C13 30.3284 13.6716 31 14.5 31H25.5C26.3284 31 27 30.3284 27 29.5V19.5"
          stroke={isLight ? "#18181b" : "#ffffff"}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Cozy accent dot / doorway */}
        <circle cx="20" cy="25.5" r="2.2" fill="#f97316" />
      </svg>

      {!iconOnly && (
        <span
          className={cn(
            "font-bold tracking-tight leading-none",
            textSizes[size],
            isLight ? "text-white" : "text-zinc-900",
          )}
        >
          Rabbit<span className="text-orange-500">Home</span>
        </span>
      )}
    </span>
  );
}
