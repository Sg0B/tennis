import type { ReactNode } from 'react'

const forest = '#193D32'
const ivory = '#F5F1E7'
const lime = '#D1DE9B'

function Ball({ x = 32, y = 32, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <circle r="25" fill={lime} stroke={forest} strokeWidth="4"/>
    <path d="M12-21C11-2-17-12-19 15M23 4C16 9 10 14 6 23" fill="none" stroke={ivory} strokeWidth="3"/>
  </g>
}

export type SymbolName = 'ball' | 'balls' | 'racket' | 'court' | 'net' | 'board' | 'tube' | 'bag' | 'shoe' | 'rain' | 'gift' | 'mascot' | 'check' | 'calendar' | 'home' | 'score' | 'chat' | 'bell' | 'menu' | 'arrow' | 'back' | 'pin' | 'family' | 'wait' | 'move' | 'renew' | 'empty' | 'pay' | 'history' | 'roof' | 'document'

const court = <><path d="M13 10h38l10 44H3z" fill={forest} stroke={forest} strokeWidth="4"/><path d="M14 13h36l9 39H5zM21 13l-7 39m29-39 7 39M11 33h42M19 21h26M16 43h32M32 21v22" fill="none" stroke={ivory} strokeWidth="2"/></>

const illustrations: Partial<Record<SymbolName, ReactNode>> = {
  ball: <Ball/>,
  balls: <><Ball x={32} y={17} scale={.53}/><Ball x={20} y={43} scale={.53}/><Ball x={44} y={43} scale={.53}/></>,
  racket: <><g transform="rotate(36 32 32)"><path d="M32 36v24" stroke={forest} strokeWidth="8" strokeLinecap="round"/><ellipse cx="32" cy="21" rx="14" ry="19" fill={ivory} stroke={forest} strokeWidth="4"/><path d="M25 7v28m7-31v34m7-31v28M21 13h22M19 20h26M20 27h24M23 34h18" stroke={forest} strokeWidth="1.5"/><path d="M29 51h6m-6 5h6" stroke={ivory}/></g><Ball x={23} y={33} scale={.26}/></>,
  court,
  net: <><path d="M6 17q26 8 52 0v30Q32 51 6 47z" fill={ivory} stroke={forest} strokeWidth="3"/><path d="M6 24q26 7 52 0M6 31q26 6 52 0M6 38q26 5 52 0M13 20v28m8-26v27m8-27v27m8-27v27m8-27v27m8-29v28M6 15v38m52-38v38" stroke={forest} strokeWidth="3" fill="none"/></>,
  board: <><rect x="3" y="12" width="58" height="37" rx="6" fill={forest}/><path d="m13 46-3 10m41-10 3 10" stroke={forest} strokeWidth="5"/><rect x="8" y="18" width="22" height="25" rx="4" fill={ivory}/><rect x="34" y="18" width="22" height="25" rx="4" fill={ivory}/><text x="32" y="36" fill={forest} fontSize="16" fontWeight="900" textAnchor="middle">40 15</text></>,
  tube: <><rect x="18" y="5" width="28" height="54" rx="4" fill={ivory} stroke={forest} strokeWidth="3"/><Ball x={32} y={19} scale={.34}/><Ball x={32} y={35} scale={.34}/><Ball x={32} y={51} scale={.34}/><path d="M17 7h30m-30 52h30" stroke={forest} strokeWidth="6"/></>,
  bag: <><path d="M21 29q0-22 11-22t11 22" fill="none" stroke={forest} strokeWidth="4"/><path d="M17 22h31q12 0 13 22t-9 10H12Q0 54 4 41t13-19" fill={forest}/><path d="m39 24-19 28" stroke={ivory} strokeWidth="5"/><Ball x={46} y={38} scale={.28}/></>,
  shoe: <><path d="M4 39q19-4 28-19l7-1 7 8q6 3 10-6 4-4 5 15l1 11q-15 9-51 6-10-1-7-14" fill={ivory} stroke={forest} strokeWidth="4"/><path d="M5 43q18 5 33-1t23-4l1 9q-15 9-51 6z" fill={lime} stroke={forest} strokeWidth="3"/><path d="m24 29 5 4m0-9 5 4m0-8 5 4m1 9 7 5" stroke={forest} strokeWidth="3"/></>,
  rain: <><path d="M14 23a8 8 0 0 1 4-15 12 12 0 0 1 22-1 9 9 0 1 1 4 16z" fill={forest}/><path d="m22 27-4 6m14-6-4 6m14-6-4 6" stroke={forest} strokeWidth="3" strokeLinecap="round"/><g transform="translate(2 31) scale(.93 .52)">{court}</g></>,
  gift: <><rect x="5" y="16" width="54" height="37" rx="6" fill={forest}/><path d="M21 17v34M7 29l50-4M22 28c-25-10-8-19 0 0 10-20 24-11 0 0l-9 11m9-11 8 10" fill="none" stroke={lime} strokeWidth="3"/><Ball x={43} y={39} scale={.29}/></>,
  mascot: <><Ball x={27} y={36} scale={.88}/><path d="M6 28Q10 1 37 10q8-2 17 2 7 4-5 12Q29 19 6 32z" fill={ivory} stroke={forest} strokeWidth="3"/><path d="M9 29q24-18 44-15-3 6-9 9-18-3-35 6" fill={forest}/><ellipse cx="23" cy="37" rx="2.5" ry="3.5" fill={forest}/><ellipse cx="36" cy="36" rx="2.5" ry="3.5" fill={forest}/><path d="M24 43q7 3 13-1-4 12-13 1" fill={forest}/><path d="m56 6 2-4m0 9 5-2" stroke={forest} strokeWidth="2"/></>,
  check: <><Ball/><path d="m20 33 8 8 17-19" fill="none" stroke={forest} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></>,
}

const lines: Partial<Record<SymbolName, string>> = {
  calendar: 'M6 6h12v15H4V6h2m2-3v6m8-6v6M4 11h14',
  home: 'm2 11 10-8 10 8M5 10v11h5v-6h4v6h5V10',
  score: 'M4 21v-6h4v6zm6 0V4h4v17zm6 0V9h4v12z',
  chat: 'M4 20l1-5a8 8 0 1 1 4 4z',
  bell: 'M3 17h18l-3-4V9a6 6 0 0 0-12 0v4zm7 3a2 2 0 0 0 4 0M12 2v1',
  menu: 'M3 5h18M3 12h18M3 19h18',
  arrow: 'm9 5 7 7-7 7',
  back: 'm11 5-7 7 7 7M4 12h16',
  pin: 'M12 22S5 14 5 9a7 7 0 1 1 14 0c0 5-7 13-7 13zm0-11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  family: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0m1-16a3 3 0 0 1 0 6m1 4a5 5 0 0 1 4 5',
  wait: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-16v6h4',
  move: 'M3 7h17m-4-4 4 4-4 4m5 6H4m4-4-4 4 4 4',
  renew: 'M4 10a8 8 0 0 1 14-4l2 3m0-5v5h-5m5 5a8 8 0 0 1-14 4l-2-3m0 5v-5h5',
  empty: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM5 19 19 5',
  pay: 'M3 5h18v14H3zM3 10h18M6 15h4',
  history: 'M3 12a9 9 0 1 1 2 6M3 5v7h6m3-5v6l4 2',
  roof: 'm2 11 10-8 10 8M5 11v9h14v-9M8 16h8',
  document: 'M5 2h10l4 4v16H5zm10 0v5h4M8 12h8m-8 4h8',
}

export function Icon({ name, className }: { name: SymbolName; className?: string }) {
  const drawing = illustrations[name]
  return <svg className={className ?? 'icon'} viewBox={drawing ? '0 0 64 64' : '0 0 24 24'} aria-hidden="true">
    {drawing ?? <path d={lines[name]} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>}
  </svg>
}

export function CourtPrint() {
  return <svg className="court-print" viewBox="0 0 500 350" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <pattern id="mesh" width="11" height="10" patternUnits="userSpaceOnUse"><path d="M0 10V0h11" fill="none" stroke="#D1DE9B" strokeWidth=".8"/></pattern>
      <pattern id="grain" width="13" height="11" patternUnits="userSpaceOnUse">
        <path d="M1 1h1m7 4h1m-5 4h1m6 1h1M3 4h1m8-3h1" stroke="#193D32" strokeWidth="1.2" opacity=".58"/>
        <path d="M0 7h1m5-5h1m2 7h1" stroke="#F5F1E7" strokeWidth="1" opacity=".5"/>
      </pattern>
      <linearGradient id="ball-ink" x1="0" x2="1" y1="0" y2="1"><stop offset=".36" stopColor="#D1DE9B"/><stop offset=".7" stopColor="#81978A"/><stop offset=".86" stopColor="#193D32"/></linearGradient>
    </defs>
    <path d="M0 131q8-25 23-10 6-21 23-21 12-21 23-7 14-5 20 9 20-8 28 20 16-6 25 12 15-6 26 10 24-13 37 12 25-8 34 8 24-25 45-12 8-33 28-25 5-30 30-28 1-19 23-14 13-29 36-14 10-20 30-20 7-29 32-26 7-29 37-30v215H0z" fill="#193D32"/>
    <path d="M0 209 500 197v153H0z" fill="#81978A"/>
    <path d="M0 288 500 220v8L28 350H0zM0 215l500-12v5L0 219z" fill="#F5F1E7"/>
    <path d="M58 156 500 93v115L58 213z" fill="url(#mesh)"/>
    <path d="M54 213v-58l446-62" fill="none" stroke="#F5F1E7" strokeWidth="6"/>
    <path d="M0 220h500v130H0z" fill="url(#grain)" opacity=".8"/>
    <ellipse cx="390" cy="314" rx="91" ry="14" transform="rotate(4 390 314)" fill="#193D32"/>
    <circle cx="363" cy="239" r="67" fill="url(#ball-ink)" stroke="#193D32" strokeWidth="3"/>
    <path d="M339 180c-28 29-34 90 2 119m6 0c13-41 40-68 79-74" fill="none" stroke="#F5F1E7" strokeWidth="6"/>
    <circle cx="363" cy="239" r="63" fill="url(#grain)" opacity=".65"/>
  </svg>
}
