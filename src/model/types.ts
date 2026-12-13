/**
 * Model danych NetPlannera.
 *
 * Ten plik opisuje, z czego składa się projekt sieci. Nie zależy od Reacta
 * ani od interfejsu – to „czysta” logika, którą łatwo testować i rozwijać.
 *
 * Projekt (Project) = urządzenia (Device) + połączenia między ich portami (Link).
 * W kolejnych etapach dojdą VLAN-y i podsieci.
 */

/** Rodzaje urządzeń dostępne w edytorze. */
export type DeviceType =
  'router' | 'firewall' | 'switch-l3' | 'switch-l2' | 'access-point' | 'server' | 'pc' | 'printer'

/**
 * Warstwa w modelu hierarchicznym sieci (Cisco three-layer model):
 * - edge: styk z Internetem (router brzegowy, firewall),
 * - core: rdzeń – szybkie przełączanie między dystrybucjami,
 * - distribution: dystrybucja – routing między VLAN-ami, polityki,
 * - access: dostęp – przełączniki, do których podłączeni są użytkownicy,
 * - endpoint: urządzenia końcowe (komputery, serwery, drukarki).
 */
export type Layer = 'edge' | 'core' | 'distribution' | 'access' | 'endpoint'

/** Medium transmisyjne połączenia. */
export type Medium = 'copper' | 'fiber' | 'wireless'

/** Pozycja urządzenia na schemacie (w pikselach płótna). */
export interface Position {
  x: number
  y: number
}

/** Pojedyncze urządzenie sieciowe. */
export interface Device {
  /** Unikalny identyfikator (nie zmienia się przy zmianie nazwy). */
  id: string
  type: DeviceType
  /** Nazwa hosta, np. „SW-ACC-1P”. */
  name: string
  /** Model sprzętu, np. „Cisco C9300-48P” – opcjonalnie. */
  model: string
  layer: Layer
  /** Liczba portów fizycznych – ogranicza liczbę połączeń. */
  portCount: number
  /** Lokalizacja, np. „Piętro 1, pok. 105”. */
  location: string
  notes: string
  position: Position
}

/**
 * Połączenie dwóch urządzeń.
 * Każdy koniec to konkretny port konkretnego urządzenia (numerowany od 1).
 */
export interface Link {
  id: string
  sourceId: string
  sourcePort: number
  targetId: string
  targetPort: number
  medium: Medium
  /** Przepustowość w Mb/s (np. 1000 = 1 Gb/s). */
  speedMbps: number
}

/** Metadane projektu. */
export interface ProjectMeta {
  name: string
  author: string
  description: string
  createdAt: string
  updatedAt: string
}

/** Cały projekt – to właśnie zapisujemy do pliku JSON. */
export interface Project {
  /** Wersja formatu pliku – pozwala w przyszłości migrować stare projekty. */
  formatVersion: number
  meta: ProjectMeta
  devices: Device[]
  links: Link[]
}

/** Aktualna wersja formatu pliku projektu. */
export const FORMAT_VERSION = 1
