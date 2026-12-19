/**
 * Testy jednostkowe modelu projektu.
 * Uruchomienie: `npm test`
 */
import { describe, expect, it } from 'vitest'
import {
  addDevice,
  connectDevices,
  createEmptyProject,
  firstFreePort,
  nextDeviceName,
  parallelLinks,
  removeDevices,
  setLinkPorts,
  updateDevice,
} from './project'
import { parseProject, serializeProject } from './serialization'

const at = { x: 0, y: 0 }

describe('nazwy urządzeń', () => {
  it('nadaje kolejne numery według typu', () => {
    let p = createEmptyProject()
    p = addDevice(p, 'switch-l2', at).project
    p = addDevice(p, 'switch-l2', at).project
    p = addDevice(p, 'router', at).project
    expect(p.devices.map((d) => d.name)).toEqual(['SW-1', 'SW-2', 'R-1'])
  })

  it('wypełnia luki po usuniętych urządzeniach', () => {
    let p = createEmptyProject()
    const a = addDevice(p, 'pc', at)
    p = addDevice(a.project, 'pc', at).project
    p = removeDevices(p, [a.device.id])
    expect(nextDeviceName(p, 'pc')).toBe('PC-1')
  })
})

describe('łączenie urządzeń', () => {
  it('przydziela pierwsze wolne porty po obu stronach', () => {
    let p = createEmptyProject()
    const sw = addDevice(p, 'switch-l2', at)
    const pc1 = addDevice(sw.project, 'pc', at)
    const pc2 = addDevice(pc1.project, 'pc', at)
    p = pc2.project

    const r1 = connectDevices(p, sw.device.id, pc1.device.id)
    if (!r1.ok) throw new Error(r1.error)
    const r2 = connectDevices(r1.project, sw.device.id, pc2.device.id)
    if (!r2.ok) throw new Error(r2.error)

    expect(r1.link.sourcePort).toBe(1)
    expect(r2.link.sourcePort).toBe(2)
    expect(r2.link.targetPort).toBe(1)
  })

  it('odmawia połączenia, gdy brak wolnego portu', () => {
    let p = createEmptyProject()
    const pc = addDevice(p, 'pc', at) // komputer ma 1 port
    const sw1 = addDevice(pc.project, 'switch-l2', at)
    const sw2 = addDevice(sw1.project, 'switch-l2', at)
    p = sw2.project
    const r1 = connectDevices(p, pc.device.id, sw1.device.id)
    if (!r1.ok) throw new Error(r1.error)
    const r2 = connectDevices(r1.project, pc.device.id, sw2.device.id)
    expect(r2.ok).toBe(false)
    if (!r2.ok) expect(r2.error).toContain('brak wolnych portów')
  })

  it('odmawia połączenia urządzenia z samym sobą', () => {
    const { project, device } = addDevice(createEmptyProject(), 'router', at)
    expect(connectDevices(project, device.id, device.id).ok).toBe(false)
  })

  it('ustawia medium bezprzewodowe dla AP ↔ urządzenie końcowe', () => {
    const ap = addDevice(createEmptyProject(), 'access-point', at)
    const pc = addDevice(ap.project, 'pc', at)
    const r = connectDevices(pc.project, ap.device.id, pc.device.id)
    if (!r.ok) throw new Error(r.error)
    expect(r.link.medium).toBe('wireless')
  })

  it('usunięcie urządzenia usuwa jego połączenia i zwalnia porty', () => {
    const sw = addDevice(createEmptyProject(), 'switch-l2', at)
    const pc = addDevice(sw.project, 'pc', at)
    const r = connectDevices(pc.project, sw.device.id, pc.device.id)
    if (!r.ok) throw new Error(r.error)
    const p = removeDevices(r.project, [pc.device.id])
    expect(p.links).toHaveLength(0)
    expect(firstFreePort(p, p.devices[0])).toBe(1)
  })
})

