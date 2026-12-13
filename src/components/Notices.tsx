/** Krótkie komunikaty (np. „brak wolnych portów”) wyświetlane u dołu ekranu. */
import { useProjectStore } from '../store/useProjectStore'

export function Notices() {
  const notices = useProjectStore((s) => s.notices)
  const dismiss = useProjectStore((s) => s.dismiss)
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
      {notices.map((n) => (
        <button
          key={n.id}
          onClick={() => dismiss(n.id)}
          className={`pointer-events-auto rounded-lg px-4 py-2 text-[13px] font-medium shadow-lg ${
            n.kind === 'error' ? 'bg-red-600 text-white' : 'bg-slate-800 text-white'
          }`}
        >
          {n.text}
        </button>
      ))}
    </div>
  )
}
