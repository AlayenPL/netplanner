/**
 * Panel właściwości po prawej stronie.
 * Pokazuje formularz dla zaznaczonego urządzenia lub połączenia,
 * a gdy nic nie jest zaznaczone – dane i statystyki projektu.
 */
import { DEVICE_CATALOG, LAYERS, LAYER_LABELS, MEDIUM_LABELS, SPEED_OPTIONS, formatSpeed } from '../model/catalog'
import { parallelLinks, usedPorts } from '../model/project'
import type { Device, Link, Medium, Project } from '../model/types'
import { useProjectStore } from '../store/useProjectStore'
import { NumberField, Section, SelectField, TextField } from './fields'
import { DeviceIcon } from './icons'
import { LAYER_STYLE } from './theme'

export function PropertiesPanel() {
  const project = useProjectStore((s) => s.project)
  const selection = useProjectStore((s) => s.selection)

  let content
  if (selection.kind === 'device') {
    const d = project.devices.find((x) => x.id === selection.id)
    content = d ? <DeviceForm key={d.id} device={d} project={project} /> : null
  } else if (selection.kind === 'link') {
    const l = project.links.find((x) => x.id === selection.id)
    content = l ? <LinkForm key={l.id} link={l} project={project} /> : null
  }

  return (
    <aside className="flex w-80 shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-white">
      {content ?? <ProjectForm project={project} />}
    </aside>
  )
}

function DeleteButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className="rounded-md px-2 py-1 text-[12px] font-medium text-red-600 transition hover:bg-red-50"
      title={`${label} (Delete)`}
    >
      {label}
    </button>
  )
}

