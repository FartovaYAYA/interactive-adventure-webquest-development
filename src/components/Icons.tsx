import type { ReactNode } from 'react';

/** Єдиний набір лінійних іконок: 24×24, однакова товщина штриха. */
const P: Record<string, ReactNode> = {
  // ── інтерфейс
  map: (
    <>
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
      <path d="M9 4v14M15 6v14" />
    </>
  ),
  bag: (
    <>
      <path d="M6 8h12l1 12H5L6 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path d="m17 9 4 6M21 9l-4 6" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  flame: (
    <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2.3 1.6 1 2.4 1.8 2.6C10.5 8.5 11 5.5 12 3Z" />
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
      <path d="M19 16v4M17 18h4" />
    </>
  ),
  hint: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.3 1 2.1h5c0-.8.4-1.6 1-2.1A6 6 0 0 0 12 3Z" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11M7.5 11 12 15.5 16.5 11" />
      <path d="M5 19h14" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.3-4.3L4 8" />
      <path d="M4 4v4h4M4 13a8 8 0 0 0 14.3 4.3L20 16" />
      <path d="M20 20v-4h-4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8v.5" />
    </>
  ),
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  arrowUp: <path d="M6 14l6-6 6 6" />,
  arrowDown: <path d="M6 10l6 6 6-6" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  home: (
    <>
      <path d="M4 11 12 4l8 7" />
      <path d="M6 10v10h12V10" />
    </>
  ),
  // ── локації на карті
  train: (
    <>
      <rect x="5" y="4" width="14" height="13" rx="3" />
      <path d="M5 11h14M9 17l-2 3M15 17l2 3M9 14h.01M15 14h.01" />
    </>
  ),
  tree: (
    <>
      <path d="M12 3 6 11h3l-4 6h14l-4-6h3L12 3Z" />
      <path d="M12 17v4" />
    </>
  ),
  book: (
    <>
      <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z" />
      <path d="M5 17a3 3 0 0 1 3-3h11M9 8h6" />
    </>
  ),
  lantern: (
    <>
      <path d="M9 3h6M12 3v2" />
      <path d="M8 5h8l1 3v7l-1 3H8l-1-3V8l1-3Z" />
      <path d="M12 9v4M12 18v3" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
    </>
  ),
  telescope: (
    <>
      <path d="m4 10 13-5 2.5 5.5-13 5L4 10Z" />
      <path d="m10 14.5 2 6M14 13l4 7.5M12 20.5h7" />
    </>
  ),
  gate: (
    <>
      <path d="M5 21V10a7 7 0 0 1 14 0v11" />
      <path d="M3 21h18M12 21v-7M9 21v-4M15 21v-4" />
    </>
  ),
  // ── завдання
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  talk: <path d="M5 6a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6l-5 4v-4H8a3 3 0 0 1-3-3V6Z" />,
  board: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M7 9h6M7 12h10M7 15h4" />
    </>
  ),
  chest: (
    <>
      <path d="M4 10a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v9H4v-9Z" />
      <path d="M4 13h16M11 12v3h2v-3" />
    </>
  ),
  maze: (
    <>
      <path d="M4 4h16v16H4V4Z" />
      <path d="M8 4v8h4M12 20v-4h8M16 8v4" />
    </>
  ),
  photo: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 15 5-4 4 4 3-2 6 4" />
      <circle cx="16" cy="9" r="1.2" />
    </>
  ),
  cipher: (
    <>
      <path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H9a2 2 0 0 1-2-2V4Z" />
      <path d="M7 4a2 2 0 0 0-2 2v2h2M11 9h5M11 13h5" />
    </>
  ),
  pipes: (
    <>
      <path d="M4 5h6a3 3 0 0 1 3 3v8a3 3 0 0 0 3 3h4" />
      <path d="M4 9h4M17 5h3M4 19h6" />
    </>
  ),
  mirror: (
    <>
      <circle cx="12" cy="10" r="6" />
      <path d="M12 16v5M9 21h6" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="12" r="4" />
      <path d="M12 12h9M18 12v3M15 12v2.5" />
    </>
  ),
  // ── предмети
  ticket: (
    <>
      <path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" />
      <path d="M14 6v2M14 11v2M14 16v2" />
    </>
  ),
  bell: (
    <>
      <path d="M6 16c0-6 1.5-9 6-9s6 3 6 9l1.5 2h-15L6 16Z" />
      <path d="M10 20a2 2 0 0 0 4 0M12 7V5" />
    </>
  ),
  crowbar: (
    <>
      <path d="M6 20 17 6c1-1.4 3-.6 2.6 1L18 10l-2-1" />
      <path d="M6 20l-2-2.5 2.5-1" />
    </>
  ),
  lens: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M7.5 14.5a6.5 6.5 0 0 0 9 0M9 9.5c1.2-1.6 4.8-1.6 6 0" />
    </>
  ),
  gearkey: (
    <>
      <circle cx="9" cy="12" r="4.5" />
      <path d="M9 5.5v2M9 16.5v2M2.5 12h2M13.5 12h2M4.4 7.4l1.4 1.4M12.2 15.2l1 1M4.4 16.6l1.4-1.4" />
      <path d="M15.5 12H21M19 12v3" />
    </>
  ),
  page: (
    <>
      <path d="M7 3h7l5 5v13H7V3Z" />
      <path d="M14 3v5h5M10 13h5M10 17h5" />
    </>
  ),
  hammer: (
    <>
      <path d="m13 5 6 6-2.5 2.5-6-6L13 5Z" />
      <path d="M11.5 9.5 4 17l3 3 7.5-7.5" />
    </>
  ),
  wrench: (
    <path d="M15 4a4.5 4.5 0 0 0-4.3 6L4 16.7 7.3 20l6.7-6.7A4.5 4.5 0 0 0 20 9l-3 1-2-2 1-3-1-1Z" />
  ),
  oil: (
    <>
      <path d="M9 9h6l1 11H8L9 9Z" />
      <path d="M10 9V6h4v3M12 3v3M13.5 6 17 3.5" />
    </>
  ),
  seed: (
    <>
      <path d="M12 21c-4 0-7-3-7-7 0-4 3-8 7-10 4 2 7 6 7 10 0 4-3 7-7 7Z" />
      <path d="M12 21V11M12 14l3-2M12 17l-3-2" />
    </>
  ),
  sand: (
    <>
      <path d="M7 3h10M7 21h10M8 3c0 5 4 6 4 9s-4 4-4 9M16 3c0 5-4 6-4 9s4 4 4 9" />
      <path d="M10.5 18.5h3" />
    </>
  ),
  // ── небесні символи
  star: <path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7L12 3Z" />,
  moon: <path d="M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5Z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" />
    </>
  ),
  comet: (
    <>
      <circle cx="7" cy="16" r="3.5" />
      <path d="M10 13 20 3M9 9l7-5M13 16l7-4" />
    </>
  ),
  planet: (
    <>
      <circle cx="12" cy="11" r="5" />
      <path d="M4.2 14.8c-1.8 2.2-1.6 4 .6 4.4 2.7.5 8.7-2.6 13.4-6.6" />
    </>
  ),
  dipper: (
    <>
      <path d="M4 9l6-1 4 3-1 6-5 1-4-9Z" />
      <circle cx="4" cy="9" r="1.1" />
      <circle cx="10" cy="8" r="1.1" />
      <circle cx="14" cy="11" r="1.1" />
      <circle cx="13" cy="17" r="1.1" />
      <circle cx="8" cy="18" r="1.1" />
    </>
  ),
};

export function Icon({
  name,
  size = 20,
  className,
  strokeWidth = 1.7,
}: {
  name: string;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      {P[name] ?? P.sparkle}
    </svg>
  );
}
