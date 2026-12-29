import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties } from 'react'

interface Look {
  className?: string
  style?: CSSProperties
}

/** 모양과 data-*는 바깥 요소에, 나머지는 안쪽 입력 요소에 준다. */
function split<T extends Look>({ className = '', style, ...rest }: T, name: string) {
  const root: Record<string, unknown> = { className: `${name} ${className}`, style }
  const inner: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(rest)) (key.startsWith('data-') ? root : inner)[key] = value
  return [root, inner] as const
}

/* 배치 */

export function Page({ className = '', ...props }: ComponentProps<'main'>) {
  return <main {...props} className={`page ${className}`} />
}

export function Card({ className = '', ...props }: ComponentProps<'div'>) {
  return <div {...props} className={`card ${className}`} />
}

export function Row({ className = '', ...props }: ComponentProps<'div'>) {
  return <div {...props} className={`row ${className}`} />
}

/* 버튼 */

interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary' | 'danger' | 'text'
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button type="button" {...props} className={`${variant}Button ${className}`} />
}

export function Anchor({ className = '', children, ...props }: ComponentProps<'a'>) {
  return (
    <a {...props} className={`anchor ${className}`}>
      {children}
    </a>
  )
}

/* 입력 */

export function Input({ className = '', ...props }: ComponentProps<'input'>) {
  return <input {...props} className={`input ${className}`} />
}

export function Textarea({ className = '', ...props }: ComponentProps<'textarea'>) {
  return <textarea {...props} className={`textarea ${className}`} />
}

export function SearchInput({ className = '', ...props }: ComponentProps<'input'>) {
  return <input {...props} type="search" className={`search ${className}`} />
}

export function PasswordInput({ className = '', ...props }: ComponentProps<'input'>) {
  return <input {...props} type="password" className={`password ${className}`} />
}

interface LabeledInputProps extends ComponentProps<'input'> {
  label: string
}

export function DateInput({ label, className = '', ...props }: LabeledInputProps) {
  return <input aria-label={label} {...props} type="date" className={`date ${className}`} />
}

export function FileInput({ label, className = '', ...props }: LabeledInputProps) {
  return <input aria-label={label} {...props} type="file" className={`file ${className}`} />
}

export function NumberInput({ label, disabled, ...props }: LabeledInputProps) {
  const [root, inner] = split(props, 'number')
  const input = useRef<HTMLInputElement>(null)
  const step = (direction: 1 | -1) => {
    if (direction > 0) input.current!.stepUp()
    else input.current!.stepDown()
    input.current!.dispatchEvent(new Event('input', { bubbles: true }))
  }
  return (
    <div {...root}>
      <button type="button" aria-label="줄이기" disabled={disabled} onClick={() => step(-1)}>
        −
      </button>
      <input min={0} aria-label={label} {...inner} ref={input} type="number" disabled={disabled} />
      <button type="button" aria-label="늘리기" disabled={disabled} onClick={() => step(1)}>
        +
      </button>
    </div>
  )
}

interface SelectProps extends ComponentProps<'select'> {
  label: string
  options: string[]
}

export function Select({ label, options, ...props }: SelectProps) {
  const [root, inner] = split(props, 'select')
  return (
    <div {...root}>
      <select aria-label={label} {...inner}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </div>
  )
}

interface ChoiceProps extends ComponentProps<'fieldset'> {
  label: string
  options: string[]
}

export function RadioGroup({ label, options, name, className = '', ...props }: ChoiceProps) {
  const id = useId()
  return (
    <fieldset {...props} className={`radio ${className}`}>
      <legend>{label}</legend>
      {options.map((option) => (
        <label key={option}>
          <input type="radio" name={name ?? id} value={option} />
          {option}
        </label>
      ))}
    </fieldset>
  )
}

