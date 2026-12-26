import React from 'react';

// A small Santa hat. Used on the logo and floating around the page.
export function Hat({ size = 28, style, className }) {
  return (
    <svg className={className} style={style} width={size} height={size * 0.9} viewBox="0 0 40 36" aria-hidden="true" focusable="false">
      <path d="M6 28 C6 14 14 4 28 5 C25 9 25 14 27 20 C29 24 33 26 34 28Z" fill="#D8322F" />
      <path d="M6 28 C6 20 9 13 14 8 C13 15 14 22 18 28Z" fill="#B3221F" opacity=".55" />
      <rect x="3" y="25" width="34" height="8" rx="4" fill="#FFFFFF" />
      <rect x="3" y="25" width="34" height="8" rx="4" fill="none" stroke="#E4ECF2" strokeWidth="1" />
      <circle cx="30" cy="6" r="4.6" fill="#FFFFFF" stroke="#E4ECF2" strokeWidth="1" />
    </svg>
  );
}

const rnd = (i, a, b, k = 1) => a + (((Math.sin(i * 12.9898 * k + 78.233) * 43758.5453) % 1 + 1) % 1) * (b - a);

function Sleigh() {
  return (
    <svg width="320" height="110" viewBox="0 0 320 110" aria-hidden="true" focusable="false">
      {/* ropes */}
      <path d="M118 52 L186 70 M60 50 L118 52" stroke="#8A6A3A" strokeWidth="1.6" fill="none" />
      {/* reindeer 1 and 2 */}
      {[0, 58].map((dx, k) => (
        <g key={k} transform={'translate(' + dx + ' 0)'} className={k ? 'xm-gallop2' : 'xm-gallop'}>
          <ellipse cx="36" cy="52" rx="22" ry="11" fill="#9A6A3C" />
          <ellipse cx="36" cy="56" rx="17" ry="6" fill="#B98852" opacity=".7" />
          <path d="M18 46 L6 30 L12 28 L24 40Z" fill="#9A6A3C" />
          <ellipse cx="6" cy="27" rx="8" ry="6" fill="#9A6A3C" />
          <circle cx="0" cy="28" r="3.2" fill="#E5303A" />
          <path d="M8 21 L5 10 M5 10 L1 12 M5 10 L9 8 M12 21 L15 10 M15 10 L19 12 M15 10 L11 8" stroke="#6B4423" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M20 60 L14 76 M28 62 L26 78 M46 62 L50 76 M54 58 L62 70" stroke="#7B5230" strokeWidth="3.4" strokeLinecap="round" fill="none" />
          <path d="M58 48 L64 44" stroke="#9A6A3C" strokeWidth="4" strokeLinecap="round" />
        </g>))}
      {/* sleigh */}
      <g transform="translate(180 0)">
        <path d="M0 58 C0 80 16 86 40 86 L108 86 C122 86 130 78 134 62 L128 60 C122 72 114 76 104 76 L44 76 C22 76 12 70 10 58Z" fill="#C8262B" />
        <path d="M-6 92 L116 92 C128 92 138 84 140 70" stroke="#E4B340" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M10 92 L10 80 M96 92 L96 80" stroke="#E4B340" strokeWidth="3" />
        <path d="M14 62 L128 62" stroke="#E4B340" strokeWidth="3" strokeLinecap="round" />
        {/* sack of gifts */}
        <path d="M88 62 C78 36 104 26 122 40 C132 50 128 58 124 62Z" fill="#8B5A2B" />
        <rect x="96" y="44" width="12" height="12" fill="#5FE3A1" /><path d="M102 44 V56 M96 50 H108" stroke="#fff" strokeWidth="1.6" />
        {/* Santa */}
        <path d="M30 62 C30 40 40 30 52 30 C64 30 72 40 72 62Z" fill="#D8322F" />
        <rect x="30" y="52" width="42" height="5" fill="#222" opacity=".7" />
        <circle cx="52" cy="24" r="10" fill="#F6C9A5" />
        <path d="M43 26 C45 38 59 38 61 26 C58 32 46 32 43 26Z" fill="#fff" />
        <path d="M41 20 C42 8 52 2 62 6 C58 9 58 14 60 18Z" fill="#D8322F" />
        <rect x="40" y="17" width="22" height="5" rx="2.5" fill="#fff" />
        <circle cx="62" cy="6" r="3.6" fill="#fff" />
        <path d="M66 40 L84 36" stroke="#D8322F" strokeWidth="6" strokeLinecap="round" />
        <circle cx="86" cy="36" r="3.4" fill="#fff" />
      </g>
    </svg>
  );
}

// Snow, floating Santa hats, twinkling lights and Santa's sleigh. It sits on top of the page but never blocks a tap or click.
export default function Festive() {
  const flakes = Array.from({ length: 38 }, (_, i) => ({
    left: rnd(i, 0, 100), size: rnd(i, 10, 24, 2), dur: rnd(i, 9, 20, 3), delay: -rnd(i, 0, 20, 4), drift: rnd(i, -60, 60, 5), glyph: i % 3 === 0 ? '❅' : '❄', op: rnd(i, 0.55, 0.95, 6), dot: i % 4 === 1,
  }));
  const hats = Array.from({ length: 7 }, (_, i) => ({ left: 4 + i * 14 + rnd(i, -4, 4, 7), size: rnd(i, 30, 50, 8), dur: rnd(i, 24, 40, 9), delay: -rnd(i, 0, 36, 10), rot: rnd(i, -25, 25, 11) }));
  const bulbs = Array.from({ length: 36 }, (_, i) => ['#E5303A', '#F5C84B', '#2FB36B', '#4DA3FF'][i % 4]);
  return (
    <div className="xm" aria-hidden="true">
      <div className="xm-lights"><svg width="100%" height="22" preserveAspectRatio="none" viewBox="0 0 100 22"><path d="M0 4 Q 12.5 16 25 4 T 50 4 T 75 4 T 100 4" fill="none" stroke="#3B4B43" strokeWidth=".5" vectorEffect="non-scaling-stroke" /></svg>
        {bulbs.map((c, i) => <i key={i} style={{ left: (i + 0.5) * (100 / bulbs.length) + '%', top: (i % 2 ? 11 : 6) + 'px', background: c, color: c, animationDelay: (i % 6) * -0.45 + 's' }} />)}</div>
      {flakes.map((f, i) => (
        <span key={i} className={'xm-flake' + (i > 20 ? ' xm-more' : '')} style={{ left: f.left + '%', fontSize: f.size, animationDuration: f.dur + 's', animationDelay: f.delay + 's', opacity: f.op, '--dx': f.drift + 'px' }}>{f.dot ? '•' : f.glyph}</span>))}
      {hats.map((h, i) => (
        <span key={i} className={'xm-hat' + (i > 3 ? ' xm-more' : '')} style={{ left: h.left + '%', animationDuration: h.dur + 's', animationDelay: h.delay + 's', '--rot': h.rot + 'deg' }}><Hat size={h.size} /></span>))}
      <div className="xm-sleigh"><Sleigh /></div>
    </div>
  );
}
