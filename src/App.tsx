/**
 * Główny układ aplikacji:
 *   pasek narzędzi
 *   paleta | schemat sieci | panel właściwości
 */
import { ReactFlowProvider } from '@xyflow/react'
import { useRef } from 'react'
import { Canvas, type CanvasHandle } from './components/Canvas'
import { Notices } from './components/Notices'
import { Palette } from './components/Palette'
import { PropertiesPanel } from './components/PropertiesPanel'
import { Toolbar } from './components/Toolbar'

export default function App() {
  const canvas = useRef<CanvasHandle>(null)
  return (
    <ReactFlowProvider>
      <div className="flex h-screen flex-col bg-slate-50 text-slate-800">
        <Toolbar onFit={() => canvas.current?.fitView()} />
        <div className="flex min-h-0 flex-1">
          <Palette onAdd={(t) => canvas.current?.addAtCenter(t)} />
          <main className="min-w-0 flex-1">
            <Canvas ref={canvas} />
          </main>
          <PropertiesPanel />
        </div>
      </div>
      <Notices />
    </ReactFlowProvider>
  )
}
