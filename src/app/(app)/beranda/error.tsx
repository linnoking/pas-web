"use client";

import SegmentError from "@/components/states/SegmentError";

export default function BerandaError({ reset }: { reset: () => void }) {
  return <SegmentError reset={reset} />;
}
