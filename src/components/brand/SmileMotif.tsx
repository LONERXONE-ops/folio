import { cn } from "@/lib/utils";

interface SmileMotifProps {
  size?: number;
  className?: string;
  mood?: "happy" | "curious" | "loading";
}

/**
 * Tactile 3D block smile motif derived directly from public/brand/folio-logo.jpg.
 * Used in empty states, loading indicators, and 404 pages.
 */
export function SmileMotif({
  size = 64,
  className,
  mood = "happy",
}: SmileMotifProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      aria-hidden="true"
      className={cn(
        mood === "loading" && "animate-bounce motion-reduce:animate-none",
        className
      )}
    >
      <path
        d="M36 22C39 19 43 18 48 18H96C104 18 110 24 111 32L118 82C119 88 117 94 113 98L102 108C98 112 93 114 87 114H42C33 114 26 108 25 99L18 48C17 42 19 37 23 33L36 22Z"
        fill="#0A0A0A"
      />
      <path
        d="M46 26H94C99 26 103 30 104 35L109 79C110 84 106 89 100 89H53C48 89 44 85 43 80L38 36C37 30 41 26 46 26Z"
        fill="#F5F5F2"
      />
      {mood === "curious" ? (
        <path
          d="M59 69C65 65 81 65 88 69"
          stroke="#0A0A0A"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
      ) : (
        <>
          <path
            d="M57 62C56.5 60.5 58 59.5 59.6 60.4C67.5 65 78 65.5 87.5 62C89.2 61.3 90.8 62.6 90.3 64.5C87.4 74.5 78.6 80 69.2 79.4C61.2 78.9 56.5 71.5 57 62Z"
            fill="#0A0A0A"
          />
          <path
            d="M64 73.5C64.5 70.5 68 69 72 69.8C75.5 70.5 77.6 73 77.8 75.7C74.8 77.2 70.6 77.6 67.3 76.5C65.4 75.8 63.8 74.8 64 73.5Z"
            fill="#F5F5F2"
          />
        </>
      )}
    </svg>
  );
}
