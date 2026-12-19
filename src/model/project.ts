/**
 * Operacje na projekcie sieci.
 *
 * Wszystkie funkcje są „czyste”: nie zmieniają przekazanego projektu,
 * tylko zwracają nową kopię. Dzięki temu łatwo zrobić cofanie zmian
 * (undo/redo) – wystarczy pamiętać poprzednie wersje projektu.
 */
import { DEVICE_CATALOG } from './catalog'
import { FORMAT_VERSION, type Device, type DeviceType, type Link, type Position, type Project } from './types'

/** Generuje unikalny identyfikator. */
export function newId(): string {
  return crypto.randomUUID()
}

function now(): string {
  return new Date().toISOString()
}

/** Tworzy pusty projekt. */
export function createEmptyProject(name = 'Nowy projekt'): Project {
  const t = now()
  return {
    formatVersion: FORMAT_VERSION,
    meta: { name, author: '', description: '', createdAt: t, updatedAt: t },
    devices: [],
    links: [],
  }
}

function touch(project: Project): Project {
  return { ...project, meta: { ...project.meta, updatedAt: now() } }
}

/**
 * Proponuje kolejną wolną nazwę dla urządzenia danego typu,
 * np. gdy istnieją SW-1 i SW-2, zwraca SW-3.
 */
export function nextDeviceName(project: Project, type: DeviceType): string {
  const prefix = DEVICE_CATALOG[type].namePrefix
  const used = new Set(project.devices.map((d) => d.name))
  let n = 1
  while (used.has(`${prefix}-${n}`)) n++
  return `${prefix}-${n}`
}

/** Dodaje urządzenie z domyślnymi parametrami dla danego typu. */
export function addDevice(
  project: Project,
  type: DeviceType,
  position: Position,
): { project: Project; device: Device } {
  const info = DEVICE_CATALOG[type]
  const device: Device = {
    id: newId(),
    type,
    name: nextDeviceName(project, type),
    model: '',
    layer: info.defaultLayer,
    portCount: info.defaultPorts,
    location: '',
    notes: '',
    position,
  }
  return { project: touch({ ...project, devices: [...project.devices, device] }), device }
}

/** Zmienia wybrane pola urządzenia. */
export function updateDevice(project: Project, id: string, changes: Partial<Omit<Device, 'id'>>): Project {
  return touch({
    ...project,
    devices: project.devices.map((d) => (d.id === id ? { ...d, ...changes } : d)),
  })
}

/** Usuwa urządzenia wraz ze wszystkimi ich połączeniami. */
export function removeDevices(project: Project, ids: string[]): Project {
  const remove = new Set(ids)
  return touch({
    ...project,
    devices: project.devices.filter((d) => !remove.has(d.id)),
    links: project.links.filter((l) => !remove.has(l.sourceId) && !remove.has(l.targetId)),
  })
}

/** Zwraca numery portów urządzenia zajętych przez połączenia. */
export function usedPorts(project: Project, deviceId: string): Set<number> {
  const used = new Set<number>()
  for (const l of project.links) {
    if (l.sourceId === deviceId) used.add(l.sourcePort)
    if (l.targetId === deviceId) used.add(l.targetPort)
  }
  return used
}

/** Zwraca najniższy wolny port urządzenia albo null, gdy wszystkie są zajęte. */
export function firstFreePort(project: Project, device: Device): number | null {
  const used = usedPorts(project, device.id)
  for (let p = 1; p <= device.portCount; p++) if (!used.has(p)) return p
  return null
}

export type ConnectResult = { ok: true; project: Project; link: Link } | { ok: false; error: string }

/**
 * Łączy dwa urządzenia, przydzielając każdemu pierwszy wolny port.
 * Zwraca błąd, jeśli połączenie jest niemożliwe.
 */
