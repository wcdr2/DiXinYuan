const icons = {
  search: <> <circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/> </>,
  arrowUp: <> <path d="M5 18 18 5M8 5h10v10"/> </>,
  arrow: <> <path d="M3 12h17m-7-7 7 7-7 7"/> </>,
  down: <> <path d="M12 3v17m-7-7 7 7 7-7"/> </>,
  layers: <> <path d="m2 7 10-5 10 5-10 5zM3 12l9 5 9-5M3 17l9 5 9-5"/> </>,
  file: <> <rect x="5" y="3" width="15" height="18" rx="2"/><path d="M8 8h9M8 12h9M8 16h6M2 7h3M2 12h3M2 17h3"/> </>,
  government: <> <path d="M2 8 12 3l10 5zM3 20h18M5 17h14M7 9v8m5-8v8m5-8v8"/> </>,
  association: <> <circle cx="10" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2"/> </>,
  research: <> <path d="M9 3h6m-5 0v6l-6 10q-1 2 2 2h12q3 0 2-2L14 9V3M8 15h8"/><path d="M11 18h.2"/> </>,
  university: <> <path d="m1 8 11-5 11 5-11 5zm4 3v6q7 6 14 0v-6m3-3v11"/> </>,
  enterprise: <> <path d="M3 21h18M5 21V3h10v18m0-13h5v13M8 7h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1"/> </>,
  international: <> <circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/> </>,
  link: <> <path d="m10 13 4-4m-6 2-2 2a4 4 0 0 0 6 6l3-3m1-3 2-2a4 4 0 0 0-6-6L9 8"/> </>,
  database: <> <ellipse cx="12" cy="5.5" rx="8" ry="3.5"/><path d="M4 6v12c0 5 16 5 16 0V6M4 12c0 5 16 5 16 0"/> </>,
  info: <> <circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.2"/> </>,
  doc: <> <path d="M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h7"/> </>,
} as const;

export type IconName = keyof typeof icons;
export function Icon({name}: {name: IconName}) {
  return <svg className="reg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}
