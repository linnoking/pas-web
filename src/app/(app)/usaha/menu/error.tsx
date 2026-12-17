"use client";

import SegmentError from "@/components/states/SegmentError";

export default function MenuError({ reset }: { reset: () => void }) {
  return <SegmentError reset={reset} />;
}
