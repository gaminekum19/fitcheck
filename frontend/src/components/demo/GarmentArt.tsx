import { useId, type ReactNode } from 'react'
import type { GarmentKind } from '@/lib/demoProducts'

/** Shade a hex colour: amt < 0 darkens, > 0 lightens. */
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)))
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map((c) => c.toString(16).padStart(2, '0')).join('')}`
}
const light = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 200
}

type Parts = { body: ReactNode; detail?: ReactNode }

/** Garment silhouettes in a 200x220 box. `d` is a detail colour (seams, buttons). */
function parts(kind: GarmentKind, d: string, accent: string): Parts {
  const line = { fill: 'none', stroke: d, strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  switch (kind) {
    case 'shirt':
      return {
        body: <path d="M62 38 L86 28 Q100 40 114 28 L138 38 L166 110 L176 168 L158 172 L146 116 L144 202 L56 202 L54 116 L42 172 L24 168 L34 110 Z" />,
        detail: <g {...line}><path d="M86 28 L100 50 L114 28" /><path d="M86 28 L93 44 L100 50 L107 44 L114 28" /><path d="M100 50 V202" />{[70, 95, 120, 145, 170].map((y) => <circle key={y} cx={104} cy={y} r={1.8} fill={d} />)}<path d="M160 160 L176 156" /><path d="M40 160 L24 156" /></g>,
      }
    case 'tee':
      return {
        body: <path d="M64 36 L86 28 Q100 46 114 28 L136 36 L170 62 L154 86 L140 78 L140 202 L60 202 L60 78 L46 86 L30 62 Z" />,
        detail: <g {...line}><path d="M86 28 Q100 50 114 28" /><path d="M140 78 L148 72" /><path d="M60 78 L52 72" /></g>,
      }
    case 'blouse':
      return {
        body: <path d="M66 36 L88 26 L100 56 L112 26 L134 36 L166 66 L152 90 L138 80 L142 200 Q100 210 58 200 L62 80 L48 90 L34 66 Z" />,
        detail: <g {...line}><path d="M88 26 L100 56 L112 26" /><path d="M64 150 Q100 160 136 150" opacity={0.5} /></g>,
      }
    case 'cami':
      return {
        body: <path d="M76 44 L82 18 L86 18 L88 46 Q100 58 112 46 L114 18 L118 18 L124 44 Q142 70 136 100 L142 200 L58 200 L64 100 Q58 70 76 44 Z" />,
        detail: <g {...line}><path d="M88 46 Q100 58 112 46" /></g>,
      }
    case 'sweater':
      return {
        body: <path d="M86 14 H114 V32 L140 38 L176 84 L172 188 L156 188 L148 96 L146 200 L54 200 L52 96 L44 188 L28 188 L24 84 L60 38 L86 32 Z" />,
        detail: <g {...line}>{[90, 96, 102, 108].map((x) => <path key={x} d={`M${x} 14 V32`} opacity={0.5} />)}<path d="M54 188 H146" /><path d="M28 176 H44 M156 176 H172" /></g>,
      }
    case 'kurta':
      return {
        body: <path d="M66 34 L90 26 L100 30 L110 26 L134 34 L166 78 L152 98 L140 88 L150 214 L50 214 L60 88 L48 98 L34 78 Z" />,
        detail: <g {...line}><path d="M100 30 V70" /><path d="M90 26 Q100 34 110 26" />{[44, 56].map((y) => <circle key={y} cx={100} cy={y} r={1.8} fill={d} />)}<path d="M56 176 L52 214 M144 176 L148 214" /><path d="M52 206 H148" stroke={accent} strokeWidth={4} /></g>,
      }
    case 'choli':
      return {
        body: <path d="M66 70 L88 60 Q100 82 112 60 L134 70 L160 96 L148 112 L136 104 L138 138 Q100 146 62 138 L64 104 L52 112 L40 96 Z" />,
        detail: <g {...line}><path d="M64 132 Q100 140 136 132" stroke={accent} strokeWidth={3} /></g>,
      }
    case 'trousers':
      return {
        body: <path d="M62 16 H138 L146 212 H108 L100 76 L92 212 H54 Z" />,
        detail: <g {...line}><path d="M62 30 H138" /><path d="M100 30 V76" /><path d="M76 30 L80 210 M124 30 L120 210" opacity={0.45} /></g>,
      }
    case 'jeans':
      return {
        body: <path d="M62 16 H138 L144 212 H106 L100 82 L94 212 H56 Z" />,
        detail: <g {...line} stroke={shade(d, 0.6)} strokeDasharray="3 3"><path d="M62 30 H138" /><path d="M100 30 V82" /><path d="M66 36 Q76 54 90 40" /><path d="M134 36 Q124 54 110 40" /><path d="M60 200 H92 M108 200 H140" /></g>,
      }
    case 'wideleg':
      return {
        body: <path d="M66 16 H134 L166 212 H110 L100 84 L90 212 H34 Z" />,
        detail: <g {...line}><path d="M66 30 H134" /><path d="M100 30 V84" /><path d="M80 40 L66 210 M120 40 L134 210" opacity={0.4} /></g>,
      }
    case 'skirt':
      return {
        body: <path d="M70 34 H130 L170 194 Q100 210 30 194 Z" />,
        detail: <g {...line}><path d="M70 48 H130" />{[-48, -24, 0, 24, 48].map((x) => <path key={x} d={`M${100 + x * 0.35} 48 L${100 + x} 198`} opacity={0.45} />)}</g>,
      }
    case 'dress':
      return {
        body: <path d="M80 14 L88 14 Q100 30 112 14 L120 14 L126 70 Q118 86 122 96 L166 208 Q100 220 34 208 L78 96 Q82 86 74 70 Z" />,
        detail: <g {...line}><path d="M74 70 Q100 80 126 70" /><path d="M78 96 Q100 102 122 96" />{[-30, 0, 30].map((x) => <path key={x} d={`M${100 + x * 0.3} 100 L${100 + x} 210`} opacity={0.35} />)}</g>,
      }
    case 'saree':
      return {
        body: <path d="M64 24 Q100 14 136 24 L150 210 Q100 220 50 210 Z" />,
        detail: <g><path d="M64 24 L150 210 L132 212 L52 40 Z" fill={shade(d, 0.15)} opacity={0.55} /><path d="M50 202 Q100 212 150 202" stroke={accent} strokeWidth={6} fill="none" /><path d="M64 24 L150 210" stroke={accent} strokeWidth={4} fill="none" /></g>,
      }
    case 'blazer':
    case 'coat': {
      const hem = kind === 'coat' ? 214 : 186
      return {
        body: <path d={`M64 30 L86 22 L100 70 L114 22 L136 30 L172 78 L168 196 L152 196 L146 98 L148 ${hem} L52 ${hem} L54 98 L48 196 L32 196 L28 78 Z`} />,
        detail: <g {...line}><path d="M86 22 L78 60 L100 108 L122 60 L114 22" /><path d="M100 70 V108" /><path d={`M100 108 V${hem}`} />{[124, 148].map((y) => <circle key={y} cx={106} cy={y} r={2.6} fill={d} />)}<path d="M62 140 H82 M118 140 H138" /></g>,
      }
    }
    case 'jacket':
      return {
        body: <path d="M64 30 L88 22 Q100 32 112 22 L136 30 L172 80 L166 184 L150 184 L146 100 L148 176 L52 176 L54 100 L50 184 L34 184 L28 80 Z" />,
        detail: <g {...line}><path d="M100 28 V176" strokeWidth={2.2} /><path d="M52 164 H148" /><path d="M66 70 H86 V96 H66 Z M114 70 H134 V96 H114 Z" /><path d="M34 172 H50 M150 172 H166" /></g>,
      }
    case 'cardigan':
      return {
        body: <path d="M64 30 L88 22 L100 60 L112 22 L136 30 L172 80 L168 190 L152 190 L146 98 L148 200 L52 200 L54 98 L48 190 L32 190 L28 80 Z" />,
        detail: <g {...line}><path d="M88 22 L100 60 L112 22" /><path d="M100 60 V200" />{[80, 106, 132, 158].map((y) => <circle key={y} cx={104} cy={y} r={2.2} fill={d} />)}<path d="M52 188 H148" /></g>,
      }
    case 'dupatta':
      return {
        body: <path d="M40 30 Q90 60 150 26 L168 44 Q118 92 150 150 Q170 190 140 206 L112 206 Q132 170 106 130 Q80 90 30 52 Z" />,
        detail: <g {...line}><path d="M114 206 V214 M122 206 V214 M130 206 V214 M138 206 V214" stroke={accent} /><path d="M40 30 Q90 60 150 26" stroke={accent} strokeWidth={3} /></g>,
      }
    case 'coord':
      return {
        body: <g><path d="M60 22 L78 16 Q90 26 102 16 L120 22 L146 46 L134 62 L122 54 L124 104 L56 104 L58 54 L46 62 L34 46 Z" /><path d="M58 112 H122 L130 212 H98 L90 150 L82 212 H50 Z" /></g>,
        detail: <g {...line}><path d="M78 16 Q90 30 102 16" /><path d="M58 122 H122" /><path d="M90 122 V150" /></g>,
      }
    case 'sneakers':
      return {
        body: <g><path d="M22 150 Q26 118 60 112 L84 114 Q106 132 150 136 Q176 140 176 160 L176 166 H22 Z" /><path d="M40 112 Q44 84 74 80 L96 82 Q116 98 156 102 Q180 106 180 124 L180 130 H40 Z" opacity={0.92} /></g>,
        detail: <g><path d="M22 160 H176 V170 Q100 176 22 170 Z" fill="#F4F1EC" stroke={d} strokeWidth={1.2} /><path d="M40 124 H180 V132 Q110 138 40 132 Z" fill="#F4F1EC" stroke={d} strokeWidth={1.2} /><g {...line}><path d="M66 120 L100 132 M72 114 L104 126" /><path d="M80 86 L112 98 M86 82 L118 94" /></g></g>,
      }
    case 'heels':
      return {
        body: <g><path d="M30 104 Q32 92 46 92 Q60 94 70 104 Q100 132 150 138 Q168 140 168 150 L168 154 L110 154 Q86 152 70 132 L68 132 L64 178 L56 178 L54 122 Q36 118 30 104 Z" /><path d="M58 150 Q60 138 74 138 Q88 140 98 150 Q128 178 178 184 Q196 186 196 196 L196 200 L138 200 Q114 198 98 178 L96 178 L92 222 L84 222 L82 168 Q64 164 58 150 Z" /></g>,
        detail: <g {...line}><path d="M48 96 Q60 104 70 116" opacity={0.6} /><path d="M76 142 Q88 150 98 162" opacity={0.6} /></g>,
      }
    case 'flats':
      return {
        body: <g><path d="M24 150 Q30 128 62 126 L120 130 Q170 134 176 152 Q176 164 160 166 H34 Q24 164 24 150 Z" /><path d="M36 110 Q42 88 74 86 L132 90 Q180 94 184 112 Q184 124 170 126 H46 Q36 124 36 110 Z" opacity={0.9} /></g>,
        detail: <g {...line}><path d="M62 128 Q100 146 140 132" /><path d="M74 88 Q112 106 150 92" /><path d="M34 166 H160 M46 126 H170" stroke={shade(d, -0.2)} strokeWidth={3} /></g>,
      }
    case 'sandals':
      return {
        body: <g><path d="M24 156 Q24 144 50 142 H156 Q178 144 178 156 Q178 166 156 168 H50 Q24 166 24 156 Z" /><path d="M36 112 Q36 100 62 98 H166 Q186 100 186 112 Q186 122 166 124 H62 Q36 122 36 112 Z" opacity={0.9} /></g>,
        detail: <g fill="none" stroke={shade(d, -0.15)} strokeWidth={7} strokeLinecap="round"><path d="M70 150 Q90 120 112 150" /><path d="M128 150 Q140 132 152 150" /><path d="M82 106 Q102 78 124 106" /><path d="M140 106 Q152 88 164 106" /></g>,
      }
    case 'boots':
      return {
        body: <g><path d="M40 70 H84 L86 132 Q120 136 150 146 Q172 152 172 170 H36 Z" /><path d="M64 40 H108 L110 102 Q144 106 172 116 Q190 122 190 138 H60 Z" opacity={0.9} /></g>,
        detail: <g><path d="M36 170 H172 V178 H36 Z M60 138 H190 V146 H60 Z" fill={shade(d, -0.3)} /><g {...line}><path d="M84 76 V130 M108 46 V100" opacity={0.6} /></g></g>,
      }
    case 'earrings':
      return {
        body: <g><circle cx={72} cy={130} r={22} /><circle cx={132} cy={130} r={22} /><path d="M72 108 V84" /><path d="M132 108 V84" /></g>,
        detail: <g fill="none" stroke={d} strokeWidth={3}><path d="M72 84 Q72 66 84 70" /><path d="M132 84 Q132 66 144 70" /><circle cx={72} cy={130} r={10} /><circle cx={132} cy={130} r={10} /></g>,
      }
    case 'necklace':
      return {
        body: <g><path d="M48 40 Q100 160 152 40" fill="none" strokeWidth={5} /><path d="M100 128 L112 148 L100 170 L88 148 Z" /></g>,
        detail: <g fill="none" stroke={d} strokeWidth={1.4}><path d="M48 40 Q100 160 152 40" strokeDasharray="2 4" /></g>,
      }
    case 'bag':
      return {
        body: <path d="M40 100 Q40 84 56 84 H144 Q160 84 160 100 V164 Q160 180 144 180 H56 Q40 180 40 164 Z" />,
        detail: <g><path d="M40 100 Q40 84 56 84 H144 Q160 84 160 100 V122 Q100 140 40 122 Z" fill={shade(d, 0.2)} opacity={0.35} /><circle cx={100} cy={128} r={5} fill={accent} /><path d="M60 84 Q100 30 140 84" fill="none" stroke={d} strokeWidth={3} /></g>,
      }
    case 'belt':
      return {
        body: <path d="M14 96 H186 V122 H14 Z" />,
        detail: <g><rect x={66} y={88} width={34} height={42} rx={4} fill="none" stroke={accent} strokeWidth={5} /><path d="M66 109 H100" stroke={accent} strokeWidth={3} />{[124, 140, 156].map((x) => <circle key={x} cx={x} cy={109} r={2.4} fill={d} />)}</g>,
      }
    case 'tights':
      return {
        body: <path d="M66 16 H134 L130 196 Q132 212 112 212 L106 200 L104 80 L96 80 L94 200 L88 212 Q68 212 70 196 Z" />,
        detail: <g {...line}><path d="M66 30 H134" /></g>,
      }
    case 'sunglasses':
      return {
        body: <g><path d="M26 92 H92 Q94 132 60 134 Q28 132 26 92 Z" /><path d="M108 92 H174 Q172 132 140 134 Q106 132 108 92 Z" /></g>,
        detail: <g fill="none" stroke={d} strokeWidth={4}><path d="M92 98 Q100 90 108 98" /><path d="M26 92 L14 86 M174 92 L186 86" /></g>,
      }
    case 'hat':
      return {
        body: <g><ellipse cx={100} cy={140} rx={84} ry={26} /><path d="M58 138 Q60 82 100 80 Q140 82 142 138 Z" /></g>,
        detail: <g><path d="M60 124 Q100 134 140 124 L141 134 Q100 144 59 134 Z" fill={accent} /></g>,
      }
  }
}

/** A studio-style product illustration of one garment, drawn in its exact colour. */
export function GarmentArt({ kind, hex, className, label, bare }: { kind: GarmentKind; hex: string; className?: string; label?: string; bare?: boolean }) {
  const id = useId().replace(/:/g, '')
  const pale = light(hex)
  const stroke = pale ? shade(hex, -0.28) : shade(hex, -0.35)
  const detail = pale ? shade(hex, -0.4) : shade(hex, 0.35)
  const { body, detail: extra } = parts(kind, detail, '#C9A24A')
  return (
    <svg viewBox="0 0 200 230" preserveAspectRatio="xMidYMid meet" className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <radialGradient id={`bg${id}`} cx="50%" cy="40%" r="75%">
          <stop offset="0%" stopColor="#FBF6EF" />
          <stop offset="100%" stopColor="#E9DDCD" />
        </radialGradient>
        <linearGradient id={`sh${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity={0.28} />
          <stop offset="55%" stopColor="#fff" stopOpacity={0} />
          <stop offset="100%" stopColor="#000" stopOpacity={0.22} />
        </linearGradient>
        <filter id={`ds${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#5a3b22" floodOpacity="0.22" />
        </filter>
      </defs>
      {!bare && <rect width="200" height="230" fill={`url(#bg${id})`} />}
      <ellipse cx="100" cy="220" rx="70" ry="6" fill="#5a3b22" opacity="0.10" />
      <g transform="translate(0 4)" filter={`url(#ds${id})`}>
        <g fill={hex} stroke={stroke} strokeWidth={1.4} strokeLinejoin="round">{body}</g>
        <g fill={`url(#sh${id})`} stroke="none" style={{ mixBlendMode: 'soft-light' }}>{body}</g>
        {extra}
      </g>
    </svg>
  )
}
