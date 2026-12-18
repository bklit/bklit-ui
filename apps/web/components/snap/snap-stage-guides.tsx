/**
 * Drafting lines on the stage: the canvas edges run out to the viewport, with
 * registration marks on two corners. Editor chrome only, never exported (it
 * sits outside the captured canvas).
 */
export function SnapStageGuides() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute -inset-x-[100vw] top-0 h-px bg-white/[0.07]" />
      <div className="absolute -inset-x-[100vw] bottom-0 h-px bg-white/[0.07]" />
      <div className="absolute -inset-y-[100vh] left-0 w-px bg-white/[0.07]" />
      <div className="absolute -inset-y-[100vh] right-0 w-px bg-white/[0.07]" />
      <RegistrationMark className="-top-3 -left-3" />
      <RegistrationMark className="-right-3 -bottom-3" />
    </div>
  );
}

function RegistrationMark({ className }: { className: string }) {
  return (
    <div className={`absolute size-6 ${className}`}>
      <div className="absolute inset-x-0 top-1/2 h-px bg-white/25" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-white/25" />
    </div>
  );
}
