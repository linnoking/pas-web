"use client";

import { ErrorState } from "@/components/states/States";

export default function AppError({ retry }: { retry: () => void }) {
  return <ErrorState onRetry={retry} />;
}
