import { useMemo, useState, type Dispatch } from 'react'
import { audit } from './audit'
import { Element } from './Element'
import { usage } from './exportCode'
import { ColorField, ContentFields, Contrast } from './fields'
import { onCard, SPECIMENS, type SpecimenType } from './specimen'
import {
  affectedBy,
  COMPONENTS,
  SLOT_NAMES,
  slotsOf,
  TOKENS,
  variablesOf,
  type Action,
  type Content,
  type Design,
  type Node,
  type Slot,
  type TokenId,
  type Tokens,
} from './system'

const TYPES = Object.keys(SPECIMENS) as SpecimenType[]

/** 요소 하나만 놓고 실제로 누르고 입력해 보는 화면 */
export function Bench({
  node,
  tokens,
  onPick,
}: {
  node: Node
  tokens: Tokens
  onPick: (type: SpecimenType) => void
}) {
  return (
    <main className="bench" aria-label="요소 하나씩 써보기">
      <div className="picker" role="group" aria-label="써볼 요소">
        {TYPES.map((type) => (
          <button
            key={type}
            type="button"
            className="plain"
            aria-pressed={type === node.type}
            onClick={() => onPick(type)}
          >
            {COMPONENTS[type].name}
          </button>
        ))}
      </div>
      {/* 요소나 선택지가 바뀌면 이전에 고른 값을 버린다. */}
      <Stage key={`${node.type}\n${node.options?.join('\n')}`} node={node} tokens={tokens} />
    </main>
  )
}

function Stage({ node, tokens }: { node: Node; tokens: Tokens }) {
  const isButton = node.type === 'primaryButton' || node.type === 'secondaryButton'
  const [clicks, setClicks] = useState(0)
  const [value, setValue] = useState<string | null>(null)
  const guide = isButton ? '버튼을 눌러 보세요.' : '직접 써 보세요.'
  const result = isButton ? clicks > 0 && `${clicks}번 눌렀어요.` : value
  return (
    <>
      <div className="page" style={{ ...variablesOf(tokens), background: 'var(--color-surface)' }}>
        <div
          className="specimen"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('button')) setClicks((n) => n + 1)
          }}
          onChange={(e) => {
            const t = e.target as unknown as HTMLInputElement
            if (t.type === 'checkbox') setValue(t.checked ? '선택했어요.' : '선택을 풀었어요.')
            else setValue(t.value ? `지금 값: ${t.value}` : null)
          }}
        >
          <Element node={node} live />
        </div>
      </div>
      <p className="readout" role="status">
        {node.disabled ? '비활성 상태라 쓸 수 없어요.' : result || guide}
      </p>
    </>
  )
}

/** 써 보는 요소의 내용과, 그 요소가 따르는 색 규칙을 바꾼다. */
export function BenchSettings({
  design,
  node,
  onContent,
  onAdd,
  dispatch,
  onFix,
}: {
  design: Design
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
  const checks = useMemo(
    () => audit({ ...design, root: roots[0] }).filter((c) => c.id === node.id),
    [design, roots, node.id],
  )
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
      {(Object.entries(slotsOf(node.type)) as [Slot, TokenId][]).map(([slot, token]) => (
        <section key={slot} aria-label={SLOT_NAMES[slot]}>
          <h2>
            {SLOT_NAMES[slot]}
            <span>{TOKENS[token].name}</span>
          </h2>
          <ColorField
            key={`${node.type}-${slot}`}
            label={SLOT_NAMES[slot]}
            value={design.tokens[token]}
            onChange={(value) => dispatch({ type: 'setToken', token, value })}
          />
          <p className="hint">
            내 화면에서 이 규칙을 쓰는 요소 {affectedBy(design.root, design.overrides, token).length}개도 함께
            바뀌어요.
          </p>
        </section>
      ))}
      {checks.map((c) => (
        <Contrast key={c.kind} design={design} roots={roots} check={c} onAim={() => {}} onFix={onFix} />
      ))}
      <ContentFields key={node.type} node={node} onChange={onContent} />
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
