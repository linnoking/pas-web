"use client";

import SegmentError from "@/components/states/SegmentError";

export default function CatatError({ reset }: { reset: () => void }) {
  return <SegmentError reset={reset} />;
}
