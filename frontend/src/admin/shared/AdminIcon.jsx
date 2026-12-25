const paths = {
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 11v5m0-8h.01',
  home: 'm3 10 9-7 9 7M5 9v12h14V9m-9 12v-7h4v7',
  sparkles: 'M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2zM19 15v6m-3-3h6',
  pin: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0zM14.5 10a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0z',
  image: 'M4 4h16v16H4zM4 16l5-5 4 4 2-2 5 5M15 8h.01',
  overview: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  users: 'M17 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM21 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  applications: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M9 15l2 2 4-4',
  categories: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  services: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  requests: 'M12 3l7 4v5c0 4.5-3 8-7 9-4-1-7-4.5-7-9V7zM9 12l2 2 4-4',
  bookings: 'M8 3v4M16 3v4M4 9h16M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  cancellations: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 9l-6 6M9 9l6 6',
  refunds: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  payments: 'M3 6h18v12H3zM3 10h18M7 15h4',
  wallet: 'M20 7H5a2 2 0 0 1 0-4h13v4M4 5v13a2 2 0 0 0 2 2h14V7M16 13.5h.01',
  reviews: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7z',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 1 0-7.8 7.8l1 1 7.8 7.2 7.8-7.2 1-1a5.5 5.5 0 0 0 0-7.8Z',
  bell: 'M18 8a6 6 0 0 0-12 0c0 6-3 7-3 9h18c0-2-3-3-3-9M10 21h4',
  volume: 'M3 9v6h4l5 4V5L7 9zM16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12',
  volumeMuted: 'M3 9v6h4l5 4V5L7 9zM16 10l5 5m0-5-5 5',
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 18 18 0 0 1-7.9-2.8 18 18 0 0 1-5.5-5.5 18 18 0 0 1-2.8-7.9A2 2 0 0 1 5.6 3h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 2.1l-1.2 1.2a14 14 0 0 0 5.5 5.5l1.2-1.2a2 2 0 0 1 2.1-.6l2.2.5a2 2 0 0 1 1.7 1.9Z',
  messages: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  tool: 'M14 6a5 5 0 0 0-6.8 6.4l-4 4a2.8 2.8 0 0 0 4 4l4-4A5 5 0 0 0 18 10l-3 3-3-3 3-3Z',
  next: 'm10 6 6 6-6 6',
  back: 'm14 6-6 6 6 6',
  last: 'm6 6 6 6-6 6m11-12v12',
  language: 'M3 5h12M9 3v2m3 0c0 6-4 10-9 12m2-8c2 4 5 6 8 7m0 5 4-10 4 10m-7-3h6',
  check: 'm5 12 4 4L19 6',
  close: 'm6 6 12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  edit: 'm15 5 4 4m-5-3 2-2a2.8 2.8 0 0 1 4 4l-2 2-9 9-5 1 1-5z',
  archive: 'M3 4h18v4H3zM5 8v12h14V8M9 12h6',
  filter: 'M3 5h18l-7 8v5l-4 2v-7z',
  search: 'M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.5 4.5',
  clear: 'm4 14 9-9 7 7-8 8H9zM8 10l8 8M12 20h8',
  save: 'M4 4h12l4 4v12H4zM8 4v6h8V4M8 20v-6h8v6',
  download: 'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
  retry: 'M3 12a9 9 0 1 1 2.7 6.4M3 4v8h8',
  logout: 'M10 4H4v16h6m4-12 4 4-4 4m4-4H9',
  more: 'm6 9 6 6 6-6',
  view: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  hidden: 'm3 3 18 18M9.8 9.8a3 3 0 0 0 4.4 4.4M10 6.2c6.5-1.3 10.2 3.1 12 5.8-1.1 1.7-2.5 3-4 4M6 8a15 15 0 0 0-4 4s3.5 6 10 6c1.1 0 2.2-.2 3.2-.5',
  power: 'M12 2v9M18.4 6.6a9 9 0 1 1-12.8 0',
  delete: 'M3 6h18M9 6V3h6v3M5 6l1 14h12l1-14M10 10v6m4-6v6',
  moon: 'M20.9 13.4A9 9 0 0 1 10.6 3.1 9 9 0 1 0 20.9 13.4Z',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
}

export default function AdminIcon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  )
}
