const paths = {
  user: 'M20 21v-2a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v2 M16 6.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M5 5l14 14m0-14L5 19',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  external: 'M6 18 18 6M6 6h12v12',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4l13 8-13 8z',
  filter:
    'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  star: 'M12 2 15 8.6 22 9.5 16.8 14.5 18.1 21.5 12 18 5.9 21.5 7.2 14.5 2 9.5 9 8.6Z',
  ticket: 'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zm13 0v2m0 4v2m0 4v2',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  check: 'm5 12 5 5L20 6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
};

export default function Icon({ name, size = 20 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === 'star' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={name === 'pause' ? 3 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
