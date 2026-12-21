import Link from "next/link";
import { Button } from "@/components/ui/button";

export function Actions() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Button render={<Link href="/" />} size="lg">
        Back home
      </Button>
      <Button render={<Link href="/charts" />} size="lg" variant="outline">
        Browse charts
      </Button>
    </div>
  );
}
