/**
 * Katalog typów urządzeń: domyślne wartości i opisy używane w palecie
 * oraz przy tworzeniu nowego urządzenia.
 */
import type { DeviceType, Layer, Medium } from './types'

export interface DeviceTypeInfo {
  type: DeviceType
  /** Nazwa wyświetlana w interfejsie. */
  label: string
  /** Prefiks automatycznej nazwy hosta, np. „SW” → SW-1, SW-2… */
  namePrefix: string
  defaultLayer: Layer
  defaultPorts: number
  /** Krótki opis do podpowiedzi w palecie. */
  description: string
}

export const DEVICE_CATALOG: Record<DeviceType, DeviceTypeInfo> = {
  router: {
    type: 'router',
    label: 'Router',
    namePrefix: 'R',
    defaultLayer: 'edge',
    defaultPorts: 4,
    description: 'Łączy sieci i wyznacza trasy (warstwa 3 OSI).',
  },
  firewall: {
    type: 'firewall',
    label: 'Firewall',
    namePrefix: 'FW',
    defaultLayer: 'edge',
    defaultPorts: 8,
    description: 'Filtruje ruch między strefami bezpieczeństwa.',
  },
  'switch-l3': {
    type: 'switch-l3',
    label: 'Przełącznik L3',
    namePrefix: 'SW-L3',
    defaultLayer: 'distribution',
    defaultPorts: 24,
    description: 'Przełącznik z routingiem między VLAN-ami (rdzeń/dystrybucja).',
  },
  'switch-l2': {
    type: 'switch-l2',
    label: 'Przełącznik L2',
    namePrefix: 'SW',
    defaultLayer: 'access',
    defaultPorts: 48,
    description: 'Przełącznik dostępowy – podłączenie użytkowników.',
  },
  'access-point': {
    type: 'access-point',
    label: 'Punkt dostępowy',
    namePrefix: 'AP',
    defaultLayer: 'access',
    defaultPorts: 1,
    description: 'Punkt dostępowy Wi-Fi.',
  },
  server: {
    type: 'server',
    label: 'Serwer',
    namePrefix: 'SRV',
    defaultLayer: 'endpoint',
    defaultPorts: 2,
    description: 'Serwer usług (np. DNS, DHCP, pliki).',
  },
  pc: {
    type: 'pc',
    label: 'Komputer',
    namePrefix: 'PC',
    defaultLayer: 'endpoint',
    defaultPorts: 1,
    description: 'Stacja robocza użytkownika.',
  },
  printer: {
    type: 'printer',
    label: 'Drukarka',
    namePrefix: 'PRN',
    defaultLayer: 'endpoint',
    defaultPorts: 1,
    description: 'Drukarka sieciowa.',
  },
}

export const DEVICE_TYPES = Object.keys(DEVICE_CATALOG) as DeviceType[]

export const LAYER_LABELS: Record<Layer, string> = {
  edge: 'Brzeg (Internet)',
  core: 'Rdzeń',
  distribution: 'Dystrybucja',
  access: 'Dostęp',
  endpoint: 'Urządzenie końcowe',
}

export const LAYERS = Object.keys(LAYER_LABELS) as Layer[]

export const MEDIUM_LABELS: Record<Medium, string> = {
  copper: 'Miedź (skrętka)',
  fiber: 'Światłowód',
  wireless: 'Bezprzewodowe',
}

/** Typowe przepustowości do wyboru w panelu połączenia (Mb/s). */
export const SPEED_OPTIONS = [100, 1000, 2500, 10000, 25000, 40000, 100000]

/** Zamienia Mb/s na czytelny zapis: 1000 → „1 Gb/s”. */
export function formatSpeed(mbps: number): string {
  return mbps >= 1000 ? `${mbps / 1000} Gb/s` : `${mbps} Mb/s`
}
