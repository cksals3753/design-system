import { useMemo, useState, type Dispatch } from 'react'
import { audit, passes } from '../../utils/audit'
import { usage } from '../../utils/exportCode'
import { onCard } from '../../data/specimen'
import {
  affectedBy,
  COMPONENTS,
  MODES,
  otherMode,
  SIZES,
  sizesOf,
  SLOT_NAMES,
  slotsOf,
  TOKENS,
  viewOf,
  type Action,
  type Content,
  type Design,
  type Mode,
  type Node,
  type RuleId,
  type Slot,
  type TokenId,
  type View,
} from '../../utils/system'
import { ColorField } from '../fields/ColorField'
import { ContentFields } from '../fields/ContentFields'
import { Contrast } from '../fields/Contrast'
import { DimensionFields } from '../fields/DimensionFields'
import { OtherMode } from '../fields/OtherMode'
import { SizeField } from '../fields/SizeField'

/** 써 보는 요소의 내용과, 그 요소가 따르는 색 규칙을 바꾼다. */
export function BenchSettings({
  design,
  mode,
  onMode,
  node,
  onContent,
  onAdd,
  dispatch,
  onFix,
}: {
  design: Design
  mode: Mode
  onMode: (mode: Mode) => void
  node: Node
  onContent: (content: Content) => void
  /** 지금 모습 그대로 만드는 화면에 넣는다. */
  onAdd: () => void
  dispatch: Dispatch<Action>
  onFix: (action: Action) => void
}) {
  const [copied, setCopied] = useState<{ code: string; ok: boolean } | null>(null)
  const code = usage(node)
  // 제안한 색은 이 요소와 만드는 화면 양쪽에서 통과해야 한다.
  const roots = useMemo(() => [onCard(node), design.root], [node, design.root])
  const view = viewOf(design, mode)
  const [checks, others] = useMemo(
    () =>
      [mode, otherMode(mode)].map((m) =>
        audit({ ...viewOf(design, m), root: roots[0] }).filter((c) => c.id === node.id),
      ),
    [design, mode, roots, node.id],
  )
  const failing = others.filter((c) => !passes(c)).length
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied({ code, ok: true })
    } catch {
      setCopied({ code, ok: false })
    }
  }
  return (
    <>
      <h1>{COMPONENTS[node.type].name}</h1>
      <button type="button" className="box add" onClick={onAdd}>
        내 화면에 넣기
      </button>
      {failing > 0 && (
        <OtherMode mode={otherMode(mode)} count={failing} onGo={() => onMode(otherMode(mode))} />
      )}
      {(Object.entries(slotsOf(node.type)) as [Slot, TokenId][]).map(([slot, token]) => (
        <section key={slot} aria-label={SLOT_NAMES[slot]}>
          <h2>
            {SLOT_NAMES[slot]}
            <span>{TOKENS[token].name}</span>
          </h2>
          <ColorField
            key={`${node.type}-${slot}-${mode}`}
            label={SLOT_NAMES[slot]}
            value={view.tokens[token]}
            onChange={(value) => dispatch({ type: 'setToken', mode, token, value })}
          />
          <p className="hint">
            <Reach view={view} rule={token} where={`${MODES[mode]}의 `} />
          </p>
        </section>
      ))}
      {checks.map((c) => (
        <Contrast key={c.kind} design={design} roots={roots} check={c} onAim={() => {}} onFix={onFix} />
      ))}
      {sizesOf(node.type).map((size) => (
        <section key={size} aria-label={SIZES[size].name}>
          <h2>
            {SIZES[size].label}
            <span>{SIZES[size].name}</span>
          </h2>
          <SizeField
            key={`${node.type}-${size}`}
            size={size}
            value={design.sizes[size]}
            onChange={(value) => dispatch({ type: 'setSize', size, value })}
          />
          <p className="hint">
            <Reach view={view} rule={size} />
          </p>
        </section>
      ))}
      <ContentFields key={node.type} node={node} onChange={onContent} />
      <DimensionFields key={`${node.type}-dimensions`} node={node} onChange={onContent} />
      <section aria-label="코드">
        <h2>
          코드
          <button type="button" onClick={() => void copy()}>
            {copied?.code === code ? (copied.ok ? '복사했어요' : '복사하지 못했어요') : '복사'}
          </button>
        </h2>
        <pre className="usage">
          <code>{code}</code>
        </pre>
        <p className="hint">‘코드 내보내기’로 받은 components.tsx에서 가져다 써요.</p>
      </section>
    </>
  )
}

function Reach({ view, rule, where = '' }: { view: View; rule: RuleId; where?: string }) {
  const count = affectedBy(view, rule).length
  return count
    ? `${where}내 화면에서 이 규칙을 쓰는 요소 ${count}개도 함께 바뀌어요.`
    : '내 화면에는 이 규칙을 쓰는 요소가 아직 없어요.'
}
