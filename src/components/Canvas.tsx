/**
 * Płótno z topologią sieci (React Flow).
 *
 * Źródłem prawdy jest projekt w magazynie stanu (store). Na jego podstawie
 * budujemy listę węzłów (urządzeń) i krawędzi (połączeń) do wyświetlenia.
 * Przeciąganie urządzenia zmienia tylko widok; dopiero po puszczeniu
 * myszy nowa pozycja trafia do projektu (jeden wpis w historii zmian).
 */
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  NodeChangeset,
  useReactFlow,
  type OnSelectionChangeParams,
} from '@xyflow/react'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useState } from 'react'
import { usedPorts } from '../model/project'
import type { DeviceType } from '../model/types'
import { useProjectStore } from '../store/useProjectStore'
import { DeviceNode, type DeviceNodeType } from './DeviceNode'
import { LAYER_STYLE } from './theme'
import { LinkEdge, type LinkEdgeType } from './LinkEdge'
import { DRAG_MIME } from './Palette'

const nodeTypes = { device: DeviceNode }
const edgeTypes = { link: LinkEdge }

export interface CanvasHandle {
  /** Dodaje urządzenie na środku widocznego obszaru. */
  addAtCenter: (type: DeviceType) => void
  fitView: () => void
}

export const Canvas = forwardRef<CanvasHandle>(function Canvas(_, ref) {
  const project = useProjectStore((s) => s.project)
  const selection = useProjectStore((s) => s.selection)
  const { addDevice, moveDevices, connect, removeItems, select } = useProjectStore.getState()
  const rf = useReactFlow()

  // Węzły budujemy z projektu; lokalna kopia pozwala płynnie przeciągać.
  const buildNodes = useCallback(
    (): DeviceNodeType[] =>
      project.devices.map((d) => ({
        id: d.id,
        type: 'device',
        position: d.position,
        data: { device: d, usedPorts: usedPorts(project, d.id).size },
        selected: selection.kind === 'device' && selection.id === d.id,
      })),
    [project, selection],
  )
  const [nodes, setNodes] = useState<DeviceNodeType[]>(buildNodes)
  // Gdy zmieni się projekt lub zaznaczenie, odbudowujemy węzły (w trakcie renderowania, bez efektu).
  const [builtFrom, setBuiltFrom] = useState(() => buildNodes)
  if (builtFrom !== buildNodes) {
    setBuiltFrom(() => buildNodes)
    setNodes(buildNodes())
  }

  // Krawędzie wychodzą z dolnego uchwytu urządzenia położonego wyżej
  // i wchodzą w górny uchwyt urządzenia położonego niżej. Korzystamy z
  // bieżących pozycji węzłów, więc linie „podążają” za przeciąganiem.
  const edges = useMemo<LinkEdgeType[]>(() => {
    const names = new Map(project.devices.map((d) => [d.id, d.name]))
    const y = new Map(nodes.map((n) => [n.id, n.position.y]))
    // Grupujemy połączenia według pary urządzeń (niezależnie od kierunku).
    const pairKey = (l: { sourceId: string; targetId: string }) =>
      l.sourceId < l.targetId ? `${l.sourceId}|${l.targetId}` : `${l.targetId}|${l.sourceId}`
    const groups = new Map<string, string[]>()
    for (const l of project.links) groups.set(pairKey(l), [...(groups.get(pairKey(l)) ?? []), l.id])
    return project.links.map((l) => {
      const group = groups.get(pairKey(l)) ?? [l.id]
      const down = (y.get(l.sourceId) ?? 0) <= (y.get(l.targetId) ?? 0)
      return {
        id: l.id,
        type: 'link',
        source: l.sourceId,
        target: l.targetId,
        sourceHandle: down ? 'bottom' : 'top',
        targetHandle: down ? 'top' : 'bottom',
        data: {
          link: l,
          sourceName: names.get(l.sourceId) ?? '?',
          targetName: names.get(l.targetId) ?? '?',
          parallelIndex: group.indexOf(l.id),
          parallelCount: group.length,
        },
        selected: selection.kind === 'link' && selection.id === l.id,
      }
    })
  }, [project, selection, nodes])

  const onNodesChange = useCallback((changes: NodeChangeset<DeviceNodeType>) => {
    // Usuwanie obsługuje onDelete (przez store), tu tylko ruch, wymiary i zaznaczenie.
    const list = changes.toArray().filter((c) => c.type !== 'remove')
    setNodes((ns) => new NodeChangeset<DeviceNodeType>(list).applyTo(ns))
  }, [])

  const onSelectionChange = useCallback(
    ({ nodes: ns, edges: es }: OnSelectionChangeParams) => {
      if (ns.length === 1 && es.length === 0) select({ kind: 'device', id: ns[0].id })
      else if (es.length === 1 && ns.length === 0) select({ kind: 'link', id: es[0].id })
      else select({ kind: 'none' })
    },
    [select],
  )

  const addAtCenter = useCallback(
    (type: DeviceType) => {
      const el = document.querySelector('.react-flow')
      const box = el?.getBoundingClientRect()
      const center = box
        ? rf.screenToFlowPosition({ x: box.left + box.width / 2, y: box.top + box.height / 2 })
        : { x: 0, y: 0 }
      // Lekkie przesunięcie, żeby kolejne urządzenia nie nakładały się idealnie.
      const jitter = (useProjectStore.getState().project.devices.length % 5) * 24
      addDevice(type, { x: center.x - 84 + jitter, y: center.y - 28 + jitter })
    },
    [rf, addDevice],
  )

  // Po starcie aplikacji dopasowujemy widok do zapisanego projektu (tylko raz),
  // żeby dodanie pierwszego urządzenia nie powodowało „skoku” widoku.
  useEffect(() => {
    if (useProjectStore.getState().project.devices.length > 0)
      requestAnimationFrame(() => rf.fitView({ padding: 0.25, maxZoom: 1.2 }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useImperativeHandle(
    ref,
    () => ({ addAtCenter, fitView: () => rf.fitView({ padding: 0.2, maxZoom: 1.2, duration: 300 }) }),
    [addAtCenter, rf],
  )

  return (
    <div
      className="relative h-full w-full"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes(DRAG_MIME)) {
          e.preventDefault()
          e.dataTransfer.dropEffect = 'copy'
        }
      }}
      onDrop={(e) => {
        const type = e.dataTransfer.getData(DRAG_MIME) as DeviceType
        if (!type) return
        e.preventDefault()
        const pos = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY })
        addDevice(type, { x: pos.x - 84, y: pos.y - 28 })
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onNodeDragStop={(_, __, dragged) =>
          moveDevices(
            dragged.map((n) => ({ id: n.id, position: { x: Math.round(n.position.x), y: Math.round(n.position.y) } })),
          )
        }
        onConnect={(c) => connect(c.source, c.target)}
        onDelete={({ nodes: ns, edges: es }) =>
          removeItems(
            ns.map((n) => n.id),
            es.map((e) => e.id),
          )
        }
        onSelectionChange={onSelectionChange}
        onPaneClick={() => select({ kind: 'none' })}
        connectionMode={ConnectionMode.Loose}
        deleteKeyCode={['Delete', 'Backspace']}
        snapToGrid
        snapGrid={[8, 8]}
        minZoom={0.15}
        maxZoom={2.5}
        proOptions={{ hideAttribution: true }}
        connectionLineStyle={{ stroke: '#0d9488', strokeWidth: 2 }}
      >
        <Background variant={BackgroundVariant.Dots} gap={16} size={1.2} color="#cbd5e1" />
        <Controls showInteractive={false} position="bottom-left" />
        {/* Minimapa przydaje się dopiero przy większych schematach. */}
        {project.devices.length > 12 && (
          <MiniMap
            position="bottom-right"
            pannable
            zoomable
            nodeColor={(n) => LAYER_STYLE[(n as DeviceNodeType).data.device.layer].accent}
            maskColor="rgba(241,245,249,0.7)"
            style={{ width: 160, height: 104 }}
          />
        )}
      </ReactFlow>

      {project.devices.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="max-w-sm rounded-2xl border border-dashed border-slate-300 bg-white/80 px-8 py-6 text-center backdrop-blur">
            <div className="text-[15px] font-semibold text-slate-700">Pusty projekt</div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
              Przeciągnij urządzenie z palety po lewej albo kliknij je, aby dodać je do schematu.
            </p>
          </div>
        </div>
      )}
    </div>
  )
})
