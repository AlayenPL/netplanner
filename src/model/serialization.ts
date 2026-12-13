/**
 * Zapis i odczyt projektu w formacie JSON.
 *
 * Przy odczycie sprawdzamy dokładnie strukturę pliku, bo użytkownik może
 * wczytać dowolny (np. uszkodzony albo ręcznie edytowany) plik.
 * Zamiast „wywalić” aplikację, zwracamy czytelny komunikat błędu.
 */
import { DEVICE_TYPES, LAYERS } from './catalog'
import { FORMAT_VERSION, type Device, type Link, type Medium, type Project } from './types'

const MEDIA: Medium[] = ['copper', 'fiber', 'wireless']

/** Zamienia projekt na tekst JSON (z wcięciami, czytelny dla człowieka). */
export function serializeProject(project: Project): string {
  return JSON.stringify(project, null, 2)
}

export type ParseResult = { ok: true; project: Project } | { ok: false; error: string }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isPosInt = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0

/** Wczytuje projekt z tekstu JSON i sprawdza jego poprawność. */
export function parseProject(text: string): ParseResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'Plik nie jest poprawnym plikiem JSON.' }
  }
  if (!isObj(data)) return { ok: false, error: 'Nieprawidłowa struktura pliku projektu.' }

  if (!isNum(data.formatVersion)) return { ok: false, error: 'Brak wersji formatu – to nie jest plik NetPlannera.' }
  if (data.formatVersion > FORMAT_VERSION)
    return { ok: false, error: `Plik pochodzi z nowszej wersji aplikacji (format ${data.formatVersion}).` }

  const m = data.meta
  if (!isObj(m) || !isStr(m.name)) return { ok: false, error: 'Brak metadanych projektu.' }

  if (!Array.isArray(data.devices) || !Array.isArray(data.links))
    return { ok: false, error: 'Brak listy urządzeń lub połączeń.' }

  const devices: Device[] = []
  const ids = new Set<string>()
  for (const [i, d] of data.devices.entries()) {
    const where = `Urządzenie nr ${i + 1}`
    if (!isObj(d) || !isStr(d.id) || !isStr(d.name)) return { ok: false, error: `${where}: brak id lub nazwy.` }
    if (!DEVICE_TYPES.includes(d.type as never))
      return { ok: false, error: `${where}: nieznany typ „${String(d.type)}”.` }
    if (!LAYERS.includes(d.layer as never)) return { ok: false, error: `${where}: nieznana warstwa.` }
    if (!isPosInt(d.portCount)) return { ok: false, error: `${where}: nieprawidłowa liczba portów.` }
    if (!isObj(d.position) || !isNum(d.position.x) || !isNum(d.position.y))
      return { ok: false, error: `${where}: nieprawidłowa pozycja.` }
    if (ids.has(d.id)) return { ok: false, error: `${where}: powtórzony identyfikator.` }
    ids.add(d.id)
    devices.push({
      id: d.id,
      type: d.type as Device['type'],
      name: d.name,
      model: isStr(d.model) ? d.model : '',
      layer: d.layer as Device['layer'],
      portCount: d.portCount,
      location: isStr(d.location) ? d.location : '',
      notes: isStr(d.notes) ? d.notes : '',
      position: { x: d.position.x, y: d.position.y },
    })
  }

  const byId = new Map(devices.map((d) => [d.id, d]))
  const links: Link[] = []
  const usedPort = new Set<string>()
  for (const [i, l] of data.links.entries()) {
    const where = `Połączenie nr ${i + 1}`
    if (!isObj(l) || !isStr(l.id) || !isStr(l.sourceId) || !isStr(l.targetId))
      return { ok: false, error: `${where}: niepełne dane.` }
    const s = byId.get(l.sourceId)
    const t = byId.get(l.targetId)
    if (!s || !t) return { ok: false, error: `${where}: wskazuje nieistniejące urządzenie.` }
    if (!isPosInt(l.sourcePort) || !isPosInt(l.targetPort))
      return { ok: false, error: `${where}: nieprawidłowy numer portu.` }
    for (const [dev, port] of [
      [s, l.sourcePort],
      [t, l.targetPort],
    ] as const) {
      if (port > dev.portCount) return { ok: false, error: `${where}: ${dev.name} nie ma portu ${port}.` }
      const key = `${dev.id}:${port}`
      if (usedPort.has(key))
        return { ok: false, error: `${where}: port ${port} urządzenia ${dev.name} jest już zajęty.` }
      usedPort.add(key)
    }
    links.push({
      id: l.id,
      sourceId: l.sourceId,
      sourcePort: l.sourcePort,
      targetId: l.targetId,
      targetPort: l.targetPort,
      medium: MEDIA.includes(l.medium as Medium) ? (l.medium as Medium) : 'copper',
      speedMbps: isPosInt(l.speedMbps) ? l.speedMbps : 1000,
    })
  }

  return {
    ok: true,
    project: {
      formatVersion: FORMAT_VERSION,
      meta: {
        name: m.name,
        author: isStr(m.author) ? m.author : '',
        description: isStr(m.description) ? m.description : '',
        createdAt: isStr(m.createdAt) ? m.createdAt : new Date().toISOString(),
        updatedAt: isStr(m.updatedAt) ? m.updatedAt : new Date().toISOString(),
      },
      devices,
      links,
    },
  }
}
