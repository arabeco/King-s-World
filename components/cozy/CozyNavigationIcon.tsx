import type { ReactNode } from "react";

export type NavigationIcon = "realm" | "infrastructure" | "military" | "government" |
  "council" | "achievements" | "advice" | "map" | "reports";

const glyphs: Record<NavigationIcon, ReactNode> = {
  realm: <>
    <path d="M4 13V6h2v2h2V6h2v6l2-2 2 2V6h2v2h2V6h2v7l-1 1v6h-5v-3a2 2 0 0 0-4 0v3H5v-6z" fill="currentColor" stroke="none" />
    <path d="M10 6l2-3 2 3" />
  </>,
  infrastructure: <>
    <path d="m8 10 2.7 2.7-5.1 7a1.9 1.9 0 1 1-2.7-2.7z" fill="currentColor" stroke="none" />
    <path d="m7 7 3-3c2.1-1 4.9-.7 6.4.3l-3 1.6 1.2 2.5 2.1-.5 2.8 2.8-4 4-2.8-2.8.5-1.7-2.7-2.6L8.6 9z" fill="currentColor" stroke="none" />
    <path d="M12 18h9v3h-9zm4-4h5v2h-5z" fill="currentColor" stroke="none" />
  </>,
  military: <>
    <path d="M3.5 3.5 8 4.7 18.3 15l-2.6 2.6L5.1 7.8zM20.5 3.5 16 4.7l-4.2 4.2 2.6 2.6 4.5-3.7z" fill="currentColor" stroke="none" />
    <path d="m6 15 2.6-2.5 2.6 2.4-2.7 2.6z" fill="currentColor" stroke="none" />
    <path d="m13.8 17.8 4-4m-1 3 3.5 3.5m-1 0 1-1M6.2 13.8l4 4m-3-1-3.5 3.5m0-1 1 1" />
  </>,
  government: <>
    <path d="m3.4 6.5 5 3.5L12 4l3.6 6 5-3.5-1.8 11H5.2z" fill="currentColor" stroke="none" />
    <path d="M6 20h12" />
    <path d="m12 11 1.4 2-1.4 2-1.4-2z" className="kw-icon-cut" />
  </>,
  council: <>
    <circle cx="12" cy="6.5" r="2.7" fill="currentColor" stroke="none" />
    <circle cx="5" cy="9" r="2" fill="currentColor" stroke="none" />
    <circle cx="19" cy="9" r="2" fill="currentColor" stroke="none" />
    <path d="M8 16v-2a4 4 0 0 1 8 0v2M3 15v-1a2 2 0 0 1 3-1.7m15 2.7v-1a2 2 0 0 0-3-1.7" />
    <path d="M2.5 17.5h19l-2.5 3H5z" fill="currentColor" stroke="none" />
  </>,
  achievements: <>
    <path d="m8 12-3 8 4-1 2 2 1-4 1 4 2-2 4 1-3-8" fill="currentColor" stroke="none" />
    <circle cx="12" cy="9" r="6" fill="currentColor" stroke="none"/>
    <path d="m12 5.8.9 1.9 2.1.3-1.5 1.5.3 2.1-1.8-1-1.8 1 .3-2.1L9 8l2.1-.3z" className="kw-icon-cut"/>
  </>,
  advice: <>
    <path d="M12 3a5.6 5.6 0 0 0-3.7 9.8c.7.6 1 1.4 1 2.2h5.4c0-.8.3-1.6 1-2.2A5.6 5.6 0 0 0 12 3Z" fill="currentColor" stroke="none" />
    <path d="M10 17.5h4m-3.3 2.5h2.6M4 5 2.5 4M20 5l1.5-1M4 11H2m18 0h2"/>
    <path d="M10.3 10.2 12 8l1.7 2.2L12 13z" className="kw-icon-cut" />
  </>,
  map: <>
    <path d="m3 5 5.5-2 7 2 5.5-2v16l-5.5 2-7-2L3 21zM8.5 5.5v11m7-8.5v10" />
    <path d="m5 14 1-1m5 1 1-1m5-2 1-1"/>
  </>,
  reports: <>
    <path d="M5 3h13a2 2 0 0 1 2 2v11h-3v2a3 3 0 0 1-3 3H6a2 2 0 0 1-2-2V5" fill="currentColor" stroke="none"/>
    <path d="M8 7h8v1H8zm0 3h8v1H8zm0 3h5v1H8z" className="kw-icon-cut"/>
    <circle cx="16" cy="16" r="3" className="kw-icon-cut"/>
  </>,
};

export default function CozyNavigationIcon({ name, className }: { name: NavigationIcon; className?: string }) {
  return <svg className={className} data-kw-glyph={name} viewBox="0 0 24 24"
    aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {glyphs[name]}
  </svg>;
}
