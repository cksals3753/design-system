import { useMemo, useState, type Dispatch } from 'react'
import { fixesFor, passes, type Check, type Source } from './audit'
import {
  affectedBy,
  COMPONENTS,
  parseHex,
  pathTo,
  SLOT_NAMES,
  slotsOf,
  TOKENS,
  type Action,
  type Design,
  type Slot,
  type TokenId,
} from './system'
import { find, neighbor, placeOf } from './tree'

export type Scope = 'token' | 'own'

interface Props {
  design: Design
  checks: Check[]
  issues: ReadonlySet<string>
  selected: string
  scope: Scope
  onScope: (scope: Scope) => void
  onSelect: (id: string) => void
  /** 바꾸려는 규칙. 함께 바뀔 요소를 화면에 표시한다. */
  onAim: (token: TokenId | null) => void
  dispatch: Dispatch<Action>
  onFix: (action: Action) => void
  onUndo: (() => void) | null
  onRedo: (() => void) | null
  /** 브라우저에 저장하지 못하고 있으면 false */
  saved: boolean
  /** 좁은 화면에서 패널을 펴 두었는지. 넓은 화면에서는 늘 펴져 있다. */
  open: boolean
  onToggle: () => void
  onExport: () => void
  onReset: (() => void) | null
}

export function Inspector({
  design,
  checks,
  issues,
  selected,
  scope,
  onScope,
  onSelect,
  onAim,
  dispatch,
  onFix,
  onUndo,
  onRedo,
  saved,
  open,
  onToggle,
  onExport,
  onReset,
}: Props) {
  const { root } = design
  const path = pathTo(root, selected)
  const node = path[path.length - 1]
  const slots = Object.entries(slotsOf(node.type)) as [Slot, TokenId][]
  return (
    <aside className="inspector" aria-label="선택한 요소" data-open={open || undefined}>
      <button
        type="button"
        className="panel-bar"
        aria-expanded={open}
        aria-controls="panel-body"
        onClick={onToggle}
      >
        <b>{COMPONENTS[node.type].name}</b>
        {issues.size > 0 && <span className="count">대비 부족 {issues.size}곳</span>}
        <span className="toggle" aria-hidden="true">
          {open ? '접기' : '펴기'}
        </span>
      </button>
      <div id="panel-body" className="panel-body">
        <div className="history">
          <button type="button" className="box" disabled={!onUndo} onClick={() => onUndo?.()}>
            실행 취소
          </button>
          <button type="button" className="box" disabled={!onRedo} onClick={() => onRedo?.()}>
            다시 실행
          </button>
          <button type="button" className="box" onClick={onExport}>
            코드 내보내기
          </button>
          <button type="button" className="box" disabled={!onReset} onClick={() => onReset?.()}>
            처음 상태로
          </button>
        </div>
        <p className="saved" data-failed={!saved || undefined} role="status">
          {saved
            ? '바꾼 내용은 이 브라우저에 저장돼요.'
            : '저장하지 못했어요. 창을 닫으면 바꾼 내용이 사라져요.'}
        </p>
        <Summary issues={issues} selected={selected} onSelect={onSelect} />
        <nav aria-label="요소 위치">
          {path.slice(0, -1).map((n) => (
            <button key={n.id} type="button" onClick={() => onSelect(n.id)}>
              {COMPONENTS[n.type].name}
            </button>
          ))}
        </nav>
        <h1>{COMPONENTS[node.type].name}</h1>

        {node !== root && <Order design={design} id={node.id} dispatch={dispatch} />}

        {slots.length === 0 ? (
          <p className="hint">배치만 맡는 요소라 색 규칙이 없어요.</p>
        ) : (
          <>
            <fieldset className="scope">
              <legend>바꿀 범위</legend>
              <label>
                <input
                  type="radio"
                  name="scope"
                  checked={scope === 'token'}
                  onChange={() => onScope('token')}
                />
                <span>규칙 전체</span>
              </label>
              <label>
                <input type="radio" name="scope" checked={scope === 'own'} onChange={() => onScope('own')} />
                <span>이 요소만</span>
              </label>
            </fieldset>

            {slots.map(([slot, token]) => {
              const own = design.overrides[node.id]?.[slot]
              const editsToken = scope === 'token' && !own
              const count = affectedBy(root, design.overrides, token).length
              return (
                <section
                  key={slot}
                  aria-label={SLOT_NAMES[slot]}
                  onPointerEnter={() => onAim(editsToken ? token : null)}
                  onPointerLeave={() => onAim(null)}
                  onFocus={() => onAim(editsToken ? token : null)}
                  onBlur={() => onAim(null)}
                >
                  <h2>
                    {SLOT_NAMES[slot]}
                    <span>{own ? '직접 입힌 색' : TOKENS[token].name}</span>
                  </h2>
                  <ColorField
                    key={`${node.id}-${slot}`}
                    label={SLOT_NAMES[slot]}
                    value={own ?? design.tokens[token]}
                    onChange={(value) =>
                      dispatch(
                        editsToken
                          ? { type: 'setToken', token, value }
                          : { type: 'setOverride', id: node.id, slot, value },
                      )
                    }
                  />
                  {own ? (
                    <p className="hint">
                      이 요소만 규칙에서 벗어나 있어요.{' '}
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'clearOverride', id: node.id, slot })}
                      >
                        ‘{TOKENS[token].name}’ 규칙으로 되돌리기
                      </button>
                    </p>
                  ) : (
                    <p className="hint">
                      {editsToken ? `바꾸면 요소 ${count}개가 함께 바뀌어요.` : '이 요소의 색만 바뀌어요.'}
                    </p>
                  )}
                </section>
              )
            })}
          </>
        )}
        {checks
          .filter((c) => c.id === node.id)
          .map((c) => (
            <Contrast key={c.kind} design={design} check={c} onAim={onAim} onFix={onFix} />
          ))}
      </div>
    </aside>
  )
}

