"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

type SubmitButtonProps = {
  children: ReactNode;
  pendingLabel: string;
  className?: string;
};

// Isolated so the rest of the form can stay a Server Component.
export function SubmitButton({ children, pendingLabel, className }: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      className={className ?? "btn btn--secondary"}
      type="submit"
      aria-busy={pending}
      disabled={pending}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
