import type { CSSProperties } from "react";
import { BklitLogo } from "@/components/icons/bklit";
import type { SnapLogo as SnapLogoSpec } from "@/lib/snap/themes";

/** A theme's brand mark at `size` px (height), in `currentColor` by default. */
export function SnapLogo({
  logo,
  size,
  font,
  className,
  style,
}: {
  logo: SnapLogoSpec;
  size: number;
  /** Font for text marks. */
  font?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const color = logo.color ?? "currentColor";
  if (logo.component === "bklit") {
    return (
      <span
        aria-hidden
        className={className}
        style={{ display: "inline-flex", flexShrink: 0, ...style }}
      >
        <BklitLogo className="min-h-0 min-w-0" size={size} />
      </span>
    );
  }
  if (logo.text) {
    return (
      <span
        aria-hidden
        className={className}
        style={{
          color,
          fontFamily: font,
          fontSize: size,
          fontWeight: 700,
          letterSpacing: "-0.04em",
          lineHeight: 1,
          ...style,
        }}
      >
        {logo.text}
      </span>
    );
  }
  return (
    <svg
      aria-hidden
      className={className}
      height={size}
      style={{ color, flexShrink: 0, ...style }}
      viewBox={logo.viewBox}
      width={size}
    >
      {logo.paths.map((path) => (
        <path
          clipRule={path.fillRule}
          d={path.d}
          fill={logo.stroke ? "none" : "currentColor"}
          fillRule={path.fillRule}
          key={path.d}
          opacity={path.opacity}
          stroke={logo.stroke ? "currentColor" : undefined}
          strokeLinecap="round"
          strokeWidth={logo.stroke}
        />
      ))}
    </svg>
  );
}
