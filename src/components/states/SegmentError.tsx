"use client";

import { ErrorState } from "@/components/states/States";

export default function SegmentError({ reset }: { reset: () => void }) {
  return <ErrorState onRetry={reset} />;
}
