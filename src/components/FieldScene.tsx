import React from 'react';

const HORIZON = 118;
const VANISH_X = 830;
const ROWS = 26;

/** Ufukta birleşen ekim sıraları; renkler tema değişkenlerinden gelir. */
const rows = Array.from({ length: ROWS }, (_, i) => {
  const near = (n: number) => -900 + n * 130;
  const far = (n: number) => VANISH_X + (n - ROWS / 2) * 9;
  return {
    points: `${far(i)},${HORIZON} ${far(i + 1)},${HORIZON} ${near(i + 1)},340 ${near(i)},340`,
    fill: i > 15 ? (i % 2 ? 'var(--gold)' : 'var(--gold-2)') : i % 2 ? 'var(--row)' : 'var(--row-2)',
  };
});

const EARS = [
  [1012, 330, 1.25, -9], [1058, 340, 1.5, 3], [1104, 334, 1.3, 10], [1150, 344, 1.6, -4],
  [1186, 336, 1.35, 8], [968, 342, 1.05, -3],
];

const Wheat: React.FC<{ x: number; y: number; s: number; tilt: number }> = ({ x, y, s, tilt }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
    <path d="M0 0V-70" stroke="var(--ear-2)" strokeWidth="2.4" />
    <path d="M0-26C-14-32-20-44-22-56-8-50-1-40 0-26Z" fill="var(--ear-2)" />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <g key={i}>
        <ellipse cx="-5" cy={-68 - i * 9} rx="4.4" ry="8" transform={`rotate(-26 -5 ${-68 - i * 9})`} fill="var(--ear)" />
        <ellipse cx="5" cy={-68 - i * 9} rx="4.4" ry="8" transform={`rotate(26 5 ${-68 - i * 9})`} fill="var(--ear-2)" />
        <path d={`M-7 ${-74 - i * 9}l-7-17M7 ${-74 - i * 9}l7-17`} stroke="var(--ear)" strokeWidth="1.1" />
      </g>
    ))}
    <ellipse cy="-124" rx="4" ry="8" fill="var(--ear)" />
  </g>
);

/** Genel Bakış'ın üstündeki manzara: gündüz temasında güneş, koyu temada ay ve yıldızlar. */
export const FieldScene: React.FC = () => (
  <svg
    viewBox="0 -90 1200 430"
    preserveAspectRatio="xMaxYMax slice"
    aria-hidden="true"
    className="field-scene absolute inset-0 h-full w-full"
  >
    <defs>
      <linearGradient id="scene-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--sky)" />
        <stop offset=".48" stopColor="var(--sky-2)" />
      </linearGradient>
    </defs>
    <rect y="-90" width="1200" height="430" fill="url(#scene-sky)" />
    <g className="scene-stars" fill="#fff">
      {[[640, -62], [720, -20], [800, -66], [1010, -30], [1060, 40], [900, 10]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="1.6" />
      ))}
    </g>
    <g className="scene-sun">
      <circle cx="1132" cy="-44" r="40" fill="var(--halo)" />
      <circle cx="1132" cy="-44" r="26" fill="var(--sun)" />
    </g>
    <path d="M770-14a13 13 0 0 1 24-6 17 17 0 0 1 32 5 11 11 0 0 1 3 21H776a10 10 0 0 1-6-20Z" fill="var(--cloud)" />
    <path className="scene-cloud" d="M930 34a9 9 0 0 1 17-4 12 12 0 0 1 22 4 8 8 0 0 1 2 15H934a7 7 0 0 1-4-15Z" fill="var(--cloud)" />

    <path d="M0 104C90 84 150 62 230 78 320 96 360 92 440 72 530 50 600 92 690 86 770 80 830 66 910 84 1010 104 1100 70 1200 86V150H0Z" fill="var(--far)" />
    <path d="M0 118C140 92 250 100 380 112 520 124 640 96 780 106 930 116 1050 96 1200 110V160H0Z" fill="var(--mid)" />
    <rect y={HORIZON} width="1200" height="222" fill="var(--row)" />
    {rows.map((row) => (
      <polygon key={row.points} points={row.points} fill={row.fill} />
    ))}

    {/* Kavaklar ve çiftlik evi */}
    <g transform="translate(110 0)">
    {[596, 614, 631].map((x, i) => (
      <g key={x}>
        <path d={`M${x} 124V${100 - i * 3}`} stroke="var(--trunk)" strokeWidth="2.4" />
        <ellipse cx={x} cy={93 - i * 2} rx="7.5" ry="24" fill="var(--tree)" />
        <path d={`M${x} ${69 - i * 2}a7.5 24 0 0 0 0 48Z`} fill="var(--tree-2)" />
      </g>
    ))}
    <path d="M654 124V103H698V124Z" fill="var(--wall)" />
    <path d="M654 124V103H668V124Z" fill="var(--wall-2)" />
    <path d="M648 104L664 88H692L704 104Z" fill="var(--roof)" />
    <rect x="678" y="109" width="9" height="8" fill="var(--window)" />
    </g>

    {EARS.map(([x, y, s, tilt]) => (
      <Wheat key={x} x={x} y={y} s={s} tilt={tilt} />
    ))}
  </svg>
);