function DeviceForm({ device, project }: { device: Device; project: Project }) {
  const { updateDevice, removeDevices, select } = useProjectStore.getState()
  const info = DEVICE_CATALOG[device.type]
  const style = LAYER_STYLE[device.layer]
  const used = usedPorts(project, device.id)
  const maxUsed = Math.max(0, ...used)
  const names = new Map(project.devices.map((d) => [d.id, d.name]))

  // Lista połączeń tego urządzenia, posortowana po numerze portu.
  const connections = project.links
    .filter((l) => l.sourceId === device.id || l.targetId === device.id)
    .map((l) => {
      const mine = l.sourceId === device.id
      return {
        link: l,
        port: mine ? l.sourcePort : l.targetPort,
        peer: names.get(mine ? l.targetId : l.sourceId) ?? '?',
        peerPort: mine ? l.targetPort : l.sourcePort,
      }
    })
    .sort((a, b) => a.port - b.port)

  const set = (changes: Partial<Omit<Device, 'id'>>) => updateDevice(device.id, changes)

  return (
    <>
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{ background: style.soft, color: style.text }}
        >
          <DeviceIcon type={device.type} size={26} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold text-slate-800">{device.name}</div>
          <div className="text-[12px] text-slate-500">{info.label}</div>
        </div>
        <DeleteButton label="Usuń" onClick={() => removeDevices([device.id])} />
      </div>

      <Section title="Identyfikacja">
        <TextField label="Nazwa hosta" value={device.name} required onCommit={(name) => set({ name })} />
        <TextField
          label="Model"
          value={device.model}
          placeholder="np. Cisco Catalyst 9300-48P"
          onCommit={(model) => set({ model })}
        />
        <TextField
          label="Lokalizacja"
          value={device.location}
          placeholder="np. Piętro 1, pok. 105"
          onCommit={(location) => set({ location })}
        />
      </Section>

      <Section title="Parametry">
        <SelectField
          label="Warstwa (model hierarchiczny)"
          value={device.layer}
          options={LAYERS.map((l) => ({ value: l, label: LAYER_LABELS[l] }))}
          onChange={(layer) => set({ layer })}
        />
        <NumberField
          label="Liczba portów"
          value={device.portCount}
          min={Math.max(1, maxUsed)}
          max={512}
          hint={`zajęte: ${used.size}`}
          onCommit={(portCount) => set({ portCount })}
        />
        <TextField label="Notatki" value={device.notes} multiline onCommit={(notes) => set({ notes })} />
      </Section>

      <Section title={`Połączenia (${connections.length})`}>
        {connections.length === 0 ? (
          <p className="text-[12px] text-slate-400">Brak połączeń.</p>
        ) : (
          <ul className="-mx-1 space-y-0.5">
            {connections.map((c) => (
              <li key={c.link.id}>
                <button
                  onClick={() => select({ kind: 'link', id: c.link.id })}
                  className="flex w-full items-center gap-2 rounded-md px-1 py-1 text-left text-[12px] hover:bg-slate-50"
                >
                  <span className="w-10 shrink-0 rounded bg-slate-100 px-1 text-center font-mono text-slate-600">
                    p{c.port}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-slate-700">
                    {c.peer} <span className="text-slate-400">p{c.peerPort}</span>
                  </span>
                  <span className="shrink-0 text-slate-400">{formatSpeed(c.link.speedMbps)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  )
}

/** Jeden koniec połączenia – kliknięcie zaznacza urządzenie. */
function LinkEnd({ device, port }: { device?: Device; port: number }) {
  const select = useProjectStore((st) => st.select)
  return (
    <button
      onClick={() => device && select({ kind: 'device', id: device.id })}
      className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-left hover:bg-slate-50"
    >
      {device && (
        <span style={{ color: LAYER_STYLE[device.layer].text }}>
          <DeviceIcon type={device.type} size={20} />
        </span>
      )}
      <span className="flex-1 truncate text-[13px] font-medium text-slate-700">{device?.name ?? '?'}</span>
      <span className="rounded bg-slate-100 px-1.5 font-mono text-[12px] text-slate-600">port {port}</span>
    </button>
  )
}

/** Lista portów do wyboru: wolne porty urządzenia oraz port obecnie używany przez to połączenie. */
function portOptions(project: Project, device: Device | undefined, current: number) {
  if (!device) return [{ value: current, label: `port ${current}` }]
  const used = usedPorts(project, device.id)
  const opts: { value: number; label: string }[] = []
  for (let p = 1; p <= device.portCount; p++)
    if (p === current || !used.has(p)) opts.push({ value: p, label: `port ${p}` })
  return opts
}

function LinkForm({ link, project }: { link: Link; project: Project }) {
  const { updateLink, removeLinks, setLinkPorts, connect, select } = useProjectStore.getState()
  const s = project.devices.find((d) => d.id === link.sourceId)
  const t = project.devices.find((d) => d.id === link.targetId)
  const parallel = parallelLinks(project, link)
  const portOf = (l: Link, deviceId: string) => (l.sourceId === deviceId ? l.sourcePort : l.targetPort)

  return (
    <>
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
        <div className="text-[15px] font-semibold text-slate-800">Połączenie</div>
        <DeleteButton label="Usuń" onClick={() => removeLinks([link.id])} />
      </div>
      <Section title="Końce połączenia">
        <LinkEnd device={s} port={link.sourcePort} />
        <SelectField<number>
          label={`Port po stronie ${s?.name ?? '?'}`}
          value={link.sourcePort}
          options={portOptions(project, s, link.sourcePort)}
          onChange={(p) => setLinkPorts(link.id, p, link.targetPort)}
        />
        <div className="h-1" />
        <LinkEnd device={t} port={link.targetPort} />
        <SelectField<number>
          label={`Port po stronie ${t?.name ?? '?'}`}
          value={link.targetPort}
          options={portOptions(project, t, link.targetPort)}
          onChange={(p) => setLinkPorts(link.id, link.sourcePort, p)}
        />
      </Section>
      <Section title="Parametry">
        <SelectField<Medium>
          label="Medium"
          value={link.medium}
          options={(Object.keys(MEDIUM_LABELS) as Medium[]).map((m) => ({ value: m, label: MEDIUM_LABELS[m] }))}
          onChange={(medium) => updateLink(link.id, { medium })}
        />
        <SelectField<number>
          label="Przepustowość"
          value={link.speedMbps}
          options={SPEED_OPTIONS.map((v) => ({ value: v, label: formatSpeed(v) }))}
          onChange={(speedMbps) => updateLink(link.id, { speedMbps })}
        />
      </Section>
      <Section title={`Połączenia między tymi urządzeniami (${parallel.length})`}>
        {parallel.length > 1 && (
          <ul className="-mx-1 space-y-0.5">
            {parallel.map((l, i) => (
              <li key={l.id}>
                <button
                  onClick={() => select({ kind: 'link', id: l.id })}
                  className={`flex w-full items-center gap-2 rounded-md px-1 py-1 text-left text-[12px] ${
                    l.id === link.id ? 'bg-teal-50 text-teal-900' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="w-5 shrink-0 text-center text-slate-400">{i + 1}.</span>
                  <span className="flex-1 font-mono">
                    p{portOf(l, link.sourceId)} ↔ p{portOf(l, link.targetId)}
                  </span>
                  <span className="text-slate-400">{formatSpeed(l.speedMbps)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          onClick={() => connect(link.sourceId, link.targetId, { medium: link.medium, speedMbps: link.speedMbps })}
          className="w-full rounded-md border border-dashed border-slate-300 px-3 py-2 text-[12px] font-medium text-slate-600 transition hover:border-teal-500 hover:bg-teal-50 hover:text-teal-800"
          title="Np. łącze zapasowe albo kolejne łącze do agregacji (LACP)"
        >
          + Dodaj kolejne połączenie
        </button>
        <p className="text-[11px] leading-relaxed text-slate-400">
          Kilka połączeń między tymi samymi urządzeniami to np. łącza nadmiarowe albo agregacja łączy (LACP). Nowe
          połączenie dostaje kolejne wolne porty i te same parametry.
        </p>
      </Section>
    </>
  )
}

function ProjectForm({ project }: { project: Project }) {
  const { updateMeta } = useProjectStore.getState()
  const byLayer = LAYERS.map((l) => ({ layer: l, count: project.devices.filter((d) => d.layer === l).length }))
  const totalPorts = project.devices.reduce((a, d) => a + d.portCount, 0)
  const usedTotal = project.links.length * 2

  return (
    <>
      <Section title="Projekt">
        <TextField
          label="Nazwa projektu"
          value={project.meta.name}
          required
          onCommit={(name) => updateMeta({ name })}
        />
        <TextField
          label="Autor"
          value={project.meta.author}
          placeholder="Imię i nazwisko"
          onCommit={(author) => updateMeta({ author })}
        />
        <TextField
          label="Opis"
          value={project.meta.description}
          multiline
          placeholder="Krótki opis projektowanej sieci"
          onCommit={(description) => updateMeta({ description })}
        />
      </Section>

      <Section title="Statystyki">
        <div className="grid grid-cols-3 gap-2">
          {[
            ['Urządzenia', project.devices.length],
            ['Połączenia', project.links.length],
            ['Porty zajęte', totalPorts ? `${Math.round((usedTotal / totalPorts) * 100)}%` : '–'],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-slate-50 px-2 py-2 text-center">
              <div className="text-[17px] font-semibold text-slate-800 tabular-nums">{v}</div>
              <div className="text-[10px] text-slate-500">{k}</div>
            </div>
          ))}
        </div>
        <ul className="space-y-1.5">
          {byLayer.map(({ layer, count }) => (
            <li key={layer} className="flex items-center gap-2 text-[12px]">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: LAYER_STYLE[layer].accent }} />
              <span className="flex-1 text-slate-600">{LAYER_LABELS[layer]}</span>
              <span className="text-slate-800 tabular-nums">{count}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Legenda połączeń">
        <ul className="space-y-1.5 text-[12px] text-slate-600">
          <li className="flex items-center gap-2">
            <span className="h-0.5 w-6 bg-slate-500" /> Miedź (skrętka)
          </li>
          <li className="flex items-center gap-2">
            <span className="h-0.5 w-6 bg-orange-600" /> Światłowód
          </li>
          <li className="flex items-center gap-2">
            <span className="w-6 border-t-2 border-dashed border-sky-500" /> Bezprzewodowe
          </li>
        </ul>
      </Section>
    </>
  )
}
