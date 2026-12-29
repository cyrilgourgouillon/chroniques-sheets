const PATHS = {
  palette: 'M12 22a10 10 0 1 1 10-10c0 2.6-1.7 4-4 4h-3a2 2 0 0 0-1.8 2.9c.8 1.6.4 3.1-1.2 3.1ZM7 11h.1M10 7h.1M15 7h.1M18 11h.1',
  history: 'M3 4v6h6M3.6 9a9 9 0 1 1 .2 6M12 7v5l3.5 2',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  settings: 'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h11m4 0h3M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m-1 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  close: 'M6 6l12 12M6 18L18 6',
  hand: 'M7 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7c0 8-9 9-12 4l-4-6q-1-4 4 0Z',
  star: 'M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3-5.6 3 1.2-6.2L3 9.5l6.3-.8Z',
  edit: 'M4 20l1-4.5L16.5 4 20 7.5 8.5 19ZM14 6.5l3.5 3.5',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;
}
