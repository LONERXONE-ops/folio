import * as React from "react";
import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  compact?: boolean;
}

export function Card({ className, compact = false, ...props }: CardProps) {
  return (
    <div
      className={cn(
        compact ? "folio-card-sm p-3.5 sm:p-5" : "folio-card p-4 sm:p-6 lg:p-7",
        className
      )}
      {...props}
    />
  );
}
