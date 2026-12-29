import type { Dispatch } from 'react'
import type { Check } from '../../utils/audit'
import {
  affectedBy,
  COMPONENTS,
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
} from '../../utils/system'
import { ColorField } from '../fields/ColorField'
import { ContentFields } from '../fields/ContentFields'
import { Contrast } from '../fields/Contrast'
import { DimensionFields } from '../fields/DimensionFields'
import { OtherMode } from '../fields/OtherMode'
import { SizeField } from '../fields/SizeField'
import { Order } from './Order'
import { Rule } from './Rule'
import { Summary } from './Summary'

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
      <DimensionFields
        key={`${node.id}-dimensions`}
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
