import styles from './landing.module.css'

// Footer scene: an aerial cable car carrying one cabin between two mountain
// stations, the way ClipSync carries a clip between two devices. Drawn as a
// two-colour engraving in the page ink; the sky is the page paper so there is
// no seam. In dark mode the cabin windows are the one light source.
const ink = { fill: 'var(--ink)' }
const paper = { fill: 'var(--paper)' }

export function FooterScene() {
  return (
    <svg
      className={styles.footerScene}
      viewBox="0 0 1440 480"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Paper-coloured lines cut into the ink: the engraved shadow side */}
        <pattern id="fs-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
          <rect width="7" height="1.6" style={{ fill: 'var(--paper)', opacity: 0.8 }} />
        </pattern>
        <pattern id="fs-hatch-light" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
          <rect width="9" height="1" style={{ fill: 'var(--ink)', opacity: 0.35 }} />
        </pattern>
      </defs>

      {/* Far range */}
      <path
        d="M0 372 L90 336 L170 352 L260 300 L360 344 L470 318 L560 350 L680 322 L790 352 L900 316 L1010 346 L1120 310 L1230 340 L1330 322 L1440 344 V480 H0 Z"
        fill="url(#fs-hatch-light)"
      />

      {/* Left peak and station */}
      <path d="M0 480 V360 L120 300 L210 262 L262 246 L330 290 L430 360 L520 480 Z" style={ink} />
      <path d="M262 246 L330 290 L430 360 L520 480 H300 L250 330 Z" fill="url(#fs-hatch)" />
      <rect x="230" y="214" width="64" height="34" style={ink} />
      <path d="M222 216 L262 196 L302 216 Z" style={ink} />
      <rect x="244" y="224" width="12" height="12" style={paper} />
      <rect x="268" y="224" width="12" height="12" style={paper} />

      {/* Right peak and station */}
      <path d="M940 480 L1060 330 L1170 262 L1228 230 L1300 268 L1380 318 L1440 340 V480 Z" style={ink} />
      <path d="M1228 230 L1300 268 L1380 318 L1440 340 V480 H1250 L1210 300 Z" fill="url(#fs-hatch)" />
      <rect x="1198" y="198" width="64" height="34" style={ink} />
      <path d="M1190 200 L1230 180 L1270 200 Z" style={ink} />
      <rect x="1212" y="208" width="12" height="12" style={paper} />
      <rect x="1236" y="208" width="12" height="12" style={paper} />

      {/* Cables */}
      <path d="M294 222 Q 760 330 1198 206" style={{ fill: 'none', stroke: 'var(--ink)', strokeWidth: 2 }} />
      <path d="M294 230 Q 760 338 1198 214" style={{ fill: 'none', stroke: 'var(--ink)', strokeWidth: 1.2, opacity: 0.7 }} />

      {/* The cabin, hung from the cable a little right of centre */}
      <g transform="translate(792 276)">
        <rect x="-3" y="-4" width="6" height="30" style={ink} />
        <rect x="-16" y="-8" width="32" height="8" rx="3" style={ink} />
        <rect x="-34" y="24" width="68" height="52" rx="8" style={{ fill: 'var(--accent)' }} />
        <rect x="-26" y="32" width="22" height="20" rx="3" style={{ fill: 'var(--window)' }} />
        <rect x="4" y="32" width="22" height="20" rx="3" style={{ fill: 'var(--window)' }} />
        <rect x="-34" y="62" width="68" height="4" style={{ fill: 'var(--ink)', opacity: 0.25 }} />
      </g>

      {/* Valley floor and trees */}
      <path d="M380 480 Q 560 410 760 430 T 1100 420 L1180 480 Z" style={ink} />
      <path d="M380 480 Q 560 410 760 430 T 1100 420 L1180 480 Z" fill="url(#fs-hatch-light)" />
      {[470, 500, 535, 610, 660, 905, 945, 990, 1030].map((x, i) => {
        const h = 26 + ((i * 7) % 16)
        const base = 452 - ((i * 5) % 14)
        return <path key={x} d={`M${x} ${base - h} L${x + 11} ${base} H${x - 11} Z`} style={ink} />
      })}
    </svg>
  )
}
