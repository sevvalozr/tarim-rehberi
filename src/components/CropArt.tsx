import React from 'react';

/** Ürünlerin 64x64'lük elle çizilmiş küçük resimleri. Süs amaçlıdır; ürün adı her zaman yanında yazar. */
interface EarOptions {
  color: string;
  shade: string;
  pairs: number;
  awn: number;
  stem?: string;
}

const Ear: React.FC<EarOptions & { x: number; tilt: number; scale?: number }> = ({
  x,
  tilt,
  scale = 1,
  color,
  shade,
  pairs,
  awn,
  stem = '#7d8f2f',
}) => (
  <g transform={`translate(${x} 60) rotate(${tilt}) scale(${scale})`}>
    <path d="M0 4V-26" stroke={stem} strokeWidth="2" strokeLinecap="round" />
    {Array.from({ length: pairs }, (_, i) => {
      const y = -20 - i * 5;
      return (
        <g key={i}>
          {awn > 0 && (
            <path
              d={`M-4 ${y - 2}L${-5 - awn * 0.35} ${y - awn}M4 ${y - 2}L${5 + awn * 0.35} ${y - awn}`}
              stroke={color}
              strokeWidth=".9"
              strokeLinecap="round"
            />
          )}
          <ellipse cx="-3.4" cy={y} rx="2.6" ry="4.4" transform={`rotate(-28 -3.4 ${y})`} fill={color} />
          <ellipse cx="3.4" cy={y} rx="2.6" ry="4.4" transform={`rotate(28 3.4 ${y})`} fill={shade} />
        </g>
      );
    })}
    <ellipse cy={-21 - pairs * 5} rx="2.4" ry="4.6" fill={color} />
  </g>
);

const ears = (options: EarOptions) => (
  <>
    <Ear {...options} x={22} tilt={-14} scale={0.84} />
    <Ear {...options} x={43} tilt={13} scale={0.84} />
    <Ear {...options} x={32} tilt={0} />
  </>
);

