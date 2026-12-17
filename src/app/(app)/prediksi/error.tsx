"use client";

import SegmentError from "@/components/states/SegmentError";

export default function Error({ reset }: { reset: () => void }) {
  return <SegmentError reset={reset} />;
}
