/**
 * Wygląd pojedynczego urządzenia na schemacie (węzeł React Flow).
 *
 * Uchwyty (Handle) u góry i u dołu służą do przeciągania połączeń.
 * Pracujemy w trybie „loose”, więc każdy uchwyt może być początkiem
 * lub końcem połączenia – numery portów i tak przydziela model.
 */
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { memo } from 'react'
import { DEVICE_CATALOG } from '../model/catalog'
import type { Device } from '../model/types'
import { DeviceIcon } from './icons'
import { LAYER_STYLE } from './theme'

export type DeviceNodeData = { device: Device; usedPorts: number }
export type DeviceNodeType = Node<DeviceNodeData, 'device'>

function DeviceNodeView({ data, selected }: NodeProps<DeviceNodeType>) {
  const { device, usedPorts } = data
  const style = LAYER_STYLE[device.layer]
  const full = usedPorts >= device.portCount

  return (
    <div
      className="group relative w-[168px] rounded-xl border bg-white shadow-sm transition-shadow"
      style={{
        borderColor: selected ? style.accent : '#e2e8f0',
        boxShadow: selected ? `0 0 0 3px ${style.accent}33` : undefined,
      }}
      title={DEVICE_CATALOG[device.type].label}
    >
      <Handle id="top" type="source" position={Position.Top} className="np-handle" />
      <div className="absolute inset-y-0 left-0 w-1.5 rounded-l-xl" style={{ background: style.accent }} />
      <div className="flex items-center gap-2.5 py-2.5 pr-3 pl-4">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          style={{ background: style.soft, color: style.text }}
        >
          <DeviceIcon type={device.type} size={22} />
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold text-slate-800">{device.name}</div>
          <div className="truncate text-[11px] text-slate-500">{device.model || DEVICE_CATALOG[device.type].label}</div>
        </div>
      </div>
      <div
        className={`absolute -top-2 -right-2 rounded-full border bg-white px-1.5 text-[10px] font-medium tabular-nums ${
          full ? 'border-amber-300 text-amber-700' : 'border-slate-200 text-slate-500'
        }`}
        title="Zajęte porty / wszystkie porty"
      >
        {usedPorts}/{device.portCount}
      </div>
      <Handle id="bottom" type="source" position={Position.Bottom} className="np-handle" />
    </div>
  )
}

export const DeviceNode = memo(DeviceNodeView)