export function Segmented({ label, options, name, className = '', ...props }: ChoiceProps) {
  const id = useId()
  return (
    <fieldset {...props} className={`segmented ${className}`}>
      <legend>{label}</legend>
      <div>
        {options.map((option, i) => (
          <label key={option}>
            <input type="radio" name={name ?? id} value={option} defaultChecked={i === 0} />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

interface RatingProps extends ComponentProps<'fieldset'> {
  label: string
  defaultValue?: number
}

export function Rating({ label, defaultValue = 0, name, className = '', ...props }: RatingProps) {
  const id = useId()
  const [value, setValue] = useState(defaultValue)
  return (
    <fieldset {...props} className={`rating ${className}`}>
      <legend>{label}</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n}>
          <input
            type="radio"
            name={name ?? id}
            value={n}
            aria-label={`${n}점`}
            checked={n === value}
            onChange={() => setValue(n)}
          />
          <span aria-hidden="true">{n <= value ? '★' : '☆'}</span>
        </label>
      ))}
    </fieldset>
  )
}

export function Checkbox({ children, ...props }: ComponentProps<'input'>) {
  const [root, inner] = split(props, 'checkbox')
  return (
    <label {...root}>
      <input {...inner} type="checkbox" />
      {children}
    </label>
  )
}

export function Switch({ children, ...props }: ComponentProps<'input'>) {
  const [root, inner] = split(props, 'switch')
  return (
    <label {...root}>
      {children}
      <input {...inner} type="checkbox" role="switch" />
    </label>
  )
}

export function Slider({ children, ...props }: ComponentProps<'input'>) {
  const [root, inner] = split(props, 'slider')
  return (
    <label {...root}>
      {children}
      <input {...inner} type="range" />
    </label>
  )
}

/* 글 */

export function Title({ className = '', children, ...props }: ComponentProps<'h2'>) {
  return (
    <h2 {...props} className={`title ${className}`}>
      {children}
    </h2>
  )
}

export function Body({ className = '', ...props }: ComponentProps<'p'>) {
  return <p {...props} className={`body ${className}`} />
}

export function Emphasis({ className = '', ...props }: ComponentProps<'p'>) {
  return <p {...props} className={`link ${className}`} />
}

export function Quote({ className = '', ...props }: ComponentProps<'blockquote'>) {
  return <blockquote {...props} className={`quote ${className}`} />
}

export function Code({ className = '', children, ...props }: ComponentProps<'pre'>) {
  return (
    <pre {...props} className={`code ${className}`}>
      <code>{children}</code>
    </pre>
  )
}

interface ItemsProps extends ComponentProps<'ul'> {
  items: string[]
}

export function List({ items, className = '', ...props }: ItemsProps) {
  return (
    <ul {...props} className={`list ${className}`}>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  )
}

/* 표시 */

export function Badge({ className = '', ...props }: ComponentProps<'span'>) {
  return <span {...props} className={`badge ${className}`} />
}

export function Tags({ items, className = '', ...props }: ItemsProps) {
  return (
    <ul {...props} className={`tags ${className}`}>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  )
}

interface LabeledProps extends ComponentProps<'div'> {
  label: string
}

/** 이름의 첫 글자를 보여준다. */
export function Avatar({ label, className = '', ...props }: LabeledProps) {
  return (
    <div {...props} role="img" aria-label={label} className={`avatar ${className}`}>
      {[...label.trim()][0]}
    </div>
  )
}

export function ImagePlaceholder({ label, className = '', ...props }: LabeledProps) {
  return (
    <div {...props} role="img" aria-label={label} className={`image ${className}`}>
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="1.75" />
        <path d="m4 18 5-4 3 2 4-4 5 5" />
      </svg>
      {label}
    </div>
  )
}

export function Divider({ className = '', ...props }: ComponentProps<'hr'>) {
  return <hr {...props} className={`divider ${className}`} />
}

interface TableProps extends ComponentProps<'table'> {
  /** 첫 줄은 제목 줄 */
  rows: string[][]
}

export function Table({ rows, className = '', ...props }: TableProps) {
  const [head = [], ...body] = rows
  return (
    <table {...props} className={`table ${className}`}>
      <thead>
        <tr>
          {head.map((cell, i) => (
            <th key={i} scope="col">
              {cell}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {body.map((row, i) => (
          <tr key={i}>
            {head.map((_, j) => (
              <td key={j}>{row[j]}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

interface StatProps extends LabeledProps {
  value: string
}

export function Stat({ label, value, className = '', ...props }: StatProps) {
  return (
    <div {...props} className={`stat ${className}`}>
      {label}
      <strong>{value}</strong>
    </div>
  )
}

/* 상태 */

interface AlertProps extends ComponentProps<'div'> {
  kind?: 'info' | 'success' | 'warning' | 'danger'
}

const MARKS = { info: 'i', success: '✓', warning: '!', danger: '×' }

export function Alert({ kind = 'info', children, className = '', ...props }: AlertProps) {
  return (
    <div role="status" {...props} className={`${kind}Alert ${className}`}>
      <span aria-hidden="true">{MARKS[kind]}</span>
      {children}
    </div>
  )
}

export function Progress({ label, value, className = '', ...props }: LabeledProps & { value: number }) {
  return (
    <div
      {...props}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className={`progress ${className}`}
    >
      <span>{label}</span>
      <span>{value}%</span>
      <div>
        <i style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

export function Spinner({ label, className = '', ...props }: LabeledProps) {
  return (
    <div role="status" {...props} className={`spinner ${className}`}>
      <i />
      {label}
    </div>
  )
}

export function Skeleton({ className = '', ...props }: ComponentProps<'div'>) {
  return <div aria-hidden="true" {...props} className={`skeleton ${className}`} />
}

/* 이동 */

interface NavProps extends ComponentProps<'nav'> {
  label: string
  /** 고른 항목을 알려 준다. */
  onPick?: (item: string) => void
}

export function Tabs({
  label,
  options,
  onPick,
  className = '',
  ...props
}: NavProps & {
  options: string[]
}) {
  const [current, setCurrent] = useState(options[0])
  return (
    <nav aria-label={label} {...props} className={`tabs ${className}`}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-current={option === current || undefined}
          onClick={() => {
            setCurrent(option)
            onPick?.(option)
          }}
        >
          {option}
        </button>
      ))}
    </nav>
  )
}

/** 마지막 항목은 지금 있는 곳이다. */
export function Breadcrumbs({
  label,
  items,
  onPick,
  className = '',
  ...props
}: NavProps & { items: string[] }) {
  return (
    <nav aria-label={label} {...props} className={`breadcrumbs ${className}`}>
      {items.map((item, i) =>
        i < items.length - 1 ? (
          <button key={i} type="button" onClick={() => onPick?.(item)}>
            {item}
          </button>
        ) : (
          <span key={i} aria-current="page">
            {item}
          </span>
        ),
      )}
    </nav>
  )
}

export function Pagination({ label, total, onPick, className = '', ...props }: NavProps & { total: number }) {
  const [page, setPage] = useState(1)
  const go = (n: number) => {
    setPage(n)
    onPick?.(String(n))
  }
  return (
    <nav aria-label={label} {...props} className={`pagination ${className}`}>
      <button type="button" aria-label="이전" disabled={page === 1} onClick={() => go(page - 1)}>
        ‹
      </button>
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
        <button key={n} type="button" aria-current={n === page ? 'page' : undefined} onClick={() => go(n)}>
          {n}
        </button>
      ))}
      <button type="button" aria-label="다음" disabled={page === total} onClick={() => go(page + 1)}>
        ›
      </button>
    </nav>
  )
}

interface StepsProps extends ComponentProps<'ol'> {
  items: string[]
  /** 1부터 센 지금 단계 */
  current: number
}

export function Steps({ items, current, className = '', ...props }: StepsProps) {
  return (
    <ol {...props} className={`steps ${className}`}>
      {items.map((item, i) => (
        <li
          key={i}
          data-done={i + 1 < current || undefined}
          aria-current={i + 1 === current ? 'step' : undefined}
        >
          <span aria-hidden="true">{i + 1 < current ? '✓' : i + 1}</span>
          {item}
        </li>
      ))}
    </ol>
  )
}

/* 펼침 */

export function Accordion({
  label,
  lines,
  className = '',
  ...props
}: ComponentProps<'details'> & { label: string; lines: string[] }) {
  return (
    <details {...props} className={`accordion ${className}`}>
      <summary>{label}</summary>
      {lines.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </details>
  )
}

interface MenuProps extends LabeledProps {
  items: string[]
  onPick?: (item: string) => void
}

export function Menu({ label, items, onPick, className = '', ...props }: MenuProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])
  const close = () => {
    setOpen(false)
    root.current?.querySelector('button')?.focus()
  }
  return (
    <div
      {...props}
      ref={root}
      className={`menu ${className}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) close()
      }}
    >
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {label}
      </button>
      {open && (
        <ul>
          {items.map((item, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => {
                  close()
                  onPick?.(item)
                }}
              >
                {item}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Tooltip({ label, tip, className = '', ...props }: LabeledProps & { tip: string }) {
  const id = useId()
  return (
    <div {...props} className={`tooltip ${className}`}>
      <button type="button" aria-describedby={id}>
        {label}
      </button>
      <span id={id} role="tooltip">
        {tip}
      </span>
    </div>
  )
}

export function Modal({ label, lines, className = '', ...props }: LabeledProps & { lines: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  return (
    <div {...props} className={`modal ${className}`}>
      <button type="button" onClick={() => dialog.current?.showModal()}>
        {label}
      </button>
      <dialog ref={dialog} aria-labelledby={id}>
        <h2 id={id}>{label}</h2>
        {lines.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
        <form method="dialog">
          <button>닫기</button>
        </form>
      </dialog>
    </div>
  )
}
