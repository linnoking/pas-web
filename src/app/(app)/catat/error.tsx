"use client";

import SegmentError from "@/components/states/SegmentError";

export default function CatatError({ retry }: { retry: () => void }) {
  return <SegmentError retry={retry} />;
}
