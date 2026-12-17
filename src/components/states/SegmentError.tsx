"use client";

import { ErrorState } from "@/components/states/States";

export default function SegmentError({ retry }: { retry: () => void }) {
  return <ErrorState onRetry={retry} />;
}
