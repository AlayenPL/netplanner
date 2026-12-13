/** Kolory warstw modelu hierarchicznego – spójne w całej aplikacji. */
import type { Layer } from '../model/types'

export const LAYER_STYLE: Record<Layer, { accent: string; soft: string; text: string }> = {
  edge: { accent: '#dc2626', soft: '#fef2f2', text: '#991b1b' },
  core: { accent: '#7c3aed', soft: '#f5f3ff', text: '#5b21b6' },
  distribution: { accent: '#2563eb', soft: '#eff6ff', text: '#1e40af' },
  access: { accent: '#0d9488', soft: '#f0fdfa', text: '#115e59' },
  endpoint: { accent: '#64748b', soft: '#f8fafc', text: '#334155' },
}
