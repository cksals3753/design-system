import { useState, type Dispatch } from 'react'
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
  selected: string
  scope: Scope
  onScope: (scope: Scope) => void
  onSelect: (id: string) => void
  /** 바꾸려는 규칙. 함께 바뀔 요소를 화면에 표시한다. */
  onAim: (token: TokenId | null) => void
  dispatch: Dispatch<Action>
  onUndo: (() => void) | null
  onRedo: (() => void) | null
}

export function Inspector({
  design,
  selected,
  scope,
  onScope,
  onSelect,
  onAim,
  dispatch,
  onUndo,
  onRedo,
}: Props) {
  const { root } = design
  const path = pathTo(root, selected)
  const node = path[path.length - 1]
  const slots = Object.entries(slotsOf(node.type)) as [Slot, TokenId][]
  return (
    <aside className="inspector" aria-label="선택한 요소">
      <div className="history">
        <button type="button" className="box" disabled={!onUndo} onClick={() => onUndo?.()}>
          실행 취소
        </button>
        <button type="button" className="box" disabled={!onRedo} onClick={() => onRedo?.()}>
          다시 실행
        </button>
      </div>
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
    </aside>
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
