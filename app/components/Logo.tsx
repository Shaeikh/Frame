// The Frame mark, drawn by hand: heavy stencil lettering built from thick
// strokes with thin slots cut between the bars (the way the m and e are split),
// and beside it a face in accent strokes: two C eyes facing the same way and a
// short bar under the right one, like "c c _". The face blinks once when the logo is hovered. The letters take the
// surrounding text colour.
export function Logo({ className = "" }: { className?: string; uid?: string }) {
  return (
    <svg
      className={`logo ${className}`.trim()}
      viewBox="0 0 520 120"
      role="img"
      aria-label="Frame"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="20"
        strokeLinecap="butt"
        strokeLinejoin="round"
      >
        {/* f */}
        <path d="M34 112V30q0-12 12-12h18M12 46h46" />
        {/* r */}
        <path d="M84 112V46h26q14 0 14 14" />
        {/* a */}
        <path d="M150 46h38M150 72h38M150 72v26h38M188 36v76" />
        {/* m */}
        <path d="M226 112V46h72v66M262 46v66" />
        {/* e */}
        <path d="M332 46v52M332 46h46v26M332 72h46M332 98h46" />
      </g>

      <g
        className="logo__face"
        transform="translate(404 14) rotate(-6 50 40)"
        fill="none"
        strokeWidth="13"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path className="logo__eye" d="M38 12H18q-11 0-11 11v20q0 11 11 11h20" />
        <path className="logo__eye" d="M90 12H70q-11 0-11 11v20q0 11 11 11h20" />
        <rect className="logo__dot" x="56" y="76" width="36" height="9" rx="4.5" />
      </g>
    </svg>
  );
}
