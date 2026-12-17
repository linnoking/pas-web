"use client";

import SegmentError from "@/components/states/SegmentError";

export default function UsahaError({ retry }: { retry: () => void }) {
  return <SegmentError retry={retry} />;
}
