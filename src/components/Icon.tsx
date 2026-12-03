// HABLA B2 아이콘 모음 — 모두 같은 선 두께(1.6)의 라인 아이콘
const PATHS = {
  home: 'M3.5 10.5 12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-5v-6h-6v6H4a.5.5 0 0 1-.5-.5z',
  chat: 'M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5 4z',
  blocks: 'M3.5 7.5h7v4h-7zM13.5 7.5h7v4h-7zM7.5 14.5h9v4h-9z',
  book: 'M4.5 5A1.5 1.5 0 0 1 6 3.5h13.5v14H6a1.5 1.5 0 0 0-1.5 1.5zM4.5 19A1.5 1.5 0 0 0 6 20.5h13.5',
  pen: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  notebook: 'M6 3.5h12a.5.5 0 0 1 .5.5v16a.5.5 0 0 1-.5.5H6a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5zM9 8h6M9 12h6M9 16h3.5',
  flame: 'M12 3.5c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 .9-3.4 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z',
  star: 'M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z',
  award: 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.8 12.8 7.5 20.5l4.5-2.5 4.5 2.5-1.3-7.7',
  target: 'M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M12 12m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M12 12m-.6 0a.6.6 0 1 0 1.2 0a.6.6 0 1 0-1.2 0',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  clock: 'M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M12 7.5V12l3 2',
  save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  trash: 'M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13',
  repeat: 'M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5',
  sparkle: 'M12 3.5l1.7 5.1 5.3 1.6-5.3 1.6L12 17l-1.7-5.2L5 10.2l5.3-1.6z',
  shuffle: 'M4 7h3c4 0 6 10 10 10h3M17.5 14l2.5 3-2.5 3M4 17h3c1.5 0 2.7-1.2 3.6-2.8M14 7h6M17.5 4 20 7l-2.5 3',
  info: 'M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M12 11v5.5M12 7.8v.4',
  file: 'M6 3.5h8l4.5 4.5v12.5H6zM14 3.5V8h4.5',
  bulb: 'M9.5 18h5M10.5 21h3M12 3.5a6 6 0 0 0-3.8 10.6c.7.6 1.3 1.5 1.3 2.4h5c0-.9.6-1.8 1.3-2.4A6 6 0 0 0 12 3.5z',
  list: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.5M4.5 12h.5M4.5 17.5h.5',
  edit: 'M12 20h8M16.5 3.8a2 2 0 0 1 2.8 2.8L8 18l-4 1 1-4z',
  chart: 'M4 20V11M10 20V5M16 20v-6M21 20H3',
  mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21',
  quote: 'M5 7.5h5v5c0 3-1.6 4.6-4 5.5M14 7.5h5v5c0 3-1.6 4.6-4 5.5',
  alert: 'M12 4 2.8 19.5h18.4zM12 10v4.5M12 17v.3',
  cards: 'M4 7.5h12v12.5H4zM8 4h12v12.5M7 12.5h6M7 15.5h4',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18, className, title }: { name: IconName; size?: number; className?: string; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`icon ${className ?? ''}`}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      <path d={PATHS[name]} />
    </svg>
  );
}
