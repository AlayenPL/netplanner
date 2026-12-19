/**
 * Stan aplikacji (Zustand).
 *
 * Przechowuje aktualny projekt, zaznaczenie oraz historię zmian do
 * cofania (undo) i ponawiania (redo). Każda zmiana projektu przechodzi
 * przez funkcję `commit`, która zapisuje poprzednią wersję w historii.
 *
 * Projekt jest też automatycznie zapisywany w pamięci przeglądarki
 * (localStorage), żeby nie zginął po odświeżeniu strony.
 */
import { create } from 'zustand'
import * as ops from '../model/project'
import { parseProject, serializeProject } from '../model/serialization'
import type { Device, DeviceType, Link, Position, Project } from '../model/types'

const STORAGE_KEY = 'netplanner.project'
const HISTORY_LIMIT = 100

export type Selection = { kind: 'none' } | { kind: 'device'; id: string } | { kind: 'link'; id: string }

export interface Notice {
  id: number
  kind: 'info' | 'error'
  text: string
}

interface State {
  project: Project
  past: Project[]
  future: Project[]
  selection: Selection
  notices: Notice[]

  // --- operacje na projekcie (każda trafia do historii) ---
  addDevice: (type: DeviceType, position: Position) => void
  updateDevice: (id: string, changes: Partial<Omit<Device, 'id'>>) => void
  moveDevices: (moves: { id: string; position: Position }[]) => void
  removeSelected: () => void
  removeDevices: (ids: string[]) => void
  removeItems: (deviceIds: string[], linkIds: string[]) => void
  connect: (sourceId: string, targetId: string, options?: Partial<Pick<Link, 'medium' | 'speedMbps'>>) => void
  updateLink: (id: string, changes: Partial<Pick<Link, 'medium' | 'speedMbps'>>) => void
  setLinkPorts: (id: string, sourcePort: number, targetPort: number) => void
  removeLinks: (ids: string[]) => void
  updateMeta: (changes: Partial<Pick<Project['meta'], 'name' | 'author' | 'description'>>) => void
  newProject: () => void
  loadFromText: (text: string) => boolean
  exportText: () => string

  // --- historia ---
  undo: () => void
  redo: () => void

  // --- interfejs ---
  select: (selection: Selection) => void
  notify: (kind: Notice['kind'], text: string) => void
  dismiss: (id: number) => void
}

function loadSaved(): Project {
  try {
    const text = localStorage.getItem(STORAGE_KEY)
    if (text) {
      const r = parseProject(text)
      if (r.ok) return r.project
    }
  } catch {
    // brak dostępu do localStorage (np. tryb prywatny) – zaczynamy od pustego projektu
  }
  return ops.createEmptyProject()
}

let noticeSeq = 0

export const useProjectStore = create<State>((set, get) => {
  /** Zapisuje nową wersję projektu i odkłada starą do historii. */
  const commit = (next: Project) => {
    const { project, past } = get()
    if (next === project) return
    set({ project: next, past: [...past, project].slice(-HISTORY_LIMIT), future: [] })
  }

  return {
    project: loadSaved(),
    past: [],
    future: [],
    selection: { kind: 'none' },
    notices: [],

    addDevice: (type, position) => {
      const r = ops.addDevice(get().project, type, position)
      commit(r.project)
      set({ selection: { kind: 'device', id: r.device.id } })
    },

    updateDevice: (id, changes) => commit(ops.updateDevice(get().project, id, changes)),

    moveDevices: (moves) => {
      let p = get().project
      for (const m of moves) p = ops.updateDevice(p, m.id, { position: m.position })
      commit(p)
    },

    removeSelected: () => {
      const s = get().selection
      if (s.kind === 'device') get().removeDevices([s.id])
      if (s.kind === 'link') get().removeLinks([s.id])
    },

    removeDevices: (ids) => {
      if (ids.length === 0) return
      commit(ops.removeDevices(get().project, ids))
      set({ selection: { kind: 'none' } })
    },

    removeItems: (deviceIds, linkIds) => {
      if (deviceIds.length === 0 && linkIds.length === 0) return
      let p = get().project
      if (linkIds.length) p = ops.removeLinks(p, linkIds)
      if (deviceIds.length) p = ops.removeDevices(p, deviceIds)
      commit(p)
      set({ selection: { kind: 'none' } })
    },

    connect: (sourceId, targetId, options) => {
      const r = ops.connectDevices(get().project, sourceId, targetId, options)
      if (!r.ok) {
        get().notify('error', r.error)
        return
      }
      commit(r.project)
      set({ selection: { kind: 'link', id: r.link.id } })
    },

    updateLink: (id, changes) => commit(ops.updateLink(get().project, id, changes)),

    setLinkPorts: (id, sourcePort, targetPort) => {
      const r = ops.setLinkPorts(get().project, id, sourcePort, targetPort)
      if (!r.ok) {
        get().notify('error', r.error)
        return
      }
      commit(r.project)
    },

    removeLinks: (ids) => {
      if (ids.length === 0) return
      commit(ops.removeLinks(get().project, ids))
      set({ selection: { kind: 'none' } })
    },

    updateMeta: (changes) => commit(ops.updateMeta(get().project, changes)),

    newProject: () => {
      commit(ops.createEmptyProject())
      set({ selection: { kind: 'none' } })
    },

    loadFromText: (text) => {
      const r = parseProject(text)
      if (!r.ok) {
        get().notify('error', `Nie udało się wczytać projektu: ${r.error}`)
        return false
      }
      commit(r.project)
      set({ selection: { kind: 'none' } })
      get().notify('info', `Wczytano projekt „${r.project.meta.name}”.`)
      return true
    },

    exportText: () => serializeProject(get().project),

    undo: () => {
      const { past, project, future } = get()
      const prev = past.at(-1)
      if (!prev) return
      set({ project: prev, past: past.slice(0, -1), future: [project, ...future], selection: { kind: 'none' } })
    },

    redo: () => {
      const { past, project, future } = get()
      const next = future[0]
      if (!next) return
      set({ project: next, past: [...past, project], future: future.slice(1), selection: { kind: 'none' } })
    },

    select: (selection) => {
      const cur = get().selection
      const same =
        cur.kind === selection.kind && (cur.kind === 'none' || (selection.kind !== 'none' && cur.id === selection.id))
      if (!same) set({ selection })
    },

    notify: (kind, text) => {
      const id = ++noticeSeq
      set({ notices: [...get().notices, { id, kind, text }] })
      setTimeout(() => get().dismiss(id), kind === 'error' ? 6000 : 3500)
    },

    dismiss: (id) => set({ notices: get().notices.filter((n) => n.id !== id) }),
  }
})

// Automatyczny zapis projektu w przeglądarce przy każdej zmianie.
useProjectStore.subscribe((state, prev) => {
  if (state.project === prev.project) return
  try {
    localStorage.setItem(STORAGE_KEY, serializeProject(state.project))
  } catch {
    // brak miejsca lub dostępu – pomijamy, plik można zapisać ręcznie
  }
})
