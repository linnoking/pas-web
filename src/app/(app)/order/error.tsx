"use client";

import SegmentError from "@/components/states/SegmentError";

export default function Error({ retry }: { retry: () => void }) {
  return <SegmentError retry={retry} />;
}
