"use client";

import SegmentError from "@/components/states/SegmentError";

export default function HasilError({ retry }: { retry: () => void }) {
  return <SegmentError retry={retry} />;
}
