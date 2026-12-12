"use client";

import SegmentError from "@/components/states/SegmentError";

export default function HasilError({ reset }: { reset: () => void }) {
  return <SegmentError reset={reset} />;
}