export function connectDevices(
  project: Project,
  sourceId: string,
  targetId: string,
  /** Opcjonalnie: parametry nowego połączenia (np. skopiowane z łącza równoległego). */
  options: Partial<Pick<Link, 'medium' | 'speedMbps'>> = {},
): ConnectResult {
  if (sourceId === targetId) return { ok: false, error: 'Nie można połączyć urządzenia z samym sobą.' }
  const source = project.devices.find((d) => d.id === sourceId)
  const target = project.devices.find((d) => d.id === targetId)
  if (!source || !target) return { ok: false, error: 'Nie znaleziono urządzenia.' }

  const sPort = firstFreePort(project, source)
  if (sPort === null) return { ok: false, error: `${source.name}: brak wolnych portów (${source.portCount}).` }
  const tPort = firstFreePort(project, target)
  if (tPort === null) return { ok: false, error: `${target.name}: brak wolnych portów (${target.portCount}).` }

  // Bezprzewodowo łączymy tylko punkt dostępowy z urządzeniem końcowym.
  const wireless =
    (source.type === 'access-point' && target.layer === 'endpoint') ||
    (target.type === 'access-point' && source.layer === 'endpoint')

  const link: Link = {
    id: newId(),
    sourceId,
    sourcePort: sPort,
    targetId,
    targetPort: tPort,
    medium: options.medium ?? (wireless ? 'wireless' : 'copper'),
    speedMbps: options.speedMbps ?? 1000,
  }
  return { ok: true, project: touch({ ...project, links: [...project.links, link] }), link }
}

/** Zmienia parametry połączenia (medium, przepustowość). */
export function updateLink(
  project: Project,
  id: string,
  changes: Partial<Pick<Link, 'medium' | 'speedMbps'>>,
): Project {
  return touch({
    ...project,
    links: project.links.map((l) => (l.id === id ? { ...l, ...changes } : l)),
  })
}

/**
 * Zwraca połączenia między tą samą parą urządzeń (w dowolnym kierunku),
 * w kolejności z projektu. Wiele połączeń między dwoma urządzeniami to np.
 * łącza nadmiarowe albo agregacja łączy (LACP).
 */
export function parallelLinks(project: Project, link: Link): Link[] {
  return project.links.filter(
    (l) =>
      (l.sourceId === link.sourceId && l.targetId === link.targetId) ||
      (l.sourceId === link.targetId && l.targetId === link.sourceId),
  )
}

export type SetPortsResult = { ok: true; project: Project } | { ok: false; error: string }

/**
 * Ręczna zmiana portów połączenia. Port musi istnieć na urządzeniu
 * i nie może być zajęty przez inne połączenie.
 */
export function setLinkPorts(project: Project, id: string, sourcePort: number, targetPort: number): SetPortsResult {
  const link = project.links.find((l) => l.id === id)
  if (!link) return { ok: false, error: 'Nie znaleziono połączenia.' }
  const others = { ...project, links: project.links.filter((l) => l.id !== id) }
  for (const [devId, port] of [
    [link.sourceId, sourcePort],
    [link.targetId, targetPort],
  ] as const) {
    const dev = project.devices.find((d) => d.id === devId)
    if (!dev) return { ok: false, error: 'Nie znaleziono urządzenia.' }
    if (!Number.isInteger(port) || port < 1 || port > dev.portCount)
      return { ok: false, error: `${dev.name} nie ma portu ${port}.` }
    if (usedPorts(others, devId).has(port))
      return { ok: false, error: `Port ${port} urządzenia ${dev.name} jest zajęty.` }
  }
  return {
    ok: true,
    project: touch({
      ...project,
      links: project.links.map((l) => (l.id === id ? { ...l, sourcePort, targetPort } : l)),
    }),
  }
}

export function removeLinks(project: Project, ids: string[]): Project {
  const remove = new Set(ids)
  return touch({ ...project, links: project.links.filter((l) => !remove.has(l.id)) })
}

/** Zmienia metadane projektu (nazwa, autor, opis). */
export function updateMeta(
  project: Project,
  changes: Partial<Pick<Project['meta'], 'name' | 'author' | 'description'>>,
): Project {
  return touch({ ...project, meta: { ...project.meta, ...changes } })
}
