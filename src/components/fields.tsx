/**
 * Pola formularzy panelu właściwości.
 *
 * Pola tekstowe zapisują zmianę dopiero po opuszczeniu pola (lub Enter),
 * dzięki czemu wpisanie nazwy to jeden krok w historii cofania,
 * a nie osobny krok dla każdej litery.
 */
import { useState, type ReactNode } from 'react'

/**
 * Lokalna kopia wartości pola, która nadąża za zmianą z zewnątrz
 * (np. po „Cofnij”). Synchronizacja odbywa się podczas renderowania,
 * bez dodatkowego efektu.
 */
function useDraft<T>(value: T) {
  const [draft, setDraft] = useState(value)
  const [source, setSource] = useState(value)
  if (value !== source) {
    setSource(value)
    setDraft(value)
  }
  return [draft, setDraft] as const
}

export function Label({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="mb-1 flex items-baseline justify-between text-[11px] font-medium text-slate-500">
      <span>{children}</span>
      {hint && <span className="font-normal text-slate-400">{hint}</span>}
    </span>
  )
}

const inputCls =
  'w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20'

export function TextField(props: {
  label: string
  value: string
  onCommit: (v: string) => void
  placeholder?: string
  multiline?: boolean
  required?: boolean
}) {
  const [v, setV] = useDraft(props.value)

  const commit = () => {
    const t = v.trim()
    if (props.required && !t) {
      setV(props.value) // pusta wartość niedozwolona – przywracamy poprzednią
      return
    }
    if (t !== props.value) props.onCommit(t)
  }

  return (
    <label className="block">
      <Label>{props.label}</Label>
      {props.multiline ? (
        <textarea
          className={`${inputCls} min-h-[64px] resize-y`}
          value={v}
          placeholder={props.placeholder}
          onChange={(e) => setV(e.target.value)}
          onBlur={commit}
        />
      ) : (
        <input
          className={inputCls}
          value={v}
          placeholder={props.placeholder}
          onChange={(e) => setV(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
            if (e.key === 'Escape') {
              setV(props.value)
              ;(e.target as HTMLInputElement).blur()
            }
          }}
        />
      )}
    </label>
  )
}

export function NumberField(props: {
  label: string
  value: number
  min: number
  max: number
  hint?: string
  onCommit: (v: number) => void
}) {
  const [v, setV] = useDraft(String(props.value))

  const commit = () => {
    const n = Math.round(Number(v))
    if (!Number.isFinite(n) || n < props.min || n > props.max) {
      setV(String(props.value))
      return
    }
    if (n !== props.value) props.onCommit(n)
  }

  return (
    <label className="block">
      <Label hint={props.hint}>{props.label}</Label>
      <input
        type="number"
        className={inputCls}
        value={v}
        min={props.min}
        max={props.max}
        onChange={(e) => setV(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
    </label>
  )
}

export function SelectField<T extends string | number>(props: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <label className="block">
      <Label>{props.label}</Label>
      <select
        className={inputCls}
        value={String(props.value)}
        onChange={(e) => {
          const opt = props.options.find((o) => String(o.value) === e.target.value)
          if (opt) props.onChange(opt.value)
        }}
      >
        {props.options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="border-b border-slate-100 px-4 py-4 last:border-b-0">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{title}</h3>
        {action}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  )
}
