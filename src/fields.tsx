import { useMemo, useState, type ChangeEvent } from 'react'
import { fixesFor, passes, type Check, type Source } from './audit'
import { CATALOG } from './catalog'
import { parseOptions } from './specimen'
import {
  affectedBy,
  MODES,
  parseHex,
  SIZES,
  SLOT_NAMES,
  TOKENS,
  viewOf,
  type Action,
  type Content,
  type Design,
  type Mode,
  type Node,
  type RuleId,
  type SizeId,
} from './system'

const KINDS: Record<Check['kind'], { title: string; problem: string }> = {
  text: { title: '글자 대비', problem: '배경과 비슷해서 읽기 어려워요.' },
  edge: { title: '테두리 대비', problem: '입력칸이 어디인지 알아보기 어려워요.' },
  accent: { title: '강조 색 대비', problem: '배경과 비슷해서 무엇을 골랐는지 알아보기 어려워요.' },
}

/** 4.499를 4.5로 올려 통과처럼 보이지 않게 내림한다. */
const show = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2)

const nameOf = (s: Source) => (s.token ? `‘${TOKENS[s.token].name}’ 규칙` : `이 ${SLOT_NAMES[s.slot]} 색`)

export function Contrast({
  design,
  roots,
  check,
  onAim,
  onFix,
}: {
  design: Design
  /** 고친 뒤에도 통과해야 하는 화면. 없으면 만드는 화면만 본다. */
  roots?: Node[]
  check: Check
  onAim: (rule: RuleId | null) => void
  onFix: (action: Action) => void
}) {
  const ok = passes(check)
  const { title, problem } = KINDS[check.kind]
  const fixes = useMemo(() => (ok ? [] : fixesFor(design, check, roots)), [design, check, ok, roots])
  return (
    <section className="contrast" aria-label={title}>
      <h2>
        {title}
        <span data-ok={ok}>
          {show(check.ratio)} · {ok ? '통과' : '부족'}
        </span>
      </h2>
      <p className="hint">
        {ok ? `기준 ${check.need} 이상이에요.` : `${problem} ${check.need} 이상이어야 해요.`}
      </p>
      {!ok && !fixes.length && (
        <p className="hint">한 가지 색만 바꿔서는 모든 곳이 통과하지 못해요. 두 색을 함께 바꿔 보세요.</p>
      )}
      {fixes.map(({ source, value, action }) => {
        const count = source.token ? affectedBy(viewOf(design, check.mode), source.token).length : 1
        return (
          <button
            key={source.slot + source.id}
            type="button"
            className="fix"
            onClick={() => {
              onAim(null)
              onFix(action)
            }}
            onPointerEnter={() => onAim(source.token)}
            onPointerLeave={() => onAim(null)}
            onFocus={() => onAim(source.token)}
            onBlur={() => onAim(null)}
          >
            <i style={{ background: source.value }} />
            <i style={{ background: value }} />
            <span>
              {nameOf(source)}을 {value}로 바꾸기
              <small>{source.token ? `요소 ${count}개가 함께 바뀌어요` : '이 요소만 바뀌어요'}</small>
            </span>
          </button>
        )
      })}
    </section>
  )
}

/** 보고 있지 않은 모드의 문제를 알리고, 누르면 그 모드로 간다. */
export function OtherMode({ mode, count, onGo }: { mode: Mode; count: number; onGo: () => void }) {
  return (
    <button type="button" className="box other-mode" onClick={onGo}>
      {MODES[mode]}에서 대비 부족 {count}곳 보기
    </button>
  )
}

export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  // 입력하는 동안에만 쓰던 글자를 붙잡아 두고, 끝나면 실제 값으로 돌아간다.
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <div className="color">
      <input
        type="color"
        aria-label={`${label} 색 고르기`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        type="text"
        aria-label={`${label} 색 코드`}
        aria-invalid={draft !== null && !parseHex(draft)}
        spellCheck={false}
        maxLength={7}
        value={draft ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setDraft(e.target.value)
          const hex = parseHex(e.target.value)
          // 세 자리는 여섯 자리를 치는 중일 수 있어서 입력을 마칠 때 반영한다.
          if (hex && e.target.value.replace('#', '').trim().length === 6) onChange(hex)
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={() => {
          const hex = draft && parseHex(draft)
          if (hex && hex !== value) onChange(hex)
          setDraft(null)
        }}
      />
    </div>
  )
}

/** 끌어서 대강 맞추고, 숫자로 정확히 정한다. */
export function SizeField({
  size,
  value,
  onChange,
}: {
  size: SizeId
  value: number
  onChange: (v: number) => void
}) {
  const { name, min, max } = SIZES[size]
  const [draft, setDraft] = useState<string | null>(null)
  const parse = (text: string) => {
    const n = Number(text)
    return text.trim() && Number.isInteger(n) && n >= min && n <= max ? n : null
  }
  return (
    <div className="size">
      <input
        type="range"
        aria-label={`${name} 조절`}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <input
        type="text"
        inputMode="numeric"
        aria-label={`${name} 숫자, ${min}부터 ${max}까지`}
        aria-invalid={draft !== null && parse(draft) === null}
        value={draft ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setDraft(e.target.value)
          const n = parse(e.target.value)
          if (n !== null) onChange(n)
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={() => setDraft(null)}
      />
      <span aria-hidden="true">px</span>
    </div>
  )
}

/** 요소마다 고칠 수 있는 내용. 구분선이나 담기만 하는 요소는 없다. */
export function ContentFields({ node, onChange }: { node: Node; onChange: (content: Content) => void }) {
  const { text, list, number, disables } = CATALOG[node.type]
  if (!text && !list && !number) return null
  return (
    <section className="settings" aria-label="내용">
      <h2>내용</h2>
      {text && (
        <label>
          글자
          <input type="text" value={node.text ?? ''} onChange={(e) => onChange({ text: e.target.value })} />
        </label>
      )}
      {list && (
        <Draft
          label={list.label}
          rows={list.as === 'one' ? 2 : 4}
          value={(node.options ?? []).join('\n')}
          onChange={(v) => onChange({ options: parseOptions(node.type, v) })}
        />
      )}
      {number && (
        <Draft
          label={number.label}
          value={String(node.value ?? 0)}
          onChange={(v) => {
            const n = Number(v)
            if (v.trim() && Number.isInteger(n) && n >= number.min && n <= number.max) onChange({ value: n })
          }}
        />
      )}
      {disables && (
        <label className="check">
          <input
            type="checkbox"
            checked={!!node.disabled}
            onChange={(e) => onChange({ disabled: e.target.checked || undefined })}
          />
          비활성
        </label>
      )}
    </section>
  )
}

/** 치는 중의 빈 줄이나 지운 숫자는 아직 내용이 아니지만 입력칸에는 남아 있어야 한다. */
function Draft({
  label,
  rows,
  value,
  onChange,
}: {
  label: string
  /** 있으면 여러 줄 입력 */
  rows?: number
  value: string
  onChange: (value: string) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const props = {
    value: draft ?? value,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setDraft(e.target.value)
      onChange(e.target.value)
    },
    onBlur: () => setDraft(null),
  }
  return (
    <label>
      {label}
      {rows ? <textarea rows={rows} {...props} /> : <input type="text" inputMode="numeric" {...props} />}
    </label>
  )
}