describe('zapis i odczyt JSON', () => {
  it('zapisany projekt wczytuje się bez zmian', () => {
    const sw = addDevice(createEmptyProject('Test'), 'switch-l3', { x: 10, y: 20 })
    const pc = addDevice(sw.project, 'pc', at)
    const r = connectDevices(pc.project, sw.device.id, pc.device.id)
    if (!r.ok) throw new Error(r.error)
    const p = updateDevice(r.project, sw.device.id, { location: 'Serwerownia' })

    const back = parseProject(serializeProject(p))
    expect(back.ok).toBe(true)
    if (back.ok) expect(back.project).toEqual(p)
  })

  it('odrzuca plik, który nie jest JSON-em', () => {
    expect(parseProject('to nie json').ok).toBe(false)
  })

  it('odrzuca połączenie do nieistniejącego urządzenia', () => {
    const p = createEmptyProject()
    const bad = { ...p, links: [{ id: 'x', sourceId: 'a', sourcePort: 1, targetId: 'b', targetPort: 1 }] }
    const r = parseProject(JSON.stringify(bad))
    expect(r.ok).toBe(false)
  })

  it('odrzuca dwa połączenia na tym samym porcie', () => {
    const sw = addDevice(createEmptyProject(), 'switch-l2', at)
    const a = addDevice(sw.project, 'pc', at)
    const b = addDevice(a.project, 'pc', at)
    const p = {
      ...b.project,
      links: [
        {
          id: 'l1',
          sourceId: sw.device.id,
          sourcePort: 1,
          targetId: a.device.id,
          targetPort: 1,
          medium: 'copper',
          speedMbps: 1000,
        },
        {
          id: 'l2',
          sourceId: sw.device.id,
          sourcePort: 1,
          targetId: b.device.id,
          targetPort: 1,
          medium: 'copper',
          speedMbps: 1000,
        },
      ],
    }
    const r = parseProject(JSON.stringify(p))
    expect(r.ok).toBe(false)
  })
})

describe('wiele połączeń między urządzeniami', () => {
  const twoSwitches = () => {
    const a = addDevice(createEmptyProject(), 'switch-l3', at)
    const b = addDevice(a.project, 'switch-l2', at)
    return { p: b.project, a: a.device.id, b: b.device.id }
  }

  it('pozwala połączyć te same urządzenia kilka razy, na kolejnych portach', () => {
    const { p, a, b } = twoSwitches()
    const r1 = connectDevices(p, a, b)
    if (!r1.ok) throw new Error(r1.error)
    const r2 = connectDevices(r1.project, b, a) // także w odwrotnym kierunku
    if (!r2.ok) throw new Error(r2.error)
    expect(r2.project.links).toHaveLength(2)
    expect(r2.link.targetPort).toBe(2) // drugi port urządzenia a
    expect(parallelLinks(r2.project, r1.link).map((l) => l.id)).toEqual([r1.link.id, r2.link.id])
  })

  it('pozwala ręcznie zmienić porty na wolne', () => {
    const { p, a, b } = twoSwitches()
    const r = connectDevices(p, a, b)
    if (!r.ok) throw new Error(r.error)
    const s = setLinkPorts(r.project, r.link.id, 23, 47)
    expect(s.ok).toBe(true)
    if (s.ok) expect(s.project.links[0]).toMatchObject({ sourcePort: 23, targetPort: 47 })
  })

  it('odmawia zmiany na port zajęty albo nieistniejący', () => {
    const { p, a, b } = twoSwitches()
    const r1 = connectDevices(p, a, b)
    if (!r1.ok) throw new Error(r1.error)
    const r2 = connectDevices(r1.project, a, b)
    if (!r2.ok) throw new Error(r2.error)
    expect(setLinkPorts(r2.project, r2.link.id, 1, 2).ok).toBe(false) // port 1 zajęty przez pierwsze łącze
    expect(setLinkPorts(r2.project, r2.link.id, 25, 2).ok).toBe(false) // przełącznik L3 ma 24 porty
    expect(setLinkPorts(r2.project, r2.link.id, 2, 2).ok).toBe(true) // bez zmian – dozwolone
  })
})
