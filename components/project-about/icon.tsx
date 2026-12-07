const shapes = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
  menu: <><path d="M3 6h18M3 12h18M3 18h18" /></>,
  news: <><path d="M5 3h12l3 3v15H5zM8 8h8M8 12h9M8 16h6" /></>,
  cloud: <><path d="M6 18h12a4 4 0 0 0 .6-7.95A6.6 6.6 0 0 0 6 9.7 4.2 4.2 0 1 0 6 18z" /></>,
  layers: <><path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5" /></>,
  pin: <><path d="M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0z" /><circle cx="12" cy="10" r="2.7" /></>,
  graph: <><circle cx="12" cy="4" r="2.4" /><circle cx="4" cy="18" r="2.4" /><circle cx="20" cy="18" r="2.4" /><path d="m10.6 6.2-5.2 9.5m8-9.5 5.2 9.5" /></>,
  source: <><path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h5" /></>,
  people: <><circle cx="9" cy="8" r="3.5" /><path d="M2 21v-2a7 7 0 0 1 14 0v2M16 5a3.5 3.5 0 0 1 0 7m2 2a5.5 5.5 0 0 1 4 5v2" /></>,
  bank: <><path d="m2 8 10-5 10 5zM3 20h18M2 23h20M5 11v6m5-6v6m5-6v6m4-6v6" /></>,
  chart: <><path d="M2 21h20M4 17v-6h3v6m3 0V7h3v10m4 0V3h3v14" /></>,
};

export function AboutIcon({ name }: { name: keyof typeof shapes }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{shapes[name]}</svg>;
}
