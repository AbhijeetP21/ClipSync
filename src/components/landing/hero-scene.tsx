import styles from './landing.module.css'

// Opening illustration: a phone and a laptop on one floor, with a single clip
// travelling from the phone's compose box into the laptop's clipboard list.
// Colours come from the page's CSS variables, so it follows light/dark mode.
const ink = { fill: 'var(--ink)' }
const surface = { fill: 'var(--surface)' }
const accent = { fill: 'var(--accent)' }
const faint = { fill: 'var(--line-strong)' }

// The clip is drawn centred on 0,0 so animateMotion can carry it along FLIGHT.
const FLIGHT = 'M225 288 C 250 10, 560 -10, 605 202'

function Clip({ className }: { className?: string }) {
  return (
    <g className={className}>
      <rect x="-65" y="-26" width="130" height="52" rx="9" style={accent} />
      <rect x="-50" y="-12" width="78" height="7" rx="3.5" style={{ fill: 'var(--paper)' }} />
      <rect x="-50" y="3" width="52" height="7" rx="3.5" style={{ fill: 'var(--paper)', opacity: 0.75 }} />
    </g>
  )
}

export function HeroScene() {
  return (
    <svg viewBox="0 0 1200 520" role="img" aria-labelledby="hero-scene-title">
      <title id="hero-scene-title">
        A clip copied on a phone flies across to a laptop and lands at the top of its clipboard.
      </title>

      {/* Floor */}
      <rect x="40" y="500" width="1120" height="2" style={faint} />

      {/* Phone */}
      <rect x="130" y="168" width="190" height="332" rx="30" style={ink} />
      <rect x="144" y="190" width="162" height="290" rx="14" style={surface} />
      <rect x="200" y="178" width="50" height="5" rx="2.5" style={{ fill: 'var(--paper)', opacity: 0.35 }} />
      <rect x="158" y="206" width="70" height="8" rx="4" style={faint} />
      <rect x="156" y="240" width="138" height="104" rx="10" style={{ fill: 'none', stroke: 'var(--line-strong)', strokeWidth: 2 }} />
      <rect x="170" y="256" width="96" height="7" rx="3.5" style={faint} />
      <rect x="170" y="272" width="70" height="7" rx="3.5" style={faint} />
      <rect x="226" y="358" width="68" height="28" rx="14" style={ink} />
      <rect x="158" y="404" width="136" height="7" rx="3.5" style={faint} />
      <rect x="158" y="420" width="100" height="7" rx="3.5" style={faint} />

      {/* Laptop */}
      <rect x="500" y="96" width="600" height="372" rx="18" style={ink} />
      <rect x="518" y="114" width="564" height="336" rx="6" style={surface} />
      <path d="M440 468 H1160 L1140 500 H460 Z" style={ink} />
      <rect x="760" y="472" width="80" height="6" rx="3" style={{ fill: 'var(--paper)', opacity: 0.25 }} />
      <rect x="540" y="136" width="110" height="10" rx="5" style={ink} />
      <rect x="518" y="160" width="564" height="1.5" style={faint} />

      {/* Clipboard rows: the top one is where the travelling clip lands */}
      <rect x="540" y="176" width="130" height="52" rx="9" style={{ fill: 'none', stroke: 'var(--line-strong)', strokeWidth: 2, strokeDasharray: '6 6' }} />
      <g transform="translate(605 202)">
        <Clip className={styles.arrivedChip} />
      </g>
      <rect x="690" y="190" width="220" height="8" rx="4" style={faint} />
      <rect x="690" y="206" width="140" height="8" rx="4" style={faint} />

      {[260, 344].map((y) => (
        <g key={y}>
          <rect x="518" y={y - 18} width="564" height="1.5" style={faint} />
          <rect x="540" y={y} width="130" height="52" rx="9" style={{ fill: 'var(--line)' }} />
          <rect x="690" y={y + 14} width="260" height="8" rx="4" style={faint} />
          <rect x="690" y={y + 30} width="170" height="8" rx="4" style={faint} />
        </g>
      ))}

      {/* Flight path and the clip in flight */}
      <path d={FLIGHT} style={{ fill: 'none', stroke: 'var(--accent)', strokeWidth: 2, strokeDasharray: '2 10', strokeLinecap: 'round', opacity: 0.7 }} />
      <g className={styles.flyingClip}>
        <Clip />
        <animateMotion
          dur="1.9s"
          begin="0s"
          fill="freeze"
          path={FLIGHT}
          calcMode="spline"
          keyTimes="0;0.3;1"
          keyPoints="0;0;1"
          keySplines="0 0 1 1;0.45 0 0.2 1"
        />
      </g>
    </svg>
  )
}
