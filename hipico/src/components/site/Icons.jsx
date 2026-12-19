import { HORSESHOE_D } from '../Icon.jsx'

// The website's pictograms: line drawings on a 24×24 grid, same stroke as the app's icons.
const P = {
  bank: <><path d="M3.5 9.5 12 4.5l8.5 5" /><path d="M5 10v7.5M9.5 10v7.5M14.5 10v7.5M19 10v7.5" /><path d="M3.5 20h17" /></>,
  upload: <><path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9" /><path d="M4 14.5v3.5A2.5 2.5 0 0 0 6.5 20.5h11a2.5 2.5 0 0 0 2.5-2.5v-3.5" /></>,
  file: <><path d="M7 3.5h7l4.5 4.5v10.5a2 2 0 0 1-2 2h-9.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z" /><path d="M14 3.5V8h4.5M8.5 13h7M8.5 16.5h5" /></>,
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20h14V9.5" /><path d="M10 20v-6h4v6" /></>,
  card: <><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18M7 15h4" /></>,
  helmet: <><path d="M4 16c0-5.6 3.6-9.6 8.3-9.6 4.4 0 7.6 3.4 7.7 7.6l2.2 1.6c.3.3.1.6-.3.6H4z" /><path d="M5 12.6h14.4" /><path d="M6.5 16.4c0 2.4 1.7 4.1 4.1 4.1" /><circle cx="12.3" cy="6.4" r=".75" fill="currentColor" stroke="none" /></>,
  horseshoe: <path d={HORSESHOE_D} fill="currentColor" stroke="none" fillRule="evenodd" />,
  saddle: <><path d="M3 5.5c.9 3.4 3.6 5 7.8 4.8 3.3-.2 5.4-1.4 6.9-3.5.6-.9 1.7-1.2 2.6-.7" /><path d="M8.3 10.2 7.6 16c-.1 1.1.7 2 1.8 2h3.3c1 0 1.8-.8 1.9-1.8l.4-6.6" /><path d="M11.2 18v1.3M9.4 21.2h3.6M9.8 21.2l1.4-1.9 1.4 1.9" /></>,
  rosette: <><circle cx="12" cy="9" r="5.8" /><circle cx="12" cy="9" r="2.6" /><path d="M9 13.9 7.6 21.2l2.6-1.3 1.8 1.6M15 13.9l1.4 7.3-2.6-1.3-1.8 1.6" /></>,
  jump: <><path d="M4.5 20.5V5M19.5 20.5V5M2.5 20.5h4M17.5 20.5h4" /><path d="M4.5 9.5h15M4.5 14h15" /><path d="M9.5 8.5v2M14.5 8.5v2M9.5 13v2M14.5 13v2" /></>,
  hay: <><rect x="3" y="7" width="18" height="11.5" rx="2.2" /><path d="M8 7v11.5M16 7v11.5" /><path d="M10.4 10.4l2.4 1.1M10.6 14.6l2.8.9M3 11.5h2.4M18.6 13.8H21" /></>,
  heartHand: <><path d="M12 10.8S8 8.4 8 5.7a2.2 2.2 0 0 1 4-1.3 2.2 2.2 0 0 1 4 1.3c0 2.7-4 5.1-4 5.1z" /><path d="M2.5 14.8H6l3.2-1.2h4.3a1.6 1.6 0 0 1 0 3.2h-2.8" /><path d="M13.4 16.8l5.2-2.4a1.6 1.6 0 0 1 1.9 2.5l-4.9 3.8H6.4L2.5 20.7" /></>,
  sprout: <><path d="M12 20.5v-9" /><path d="M12 11.5C12 8 9.6 5.8 5.5 5.8c0 3.6 2.4 5.7 6.5 5.7z" /><path d="M12 14c0-3 2-4.9 5.8-4.9 0 3.1-2 4.9-5.8 4.9z" /><path d="M7.5 20.5h9" /></>,
  cake: <><path d="M4 20.5h16V13a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z" /><path d="M4 15.5c2.7 1.6 5.3 1.6 8 0s5.3-1.6 8 0M12 11V7.5" /><path d="M12 3.5c.9 1 .9 2 0 2.6-.9-.6-.9-1.6 0-2.6z" /></>,
  pony: <><path d="M7.5 21v-4.6C5.4 14.8 4.3 12.2 5 9.4l1.6-5.1 1.9 2.2 1.6-3 1.6 3.3c2.6.4 4.5 1.9 5.6 4.1l2 3.6c.5 1-.2 2.1-1.3 2l-2.7-.3c-1.1-.1-2 .7-2.2 1.8L12.5 21" /><circle cx="12.3" cy="9.4" r=".75" fill="currentColor" stroke="none" /><path d="M7.2 9.6c.9 1.1 1.2 2.3 1 3.6M9.2 7.6c.7.9 1 1.8 1 2.8" /></>,
  balloons: <><ellipse cx="8.5" cy="7.6" rx="4" ry="4.6" /><ellipse cx="16" cy="6.4" rx="3.4" ry="3.9" /><path d="M8.5 12.2l-.8 1.1h1.6zM16 10.3l-.7 1h1.4z" /><path d="M8.5 13.3c.9 2.2-1.1 3.6 0 5.7.5 1 .4 1.9-.2 2.5M16 11.3c-.8 2-2.6 3.1-3.8 5.4" /></>,
  tent: <><path d="M12 4 2.8 20h18.4z" /><path d="M12 4v16M9 20l3-6 3 6" /><path d="M10.6 4 9.5 2.5M13.4 4l1.1-1.5" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.6 8.4-2.2 5-5 2.2 2.2-5z" /><circle cx="12" cy="12" r=".6" fill="currentColor" stroke="none" /></>,
  trophy: <><path d="M7.5 3.8h9v5.4a4.5 4.5 0 0 1-9 0z" /><path d="M7.5 5.8H4.8a3.2 3.2 0 0 0 3.4 4.4M16.5 5.8h2.7a3.2 3.2 0 0 1-3.4 4.4" /><path d="M12 13.7v3.1M9.5 16.8h5v3.7h-5zM7.5 20.5h9" /></>,
  pin: <><path d="M12 21s-7-6.1-7-11.4a7 7 0 0 1 14 0C19 14.9 12 21 12 21z" /><circle cx="12" cy="9.6" r="2.6" /></>,
  map: <><path d="M3.5 6.5 9 4l6 2.5 5.5-2.5v13.5L15 20l-6-2.5-5.5 2.5z" /><path d="M9 4v13.5M15 6.5V20" /></>,
  whatsapp: <><path d="M4 20.5 5.3 16.6A8.5 8.5 0 1 1 8.2 19.4z" /><path d="M9.2 8.6c.2-.5.6-.6 1-.6.2 0 .5.4.8 1.2.2.5-.4 1-.5 1.2.4 1.2 1.6 2.4 2.9 2.9.3-.2.7-.8 1.2-.6.8.3 1.2.6 1.2.8 0 .5-.2 1-.7 1.2-1.7.8-6.6-2.6-5.9-6.1z" fill="currentColor" stroke="none" /></>,
  instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".8" fill="currentColor" stroke="none" /></>,
  facebook: <path d="M14 21v-7.4h2.6l.4-3.1h-3V8.7c0-.9.3-1.6 1.6-1.6H17V4.4c-.3 0-1.2-.1-2.3-.1-2.4 0-3.9 1.4-3.9 4v2.3H8.2v3.1h2.6V21" />,
  call: <path d="M6.6 3.5h2.6l1.4 4.1-2 1.4a12 12 0 0 0 6.4 6.4l1.4-2 4.1 1.4v2.6c0 1.1-.9 2.1-2.1 2.1A15.8 15.8 0 0 1 4.5 5.6c0-1.2 1-2.1 2.1-2.1z" />,
  mail: <><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="m3.6 7.2 8.4 6 8.4-6" /></>,
  link: <><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  users: <><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20c.9-3.3 3.3-5 6.5-5s5.6 1.7 6.5 5" /><path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6M17.5 15.2c2 .6 3.3 2.2 4 4.8" /></>,
  shield: <><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6z" /><path d="m8.8 12 2.2 2.2 4.2-4.4" /></>,
  heart: <path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" />,
  phone: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  share: <><circle cx="18" cy="5.5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="18.5" r="2.5" /><path d="M8.2 10.8 15.8 6.7M8.2 13.2l7.6 4.1" /></>,
  hanger: <><path d="M12 7.2V6.4a1.9 1.9 0 1 1 1.9 1.9c-.9 0-1.9.6-1.9 1.6v.3" /><path d="M12 10.2 3.4 16.6c-.8.6-.4 1.9.6 1.9h16c1 0 1.4-1.3.6-1.9z" /></>,
  bag: <><path d="M5 8h14l-1 12.5H6z" /><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5" /></>,
  pants: <><path d="M7 3.5h10l1.6 17h-4.2L12 9.5l-2.4 11H5.4z" /><path d="M7 6.5h10M12 3.5v6" /></>,
  shirt: <><path d="M9 3.5 4 6l-1.5 4.5 3 1.2L6.5 10v10.5h11V10l1 1.7 3-1.2L20 6l-5-2.5c-.5 1.4-1.6 2.3-3 2.3s-2.5-.9-3-2.3z" /></>,
  minus: <path d="M6 12h12" />,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
  sliders: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  plus: <path d="M12 6v12M6 12h12" />,
}

export function SiteIcon({ name, size = 24, className = '', ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`sicon ${className}`} {...rest}>
      {P[name] || P.horseshoe}
    </svg>
  )
}
