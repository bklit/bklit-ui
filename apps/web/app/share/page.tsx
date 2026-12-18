import { Suspense } from "react";
import { SnapApp } from "@/components/snap/snap-app";
import { SNAP_NAME } from "@/lib/snap/brand";

export default function SnapPage() {
  return (
    <>
      <h1 className="sr-only">Bklit {SNAP_NAME}: chart images to share</h1>
      <Suspense>
        <SnapApp />
      </Suspense>
    </>
  );
}
