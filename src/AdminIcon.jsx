const P = {
  orders: 'M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5zM9 8h6M9 12h6M9 16h3',
  menu: 'M4 3v5a3 3 0 006 0V3M7 3v18M18 21V3c-2.5 1-4 4-4 9h4',
  riders: 'M2.5 17a3 3 0 106 0 3 3 0 10-6 0M15.5 17a3 3 0 106 0 3 3 0 10-6 0M8.5 17h5l4-9h-4M5 11h6l2 6M16 8l2.5 9',
  stats: 'M5 20v-8M12 20V4M19 20v-12M3 20h18',
  ratings: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.4l-5.6 2.9 1.1-6.2L3 9.7l6.2-.9z',
  bell: 'M6 9a6 6 0 1112 0c0 6 2 7 2 8H4c0-1 2-2 2-8M10 21h4',
  logout: 'M10 4H5v16h5M14 8l4 4-4 4M9 12h9',
  print: 'M7 9V3h10v6M7 18H4V9h16v9h-3M7 14h10v7H7z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  pin: 'M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11zM9.5 10a2.5 2.5 0 105 0 2.5 2.5 0 10-5 0',
}
export default function Icon({ n }) { return <svg className="adm-svg" viewBox="0 0 24 24" aria-hidden="true"><path d={P[n]} /></svg> }
