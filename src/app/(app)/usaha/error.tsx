"use client";

import SegmentError from "@/components/states/SegmentError";

export default function UsahaError({ reset }: { reset: () => void }) {
  return <SegmentError reset={reset} />;
}
