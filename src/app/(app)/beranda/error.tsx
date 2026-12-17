"use client";

import SegmentError from "@/components/states/SegmentError";

export default function BerandaError({ retry }: { retry: () => void }) {
  return <SegmentError retry={retry} />;
}
