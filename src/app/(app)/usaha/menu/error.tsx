"use client";

import SegmentError from "@/components/states/SegmentError";

export default function MenuError({ retry }: { retry: () => void }) {
  return <SegmentError retry={retry} />;
}
