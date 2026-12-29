import type { Dispatch, ReactNode } from 'react'
import type { Check } from './audit'
import { ColorField, ContentFields, Contrast, OtherMode, SizeField } from './fields'
import {
  affectedBy,
  COMPONENTS,
  MODES,
  otherMode,
  pathTo,
  SIZES,
  sizesOf,
  SLOT_NAMES,
  slotsOf,
  TOKENS,
  viewOf,
  type Action,
  type Design,
  type Mode,
  type RuleId,
  type Slot,
  type TokenId,
} from './system'
import { find, neighbor, placeOf } from './tree'

export type Scope = 'token' | 'own'

interface Props {
  design: Design
  /** 지금 보고 고치는 모드 */
  mode: Mode
  /** 지금 모드의 검사 결과 */
  checks: Check[]
  issues: ReadonlySet<string>
  /** 다른 모드에서 대비가 부족한 요소 */
  otherIssues: string[]
  onMode: (mode: Mode) => void
  selected: string
  scope: Scope
  onScope: (scope: Scope) => void
  onSelect: (id: string) => void
  /** 바꾸려는 규칙. 함께 바뀔 요소를 화면에 표시한다. */
  onAim: (rule: RuleId | null) => void
  dispatch: Dispatch<Action>
  onFix: (action: Action) => void
  onRemove: () => void
}

export function Inspector({
  design,
  mode,
  checks,
  issues,
  otherIssues,
  onMode,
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
  const view = viewOf(design, mode)
  const path = pathTo(root, selected)
  const node = path[path.length - 1]
  const slots = Object.entries(slotsOf(node.type)) as [Slot, TokenId][]
  const checksHere = checks.filter((c) => c.id === node.id)
  return (
    <>
      <Summary mode={mode} issues={issues} selected={selected} onSelect={onSelect} />
      {otherIssues.length > 0 && (
        <OtherMode
          mode={otherMode(mode)}
          count={otherIssues.length}
          onGo={() => {
            onMode(otherMode(mode))
            onSelect(otherIssues[0])
          }}
        />
      )}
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

      <fieldset className="scope">
        <legend>바꿀 범위</legend>
        <label>
          <input type="radio" name="scope" checked={scope === 'token'} onChange={() => onScope('token')} />
          <span>규칙 전체</span>
        </label>
        <label>
          <input type="radio" name="scope" checked={scope === 'own'} onChange={() => onScope('own')} />
          <span>이 요소만</span>
        </label>
      </fieldset>

      {slots.map(([slot, token]) => {
        const own = view.overrides[node.id]?.[slot]
        const shared = scope === 'token' && !own
        return (
          <Rule
            key={slot}
            mode={mode}
            label={SLOT_NAMES[slot]}
            name={TOKENS[token].name}
            own={own !== undefined}
            shared={shared}
            count={affectedBy(view, token).length}
            onAim={(on) => onAim(on ? token : null)}
            onClear={() => dispatch({ type: 'clearOverride', mode, id: node.id, slot })}
          >
            <ColorField
              key={`${node.id}-${slot}-${mode}`}
              label={SLOT_NAMES[slot]}
              value={own ?? view.tokens[token]}
              onChange={(value) =>
                dispatch(
                  shared
                    ? { type: 'setToken', mode, token, value }
                    : { type: 'setOverride', mode, id: node.id, slot, value },
                )
              }
            />
          </Rule>
        )
      })}
      {checksHere.map((c) => (
        <Contrast key={c.kind} design={design} check={c} onAim={onAim} onFix={onFix} />
      ))}
      {sizesOf(node.type).map((size) => {
        const own = design.ownSizes[node.id]?.[size]
        const shared = scope === 'token' && own === undefined
        return (
          <Rule
            key={size}
            label={SIZES[size].label}
            name={SIZES[size].name}
            own={own !== undefined}
            shared={shared}
            count={affectedBy(view, size).length}
            onAim={(on) => onAim(on ? size : null)}
            onClear={() => dispatch({ type: 'clearOwnSize', id: node.id, size })}
          >
            <SizeField
              key={`${node.id}-${size}`}
              size={size}
              value={own ?? design.sizes[size]}
              onChange={(value) =>
                dispatch(
                  shared
                    ? { type: 'setSize', size, value }
                    : { type: 'setOwnSize', id: node.id, size, value },
                )
              }
            />
          </Rule>
        )
      })}
    </>
  )
}

/** 규칙 하나를 바꾸는 칸. 가리키는 동안 함께 바뀔 요소를 화면에 표시한다. */
function Rule({
  mode,
  label,
  name,
  own,
  shared,
  count,
  onAim,
  onClear,
  children,
}: {
  /** 색은 모드마다 따로 정한다. 크기는 두 모드가 함께 써서 비워 둔다. */
  mode?: Mode
  label: string
  /** 규칙 이름 */
  name: string
  /** 이 요소만 규칙에서 벗어나 있는지 */
  own: boolean
  /** 지금 바꾸면 규칙 전체가 바뀌는지 */
  shared: boolean
  count: number
  onAim: (on: boolean) => void
  onClear: () => void
  children: ReactNode
}) {
  const where = mode ? `${MODES[mode]}에서 ` : ''
  return (
    <section
      aria-label={name === label ? label : `${label}, ${name}`}
      onPointerEnter={() => onAim(shared)}
      onPointerLeave={() => onAim(false)}
      onFocus={() => onAim(shared)}
      onBlur={() => onAim(false)}
    >
      <h2>
        {label}
        <span>{own ? '이 요소에만 정한 값' : name}</span>
      </h2>
      {children}
      <p className="hint">
        {own ? (
          <>
            {where}이 요소만 규칙에서 벗어나 있어요.{' '}
            <button type="button" onClick={onClear}>
              ‘{name}’ 규칙으로 되돌리기
            </button>
          </>
        ) : shared ? (
          `바꾸면 ${where}요소 ${count}개가 함께 바뀌어요.`
        ) : (
          `${where}이 요소만 바뀌어요.`
        )}
      </p>
    </section>
  )
}

/** 다른 요소를 고르고 있어도 문제가 생기면 보이게 하고, 누를 때마다 다음 문제로 간다. */
function Summary({
  mode,
  issues,
  selected,
  onSelect,
}: {
  mode: Mode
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
        <p>{MODES[mode]}의 모든 글자가 읽기 쉬운 대비예요.</p>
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
