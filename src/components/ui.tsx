import type { ReactNode } from 'react'

export function Card({ title, sub, controls, children, className }: {
  title: ReactNode; sub?: ReactNode; controls?: ReactNode; children: ReactNode; className?: string
}) {
  return (
    <section className={`card ${className ?? ''}`}>
      <div className="card-head">
        <div>
          <h2>{title}</h2>
          {sub && <p className="sub">{sub}</p>}
        </div>
        {controls && <div className="controls">{controls}</div>}
      </div>
      {children}
    </section>
  )
}

export function Seg<T extends string>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label?: string
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function AlertIcon() {
  return (
    <svg className="ico" viewBox="0 0 24 24" aria-hidden>
      <path d="M12 3 2 21h20L12 3Z" fill="var(--warning)" />
      <path d="M12 10v5M12 18v.01" stroke="#0b0b0b" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function TT({ title, rows }: { title: ReactNode; rows: { k: ReactNode; v: ReactNode; sw?: string; swClass?: string }[] }) {
  return (
    <div className="tt">
      <div className="tt-title">{title}</div>
      {rows.map((r, i) => (
        <div className="row" key={i}>
          <span className="k">
            {r.sw && <span className={`sw ${r.swClass ?? ''}`} style={{ background: r.sw, borderColor: r.sw }} />}
            {r.k}
          </span>
          <span className="v">{r.v}</span>
        </div>
      ))}
    </div>
  )
}

/** Termo técnico com explicação curta no hover e no foco. */
export function Termo({ children, explica }: { children: ReactNode; explica: string }) {
  return <abbr className="termo" title={explica} tabIndex={0}>{children}</abbr>
}
