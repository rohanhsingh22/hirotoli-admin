import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-ink shadow-sm placeholder:text-ink-subtle",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";
