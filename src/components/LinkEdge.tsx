/**
 * Wygląd połączenia na schemacie (krawędź React Flow).
 * Styl linii zależy od medium: miedź – ciągła szara, światłowód – pomarańczowa,
 * bezprzewodowe – przerywana. Etykieta pokazuje porty i przepustowość.
 */
import { BaseEdge, EdgeLabelRenderer, getStraightPath, type Edge, type EdgeProps } from '@xyflow/react'
import { memo } from 'react'
import { formatSpeed } from '../model/catalog'
import type { Link } from '../model/types'

export type LinkEdgeData = { link: Link; sourceName: string; targetName: string }
export type LinkEdgeType = Edge<LinkEdgeData, 'link'>

const MEDIUM_STYLE = {
  copper: { stroke: '#64748b', dash: undefined },
  fiber: { stroke: '#ea580c', dash: undefined },
  wireless: { stroke: '#0ea5e9', dash: '6 5' },
} as const

function LinkEdgeView({ sourceX, sourceY, targetX, targetY, data, selected }: EdgeProps<LinkEdgeType>) {
  const [path, labelX, labelY] = getStraightPath({ sourceX, sourceY, targetX, targetY })
  if (!data) return null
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
