/**
 * Ikony urządzeń (własne SVG – bez zewnętrznych bibliotek i licencji).
 * Rysowane w siatce 24×24, kolor dziedziczony z tekstu (currentColor).
 */
import type { DeviceType } from '../model/types'

const common = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function DeviceIcon({ type, size = 24 }: { type: DeviceType; size?: number }) {
  const p = { ...common, width: size, height: size }
  switch (type) {
    case 'router':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 6.5v4M12 13.5v4M6.5 12h4M13.5 12h4" />
          <path d="M10.5 8l1.5-1.5L13.5 8M10.5 16l1.5 1.5 1.5-1.5M8 10.5L6.5 12 8 13.5M16 10.5l1.5 1.5-1.5 1.5" />
        </svg>
      )
    case 'firewall':
      return (
        <svg {...p}>
          <rect x="3" y="4" width="18" height="16" rx="1.5" />
          <path d="M3 9.3h18M3 14.7h18M9 4v5.3M15 9.3v5.4M9 14.7V20" />
        </svg>
      )
    case 'switch-l3':
      return (
        <svg {...p}>
          <rect x="2.5" y="6" width="19" height="12" rx="2" />
          <path d="M6 10h8l-2-2M18 14h-8l2 2" />
          <circle cx="18" cy="10" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'switch-l2':
      return (
        <svg {...p}>
          <rect x="2.5" y="6" width="19" height="12" rx="2" />
          <path d="M6 10h11l-2-2M18 14H7l2 2" />
        </svg>
      )
    case 'access-point':
      return (
        <svg {...p}>
          <path d="M5.5 9a9 9 0 0 1 13 0M8 11.5a5.3 5.3 0 0 1 8 0" />
          <circle cx="12" cy="14" r="1.3" fill="currentColor" stroke="none" />
          <rect x="6" y="17" width="12" height="3.5" rx="1" />
        </svg>
      )
    case 'server':
      return (
        <svg {...p}>
          <rect x="4" y="3" width="16" height="7.5" rx="1.5" />
          <rect x="4" y="13.5" width="16" height="7.5" rx="1.5" />
          <path d="M7.5 6.8h1M7.5 17.3h1M12 6.8h4.5M12 17.3h4.5" />
        </svg>
      )
    case 'pc':
      return (
        <svg {...p}>
          <rect x="3" y="4" width="18" height="12" rx="1.5" />
          <path d="M9 20h6M12 16v4" />
        </svg>
      )
    case 'printer':
      return (
        <svg {...p}>
          <path d="M7 8V3.5h10V8" />
          <rect x="3" y="8" width="18" height="8.5" rx="1.5" />
          <rect x="7" y="14" width="10" height="6.5" rx="0.5" />
        </svg>
      )
  }
}
