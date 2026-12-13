/**
 * Paleta urządzeń po lewej stronie.
 * Urządzenie można przeciągnąć na schemat albo kliknąć – wtedy pojawi się
 * na środku widocznego obszaru.
 */
import { DEVICE_CATALOG, DEVICE_TYPES, LAYER_LABELS } from '../model/catalog'
import type { DeviceType } from '../model/types'
import { DeviceIcon } from './icons'
import { LAYER_STYLE } from './theme'

/** Typ danych przenoszonych przy przeciąganiu z palety. */
export const DRAG_MIME = 'application/x-netplanner-device'

export function Palette({ onAdd }: { onAdd: (type: DeviceType) => void }) {
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="px-4 pt-4 pb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Urządzenia</div>
      <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
        {DEVICE_TYPES.map((type) => {
          const info = DEVICE_CATALOG[type]
          const style = LAYER_STYLE[info.defaultLayer]
          return (
            <button
              key={type}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(DRAG_MIME, type)
                e.dataTransfer.effectAllowed = 'copy'
              }}
              onClick={() => onAdd(type)}
              className="flex w-full cursor-grab items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-slate-50 active:cursor-grabbing"
              title={`${info.description}\nPrzeciągnij na schemat lub kliknij.`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                style={{ background: style.soft, color: style.text }}
              >
                <DeviceIcon type={type} size={19} />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-slate-700">{info.label}</span>
                <span className="block text-[11px] text-slate-400">{LAYER_LABELS[info.defaultLayer]}</span>
              </span>
            </button>
          )
        })}
      </div>
      <div className="border-t border-slate-100 px-4 py-3 text-[11px] leading-relaxed text-slate-400">
        Połącz urządzenia, przeciągając od kropki na krawędzi jednego do drugiego.
      </div>
    </aside>
  )
}
