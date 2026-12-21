import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import NotFound from "@/app/not-found";
import { NotFoundLab } from "./not-found-lab";

export const metadata: Metadata = {
  title: "404 lab",
  robots: { index: false, follow: false },
};

export default function NotFoundLabPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  return (
    <Suspense>
      <NotFoundLab current={<NotFound />} />
    </Suspense>
  );
}
