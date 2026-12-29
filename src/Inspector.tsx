import type { Dispatch } from 'react'
import type { Check } from './audit'
import { ColorField, ContentFields, Contrast } from './fields'
import {
  affectedBy,
  COMPONENTS,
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
  onRemove: () => void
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
  onRemove,
}: Props) {
  const { root } = design
  const path = pathTo(root, selected)
  const node = path[path.length - 1]
  const slots = Object.entries(slotsOf(node.type)) as [Slot, TokenId][]
  return (
    <>
      <Summary issues={issues} selected={selected} onSelect={onSelect} />
      <div className="where">
        <nav aria-label="요소 위치">
          {path.slice(0, -1).map((n) => (
            <button key={n.id} type="button" onClick={() => onSelect(n.id)}>
              {COMPONENTS[n.type].name}
            </button>
          ))}
        </nav>
        {node !== root && (
          <button type="button" title="지우기 (Delete)" onClick={onRemove}>
            지우기
          </button>
        )}
      </div>
      <h1>{COMPONENTS[node.type].name}</h1>

      {node !== root && <Order design={design} id={node.id} dispatch={dispatch} />}

      <ContentFields
        key={node.id}
        node={node}
        onChange={(content) => dispatch({ type: 'edit', id: node.id, content })}
      />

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
    </>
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
