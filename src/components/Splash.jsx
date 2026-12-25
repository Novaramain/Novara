import React from 'react';
export default function Splash() {
  return (
    <div className="splash" aria-hidden="true">
      <div className="col">
        <div className="mk"><svg width="46" height="46" viewBox="0 0 18 18"><path className="n" pathLength="1" d="M3 14V4l12 10V4" fill="none" stroke="#5FE3A1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
        <div className="wm">{'Novara'.split('').map((c, i) => <span key={i} style={{ animationDelay: `${0.9 + i * 0.1}s` }}>{c}</span>)}</div>
      </div>
    </div>
  );
}
