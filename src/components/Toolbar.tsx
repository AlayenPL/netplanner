/**
 * Górny pasek narzędzi: nowy projekt, otwieranie, zapis, cofanie zmian.
 * Obsługuje też skróty klawiszowe (Ctrl+Z, Ctrl+Y, Ctrl+S, Ctrl+O).
 */
import { useEffect, useRef, type ReactNode } from 'react'
import { useProjectStore } from '../store/useProjectStore'

function Btn(props: { onClick: () => void; disabled?: boolean; title: string; children: ReactNode }) {
  return (
    <button
      onClick={props.onClick}
      disabled={props.disabled}
      title={props.title}
      className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-35"
    >
      {props.children}
    </button>
  )
}

const I = ({ d }: { d: string }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
)

/** Zamienia nazwę projektu na bezpieczną nazwę pliku. */
function fileName(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return `${base || 'projekt'}.netplanner.json`
}

export function Toolbar({ onFit }: { onFit: () => void }) {
  const name = useProjectStore((s) => s.project.meta.name)
  const canUndo = useProjectStore((s) => s.past.length > 0)
  const canRedo = useProjectStore((s) => s.future.length > 0)
  const isEmpty = useProjectStore((s) => s.project.devices.length === 0)
  const { undo, redo, newProject, loadFromText, exportText, notify } = useProjectStore.getState()
  const fileInput = useRef<HTMLInputElement>(null)

  const save = () => {
    const blob = new Blob([exportText()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName(useProjectStore.getState().project.meta.name)
    a.click()
    URL.revokeObjectURL(url)
    notify('info', `Zapisano plik ${a.download}.`)
  }

  const open = () => fileInput.current?.click()

  const create = () => {
    if (!isEmpty && !confirm('Utworzyć nowy projekt? Bieżący możesz przywrócić przyciskiem „Cofnij”.')) return
    newProject()
  }

  // Skróty klawiszowe – nie działają, gdy kursor jest w polu tekstowym.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select')) return
      const mod = e.ctrlKey || e.metaKey
      if (!mod) return
      const k = e.key.toLowerCase()
      let action: (() => void) | null = null
      if (k === 'z' && !e.shiftKey) action = undo
      else if (k === 'y' || (k === 'z' && e.shiftKey)) action = redo
      else if (k === 's') action = save
      else if (k === 'o') action = open
      if (action) {
        e.preventDefault()
        action()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <header className="flex h-12 shrink-0 items-center gap-1 border-b border-slate-200 bg-white px-3">
      <div className="mr-3 flex items-center gap-2">
        <img src="./favicon.svg" alt="" className="h-7 w-7" />
        <span className="text-[15px] font-bold tracking-tight text-slate-800">NetPlanner</span>
      </div>
      <div className="mx-1 h-5 w-px bg-slate-200" />
      <Btn onClick={create} title="Nowy projekt">
        <I d="M12 5v14M5 12h14" /> Nowy
      </Btn>
      <Btn onClick={open} title="Otwórz projekt z pliku (Ctrl+O)">
        <I d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /> Otwórz
      </Btn>
      <Btn onClick={save} title="Zapisz projekt do pliku (Ctrl+S)">
        <I d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" /> Zapisz
      </Btn>
      <div className="mx-1 h-5 w-px bg-slate-200" />
      <Btn onClick={undo} disabled={!canUndo} title="Cofnij (Ctrl+Z)">
        <I d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />
      </Btn>
      <Btn onClick={redo} disabled={!canRedo} title="Ponów (Ctrl+Y)">
        <I d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />
      </Btn>
      <Btn onClick={onFit} title="Dopasuj widok do schematu">
        <I d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      </Btn>

      <div
        className="ml-auto truncate text-[13px] text-slate-500"
        title="Nazwa projektu – zmienisz ją w panelu po prawej"
      >
        {name}
      </div>

      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = '' // pozwala ponownie wczytać ten sam plik
          if (f && loadFromText(await f.text())) setTimeout(onFit, 50)
        }}
      />
    </header>
  )
}