/** 다른 요소를 고르고 있어도 문제가 생기면 보이게 하고, 누를 때마다 다음 문제로 간다. */
function Summary({
  issues,
  selected,
  onSelect,
}: {
  issues: ReadonlySet<string>
  selected: string
  onSelect: (id: string) => void
}) {
  const ids = [...issues]
  const next = ids[(ids.indexOf(selected) + 1) % ids.length]
  return (
    <div className="summary" role="status">
      {next ? (
        <button type="button" className="box" onClick={() => onSelect(next)}>
          대비 부족 {ids.length}곳 보기
        </button>
      ) : (
        <p>모든 글자가 읽기 쉬운 대비예요.</p>
      )}
    </div>
  )
}

/** 4.499를 4.5로 올려 통과처럼 보이지 않게 내림한다. */
const show = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2)

const nameOf = (s: Source) => (s.token ? `‘${TOKENS[s.token].name}’ 규칙` : `이 ${SLOT_NAMES[s.slot]} 색`)

function Contrast({
  design,
  check,
  onAim,
  onFix,
}: {
  design: Design
  check: Check
  onAim: (token: TokenId | null) => void
  onFix: (action: Action) => void
}) {
  const ok = passes(check)
  const fixes = useMemo(() => (ok ? [] : fixesFor(design, check)), [design, check, ok])
  return (
    <section className="contrast" aria-label={check.kind === 'text' ? '글자 대비' : '테두리 대비'}>
      <h2>
        {check.kind === 'text' ? '글자 대비' : '테두리 대비'}
        <span data-ok={ok}>
          {show(check.ratio)} · {ok ? '통과' : '부족'}
        </span>
      </h2>
      <p className="hint">
        {ok
          ? `기준 ${check.need} 이상이에요.`
          : check.kind === 'text'
            ? `배경과 비슷해서 읽기 어려워요. ${check.need} 이상이어야 해요.`
            : `입력칸이 어디인지 알아보기 어려워요. ${check.need} 이상이어야 해요.`}
      </p>
      {!ok && !fixes.length && (
        <p className="hint">한 가지 색만 바꿔서는 모든 곳이 통과하지 못해요. 두 색을 함께 바꿔 보세요.</p>
      )}
      {fixes.map(({ source, value, action }) => {
        const count = source.token ? affectedBy(design.root, design.overrides, source.token).length : 1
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

/** 끌기 어려운 사람도 같은 일을 할 수 있게 한 자리씩 옮기는 버튼 */
function Order({ design, id, dispatch }: { design: Design; id: string; dispatch: Dispatch<Action> }) {
  const place = placeOf(design.root, id)!
  const parent = find(design.root, place.parent)!
  const button = (step: 1 | -1, label: string, key: string) => {
    const to = neighbor(design.root, id, step)
    return (
      <button
        type="button"
        className="box"
        title={`${label} (${key})`}
        disabled={!to}
        onClick={() => to && dispatch({ type: 'move', id, to })}
      >
        {label}
      </button>
    )
  }
  return (
    <div className="order">
      <p role="status">
        {COMPONENTS[parent.type].name} 안 {parent.children!.length}개 중 {place.index + 1}번째
      </p>
      {button(-1, '앞으로', 'Alt+↑')}
      {button(1, '뒤로', 'Alt+↓')}
    </div>
  )
}

function ColorField({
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
