import { FadeGradient, ThumbCard, ThumbPanel, ThumbSvg } from "./primitives";

const trend = "M0 48C14 48 14 28 27 32S46 47 58 32S73 6 86 16S104 30 120 4";

function Build() {
  return (
    <>
      <defs>
        <FadeGradient id="skill-area" />
      </defs>
      <path d={`${trend}V60H0Z`} fill="url(#skill-area)" />
      <path
        className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-500 motion-safe:group-hover/illustration:[stroke-dashoffset:0]"
        d={trend}
        pathLength="100"
        stroke="currentColor"
        strokeDasharray="100"
        strokeDashoffset="22"
        strokeLinecap="round"
        strokeWidth="2"
      />
      <path d={trend} stroke="currentColor" strokeDasharray="2 3" />
    </>
  );
}

function Design() {
  return (
    <>
      <defs>
        <pattern
          height="4"
          id="skill-hatch"
          patternUnits="userSpaceOnUse"
          width="4"
        >
          <path d="M-1 1L1 -1M0 4L4 0M3 5L5 3" stroke="currentColor" />
        </pattern>
      </defs>
      {[26, 44, 32, 58, 40, 50].map((height, i) => (
        <rect
          className="motion-safe:origin-bottom motion-safe:transition-transform motion-safe:group-hover/illustration:scale-y-90"
          fill={i % 2 === 0 ? "currentColor" : "url(#skill-hatch)"}
          height={height}
          key={height}
          rx="6"
          width="12"
          x={4 + i * 20}
          y={60 - height}
        />
      ))}
    </>
  );
}

function Migrate() {
  return (
    <g stroke="currentColor" strokeLinejoin="round" strokeWidth="2">
      <path d="M0 46L10 22L22 34L36 12" opacity=".45" />
      <path
        className="motion-safe:transition-transform motion-safe:group-hover/illustration:translate-x-1"
        d="M50 30H68M61 23L68 30L61 37"
        strokeLinecap="round"
      />
      <path d="M84 46C94 6 98 34 106 34S115 20 120 12" strokeLinecap="round" />
    </g>
  );
}

function Vocabulary() {
  return (
    <>
      <path d={trend} stroke="currentColor" strokeWidth="1.5" />
      <path d="M58 0V60" stroke="currentColor" strokeDasharray="2 2" />
      <circle
        className="fill-card"
        cx="58"
        cy="32"
        r="3"
        stroke="currentColor"
        strokeWidth="2"
      />
      <g className="motion-safe:transition-transform motion-safe:group-hover/illustration:-translate-y-1">
        <rect
          className="fill-card"
          height="19"
          rx="5"
          stroke="currentColor"
          strokeOpacity=".4"
          width="47"
          x="4"
          y="1"
        />
        <text
          fill="currentColor"
          fontSize="8"
          textAnchor="middle"
          x="27.5"
          y="13.5"
        >
          Crosshair
        </text>
      </g>
    </>
  );
}

const illustrations = {
  build: Build,
  design: Design,
  migrate: Migrate,
  vocabulary: Vocabulary,
};

export function SkillIllustration({ slug }: { slug: string }) {
  const Illustration = illustrations[slug as keyof typeof illustrations];
  if (!Illustration) {
    return null;
  }
  return (
    <ThumbCard>
      <ThumbPanel>
        <ThumbSvg className="text-chart-1" viewBox="0 0 120 60">
          <Illustration />
        </ThumbSvg>
      </ThumbPanel>
    </ThumbCard>
  );
}
