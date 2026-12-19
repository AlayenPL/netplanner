/**
 * Wygląd połączenia na schemacie (krawędź React Flow).
 * Styl linii zależy od medium: miedź – ciągła szara, światłowód – pomarańczowa,
 * bezprzewodowe – przerywana. Etykieta pokazuje porty i przepustowość.
 *
 * Gdy między dwoma urządzeniami jest kilka połączeń, każde rysujemy jako łuk
 * odsunięty w bok od prostej, żeby się nie nakładały.
 */
import { BaseEdge, EdgeLabelRenderer, type Edge, type EdgeProps } from '@xyflow/react'
import { memo } from 'react'
import { formatSpeed } from '../model/catalog'
import type { Link } from '../model/types'

export type LinkEdgeData = {
  link: Link
  sourceName: string
  targetName: string
  /** Numer tego połączenia wśród połączeń między tą samą parą urządzeń (od 0). */
  parallelIndex: number
  /** Ile jest połączeń między tą parą urządzeń. */
  parallelCount: number
}
export type LinkEdgeType = Edge<LinkEdgeData, 'link'>

const MEDIUM_STYLE = {
  copper: { stroke: '#64748b', dash: undefined },
  fiber: { stroke: '#ea580c', dash: undefined },
  wireless: { stroke: '#0ea5e9', dash: '6 5' },
} as const

/** Wygięcie łuku dla kolejnych połączeń równoległych (w pikselach). */
const PARALLEL_GAP = 30
/** Rozsunięcie końców połączeń równoległych wzdłuż krawędzi urządzenia (w pikselach). */
const END_SPREAD = 14

/**
 * Wyznacza ścieżkę SVG połączenia. Pojedyncze połączenie jest prostą.
 * Przy kilku połączeniach między tą samą parą urządzeń:
 * - końce rozsuwamy wzdłuż krawędzi urządzenia (osobne „porty” na rysunku),
 * - linię wyginamy łukiem (krzywa Béziera) na przemian w lewo i w prawo,
 * - etykiety rozkładamy w różnych miejscach łuku, żeby się nie nakładały.
 * Zwraca ścieżkę oraz punkt, w którym stoi etykieta.
 */
function curvedPath(sx: number, sy: number, tx: number, ty: number, index: number, count: number) {
  if (count <= 1) return [`M ${sx},${sy} L ${tx},${ty}`, (sx + tx) / 2, (sy + ty) / 2] as const
  const k = index - (count - 1) / 2 // np. dla 3 połączeń: -1, 0, 1

  // Wektor prostopadły do odcinka (jednostkowy), zawsze zwrócony „w prawo”,
  // żeby kolejność łuków nie zależała od kierunku połączenia.
  const dx = tx - sx
  const dy = ty - sy
  const len = Math.hypot(dx, dy) || 1
  let nx = -dy / len
  let ny = dx / len
  if (nx < 0 || (nx === 0 && ny < 0)) {
    nx = -nx
    ny = -ny
  }

  // Rozsunięte końce (uchwyty są u góry i u dołu urządzenia, więc przesuwamy w poziomie).
  const x1 = sx + k * END_SPREAD
  const x2 = tx + k * END_SPREAD
  // Punkt kontrolny krzywej kwadratowej.
  const cx = (x1 + x2) / 2 + nx * k * PARALLEL_GAP * 2
  const cy = (sy + ty) / 2 + ny * k * PARALLEL_GAP * 2

  // Etykieta: punkt krzywej dla parametru t (różnego dla każdego połączenia).
  const t = Math.min(0.78, Math.max(0.22, 0.5 + (k * 0.32) / Math.max(1, (count - 1) / 2)))
  const u = 1 - t
  const lx = u * u * x1 + 2 * u * t * cx + t * t * x2
  const ly = u * u * sy + 2 * u * t * cy + t * t * ty
  return [`M ${x1},${sy} Q ${cx},${cy} ${x2},${ty}`, lx, ly] as const
}

function LinkEdgeView({ sourceX, sourceY, targetX, targetY, data, selected }: EdgeProps<LinkEdgeType>) {
  if (!data) return null
  const [path, labelX, labelY] = curvedPath(sourceX, sourceY, targetX, targetY, data.parallelIndex, data.parallelCount)
  const { link } = data
  const m = MEDIUM_STYLE[link.medium]

  return (
    <>
      <BaseEdge
        path={path}
        style={{
          stroke: m.stroke,
          strokeWidth: selected ? 3.2 : link.speedMbps >= 10000 ? 2.6 : 1.8,
          strokeDasharray: m.dash,
        }}
      />
      <EdgeLabelRenderer>
        <div
          className={`nodrag nopan pointer-events-auto absolute rounded-md border px-1.5 py-0.5 text-[10px] whitespace-nowrap tabular-nums ${
            selected ? 'border-slate-400 bg-white text-slate-800 shadow' : 'border-slate-200 bg-white/90 text-slate-500'
          }`}
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          title={`${data.sourceName} port ${link.sourcePort} ↔ ${data.targetName} port ${link.targetPort}`}
        >
          p{link.sourcePort} ↔ p{link.targetPort} · {formatSpeed(link.speedMbps)}
        </div>
      </EdgeLabelRenderer>
    </>
  )
}

export const LinkEdge = memo(LinkEdgeView)
