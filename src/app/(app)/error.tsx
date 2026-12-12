"use client";

import { ErrorState } from "@/components/states/States";

export default function AppError({ reset }: { reset: () => void }) {
  return <ErrorState onRetry={reset} />;
}
