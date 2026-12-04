import * as React from "react";
import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  compact?: boolean;
}

export function Card({ className, compact = false, ...props }: CardProps) {
  return (
    <div
      className={cn(
        compact ? "folio-card-sm p-4 sm:p-5" : "folio-card p-5 sm:p-7",
        className
      )}
      {...props}
    />
  );
}