const Bean: React.FC<{ x: number; y: number; turn: number; fill: string; shade: string }> = ({
  x,
  y,
  turn,
  fill,
  shade,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <path d="M-10 0C-10-8 10-8 10 0 10 7 4 6 0 3.5-4 6-10 7-10 0Z" fill={fill} />
    <path d="M-10 0C-10 7-4 6 0 3.5 4 6 10 7 10 0 8 3 3 1 0 1-3 1-8 3-10 0Z" fill={shade} />
  </g>
);

const flower = (x: number, y: number, r: number, petal: string, count: number, heart: string) => (
  <g key={`${x}-${y}`}>
    {Array.from({ length: count }, (_, i) => (
      <ellipse
        key={i}
        cx={x}
        cy={y - r}
        rx={r * 0.62}
        ry={r * 0.85}
        fill={petal}
        transform={`rotate(${(360 / count) * i} ${x} ${y})`}
      />
    ))}
    <circle cx={x} cy={y} r={r * 0.42} fill={heart} />
  </g>
);

const LEAF = '#3f8f3a';
const LEAF_DARK = '#2c6e2f';

const ART: Record<string, { ground: string; art: React.ReactNode }> = {
  bugday: { ground: '#fbe7ae', art: ears({ color: '#e0a21b', shade: '#bf7f10', pairs: 5, awn: 5 }) },
  arpa: { ground: '#f3ecc0', art: ears({ color: '#cfae3a', shade: '#a98a22', pairs: 5, awn: 17 }) },
  cavdar: {
    ground: '#e6e6d2',
    art: ears({ color: '#a99a5c', shade: '#83763f', pairs: 6, awn: 8, stem: '#7c8a63' }),
  },
  yulaf: {
    ground: '#f6e9cf',
    art: (
      <>
        <path
          d="M32 60V10M32 40C22 38 16 34 13 27M32 40C42 38 48 34 51 27M32 26C25 24 21 20 19 14M32 26C39 24 43 20 45 14"
          fill="none"
          stroke="#8f8a3a"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {[[13, 32], [51, 32], [19, 19], [45, 19], [32, 12], [23, 43], [41, 43]].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <path d={`M${x} ${y - 7}q-6 7 0 15q2-8 0-15`} fill="#dcb768" />
            <path d={`M${x} ${y - 7}q6 7 0 15q-2-8 0-15`} fill="#b98f42" />
          </g>
        ))}
      </>
    ),
  },
  nohut: {
    ground: '#dff0cf',
    art: (
      <>
        <path d="M10 26C18 10 38 6 54 14 48 26 26 34 10 26Z" fill={LEAF} />
        <path d="M10 26C26 24 42 20 54 14 48 26 26 34 10 26Z" fill={LEAF_DARK} />
        {[[22, 42, 11], [43, 44, 11], [33, 32, 9]].map(([x, y, r]) => (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill="#edc98a" />
            <path d={`M${x - r} ${y}a${r} ${r} 0 0 0 ${r * 2} 0q-${r} ${r * 0.7}-${r * 2} 0`} fill="#cf9f55" />
            <path d={`M${x - 2} ${y - r + 1}q3-5 5 1`} fill="#cf9f55" />
          </g>
        ))}
      </>
    ),
  },
  mercimek: {
    ground: '#fbdcc4',
    art: (
      <>
        {[
          [32, 22, '#dd6b35', '#b84c1e'], [18, 34, '#8a9a3f', '#66762a'], [44, 34, '#e58447', '#bd5a26'],
          [31, 40, '#dd6b35', '#b84c1e'], [14, 50, '#e58447', '#bd5a26'], [48, 50, '#8a9a3f', '#66762a'],
          [31, 54, '#e58447', '#bd5a26'],
        ].map(([x, y, fill, shade]) => (
          <g key={`${x}-${y}`}>
            <ellipse cx={x} cy={Number(y) + 2} rx="11" ry="6.5" fill={String(shade)} />
            <ellipse cx={x} cy={y} rx="11" ry="6" fill={String(fill)} />
          </g>
        ))}
      </>
    ),
  },
  'kuru-fasulye': {
    ground: '#d5ead0',
    art: (
      <>
        <path d="M6 22C18 32 42 28 56 10 60 26 38 44 14 34 9 32 6 27 6 22Z" fill={LEAF} />
        <path d="M6 22C18 36 44 32 56 10 60 26 38 44 14 34 9 32 6 27 6 22Z" fill={LEAF_DARK} />
        <Bean x={20} y={46} turn={-14} fill="#fffaf0" shade="#d9cdb6" />
        <Bean x={42} y={42} turn={18} fill="#fffaf0" shade="#d9cdb6" />
        <Bean x={38} y={55} turn={-6} fill="#fffaf0" shade="#d9cdb6" />
      </>
    ),
  },
  soya: {
    ground: '#e7efc2',
    art: (
      <>
        {[[0, 0, 1], [6, 23, 0.86]].map(([x, y, s]) => (
          <g key={y} transform={`translate(${x} ${y}) scale(${s}) rotate(-12 32 24)`}>
            <path d="M6 24C10 12 20 13 24 17 30 11 38 12 42 17 48 12 56 15 60 25 52 32 46 32 42 30 36 34 29 34 24 30 18 34 10 32 6 24Z" fill="#8fb340" />
            <path d="M6 24C22 27 44 27 60 25 52 32 46 32 42 30 36 34 29 34 24 30 18 34 10 32 6 24Z" fill="#6d9129" />
            <circle cx="17" cy="22" r="4" fill="#b4d267" />
            <circle cx="33" cy="21" r="4" fill="#b4d267" />
            <circle cx="49" cy="22" r="4" fill="#b4d267" />
          </g>
        ))}
      </>
    ),
  },
  aycicegi: {
    ground: '#cfe8f3',
    art: (
      <>
        <path d="M32 34V64" stroke={LEAF_DARK} strokeWidth="3.4" />
        <path d="M32 56C22 56 15 52 12 45 22 43 30 47 32 56ZM32 60C42 60 50 55 53 48 42 46 34 51 32 60Z" fill={LEAF} />
        {Array.from({ length: 14 }, (_, i) => (
          <ellipse key={i} cx="32" cy="11" rx="4.2" ry="8.5" fill={i % 2 ? '#f6b81f' : '#e79a0c'} transform={`rotate(${(360 / 14) * i} 32 26)`} />
        ))}
        <circle cx="32" cy="26" r="10" fill="#6b3d1a" />
        <circle cx="32" cy="26" r="6" fill="#4c290f" />
      </>
    ),
  },
  kanola: {
    ground: '#d6ecd0',
    art: (
      <>
        <path d="M32 64V22M32 48L17 32M32 44L48 30" stroke={LEAF_DARK} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M32 60C22 62 14 57 11 50 21 47 30 51 32 60Z" fill={LEAF} />
        {flower(16, 28, 7, '#f7cf1d', 4, '#c98f0a')}
        {flower(48, 26, 7, '#f7cf1d', 4, '#c98f0a')}
        {flower(32, 17, 8, '#fbdc3e', 4, '#c98f0a')}
      </>
    ),
  },
  misir: {
    ground: '#dcefc4',
    art: (
      <>
        <path d="M32 6C42 8 45 26 42 50H22C19 26 22 8 32 6Z" fill="#f4be2b" />
        {[13, 20, 27, 34, 41].map((y) =>
          [25, 32, 39].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#dd9b12" />)
        )}
        <path d="M32 62C14 58 10 40 14 22 24 32 30 44 32 62Z" fill={LEAF} />
        <path d="M32 62C50 58 54 40 50 22 40 32 34 44 32 62Z" fill={LEAF_DARK} />
      </>
    ),
  },
  domates: {
    ground: '#fcd9cc',
    art: (
      <>
        <path d="M32 18C48 10 58 24 56 38 54 52 44 58 32 58 20 58 10 52 8 38 6 24 16 10 32 18Z" fill="#dd3b2a" />
        <path d="M56 38C54 52 44 58 32 58 20 58 10 52 8 38 18 52 44 54 56 38Z" fill="#b32619" />
        <path d="M32 20L20 14 28 26 24 32 32 26 40 32 37 25 46 15 34 18 33 8H30Z" fill={LEAF_DARK} />
        <path d="M15 30q2-6 7-8" stroke="#f58a77" strokeWidth="3" strokeLinecap="round" fill="none" />
      </>
    ),
  },
  biber: {
    ground: '#f9dcd2',
    art: (
      <>
        <path d="M44 18C56 24 50 44 34 52 24 57 12 58 6 54 20 50 24 40 26 28 28 17 38 14 44 18Z" fill="#d6301f" />
        <path d="M50 26C52 40 44 47 34 52 24 57 12 58 6 54 28 53 42 42 50 26Z" fill="#a81f13" />
        <path d="M30 20C34 12 46 11 49 21 42 18 36 18 30 20Z" fill={LEAF_DARK} />
        <path d="M41 14C41 9 44 6 49 5" stroke={LEAF_DARK} strokeWidth="4" strokeLinecap="round" fill="none" />
      </>
    ),
  },
  'seker-pancari': {
    ground: '#e4ead6',
    art: (
      <>
        <path d="M32 28C22 24 14 14 16 4 26 6 32 16 32 28ZM32 28C42 24 50 14 48 4 38 6 32 16 32 28Z" fill={LEAF} />
        <path d="M32 28C27 18 28 8 32 2 36 8 37 18 32 28Z" fill={LEAF_DARK} />
        <path d="M14 34C16 24 48 24 50 34 50 46 38 50 32 63 26 50 14 46 14 34Z" fill="#f2e7d3" />
        <path d="M50 34C50 46 38 50 32 63 30 58 40 46 42 28 47 29 50 31 50 34Z" fill="#cdb892" />
        <path d="M19 38h9M34 45h8M24 46h5" stroke="#b9a27a" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  patates: {
    ground: '#ecdcc2',
    art: (
      <>
        <path d="M10 26C12 12 30 10 40 16 50 22 48 38 36 42 22 46 8 40 10 26Z" fill="#cf9b56" />
        <path d="M45 26C46 36 38 42 30 43 18 44 9 38 10 28 20 40 38 38 45 26Z" fill="#a87436" />
        <path d="M26 46C28 36 48 34 55 42 60 52 50 60 40 60 30 60 25 54 26 46Z" fill="#dcab67" />
        <path d="M57 48C57 56 48 60 40 60 30 60 25 54 26 48 34 56 48 57 57 48Z" fill="#b5803f" />
        <path d="M20 24q3-2 5 0M33 22q3-2 5 0M26 33q3-2 5 0M37 47q3-2 5 0M47 46q3-2 5 0" stroke="#8a5b27" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </>
    ),
  },
  pamuk: {
    ground: '#cfe1ec',
    art: (
      <>
        <path d="M32 44V64" stroke="#7a5230" strokeWidth="3.4" />
        <circle cx="21" cy="30" r="12" fill="#fff" />
        <circle cx="43" cy="30" r="12" fill="#e9eef2" />
        <circle cx="32" cy="20" r="12" fill="#fff" />
        <circle cx="32" cy="36" r="11" fill="#f5f8fa" />
        <path d="M32 50C20 50 12 44 10 34 20 38 27 42 32 50ZM32 50C44 50 52 44 54 34 44 38 37 42 32 50Z" fill="#8a5a33" />
        <path d="M32 50C28 44 28 38 32 34 36 38 36 44 32 50Z" fill="#6d4424" />
      </>
    ),
  },
  yonca: {
    ground: '#e3dcf0',
    art: (
      <>
        <path d="M32 64V26M32 50L16 42M32 46L48 40" stroke={LEAF_DARK} strokeWidth="2.4" strokeLinecap="round" />
        {[[14, 40], [50, 38]].map(([x, y]) => (
          <g key={x}>
            <ellipse cx={x - 6} cy={y} rx="6.5" ry="4.6" fill={LEAF} />
            <ellipse cx={x + 6} cy={y} rx="6.5" ry="4.6" fill={LEAF_DARK} />
            <ellipse cx={x} cy={y - 6} rx="4.6" ry="6.5" fill={LEAF} />
          </g>
        ))}
        {[[32, 9], [26, 14], [38, 14], [24, 21], [32, 18], [40, 21], [28, 27], [36, 27]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx="4.4" ry="5.4" fill={i % 2 ? '#8b5fc0' : '#6d44a3'} />
        ))}
      </>
    ),
  },
  'kuru-sogan': {
    ground: '#f8e0c4',
    art: (
      <>
        <path d="M32 6C33 14 36 18 44 23 58 31 56 54 32 56 8 54 6 31 20 23 28 18 31 14 32 6Z" fill="#d98a3a" />
        <path d="M32 6C33 14 36 18 44 23 58 31 56 54 32 56 46 46 44 26 32 6Z" fill="#b2621f" />
        <path d="M30 14C24 26 18 36 24 53M32 16C31 30 31 42 32 55" stroke="#a5571a" strokeWidth="1.5" fill="none" />
        <path d="M27 56l-3 5M32 56v6M37 56l3 5" stroke="#8a6a45" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
};

export const CropArt: React.FC<{ cropId: string; className?: string }> = ({
  cropId,
  className = 'h-16 w-16 rounded-2xl',
}) => {
  const item = ART[cropId];
  if (!item) return null;
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      style={{ backgroundColor: item.ground }}
    >
      {item.art}
    </svg>
  );
};
