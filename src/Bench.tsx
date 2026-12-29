import { useMemo, useState, type Dispatch } from 'react'
import { audit } from './audit'
import { CATALOG } from './catalog'
import { Element } from './Element'
import { usage } from './exportCode'
import { ColorField, ContentFields, Contrast, SizeField } from './fields'
import { Palette } from './Palette'
import { onCard, SPECIMENS, type SpecimenType } from './specimen'
import {
  affectedBy,
  COMPONENTS,
  SIZES,
  sizesOf,
  SLOT_NAMES,
  slotsOf,
  TOKENS,
  variablesOf,
  type Action,
  type Content,
  type Design,
  type Node,
  type RuleId,
  type Slot,
  type TokenId,
} from './system'

const TYPES = Object.keys(SPECIMENS) as SpecimenType[]

/** 요소 하나만 놓고 실제로 누르고 입력해 보는 화면 */
export function Bench({
  node,
  design,
  onPick,
}: {
  node: Node
  design: Design
  onPick: (type: SpecimenType) => void
}) {
  return (
    <main className="bench" aria-label="요소 하나씩 써보기">
      <Palette types={TYPES} label="써볼 요소" current={node.type as SpecimenType} onPick={onPick} />
      {/* 요소나 선택지가 바뀌면 이전에 고른 값을 버린다. */}
      <Stage key={JSON.stringify([node.type, node.options, node.value])} node={node} design={design} />
    </main>
  )
}

/** 입력 요소가 바뀌었을 때 보여 줄 말 */
function describe(input: HTMLInputElement): string | null {
  if (input.role === 'switch') return input.checked ? '켰어요.' : '껐어요.'
  if (input.type === 'checkbox') return input.checked ? '선택했어요.' : '선택을 풀었어요.'
  if (!input.value) return null
  if (input.type === 'password') return `${input.value.length}자를 입력했어요.`
  if (input.type === 'file') return `고른 파일: ${input.files?.[0]?.name}`
  return `지금 값: ${input.value}`
}

function Stage({ node, design }: { node: Node; design: Design }) {
  const { group } = CATALOG[node.type]
  const [clicks, setClicks] = useState(0)
  const [value, setValue] = useState<string | null>(null)
  const still = group === '글' || group === '표시' || group === '상태'
  const guide = still ? '설정에서 색과 내용을 바꿔 보세요.' : '직접 써 보세요.'
  const result = group === '버튼' && clicks ? `${clicks}번 눌렀어요.` : value
  return (
    <>
      <div className="page" style={{ ...variablesOf(design), background: 'var(--color-surface)' }}>
        <div
          className="specimen"
          onClick={(e) => {
            const target = (e.target as HTMLElement).closest('button, a, summary')
            if (!target) return
            if (target.tagName === 'A') e.preventDefault()
            setClicks((n) => n + 1)
            if (group !== '입력') setValue(`누른 곳: ${target.ariaLabel ?? target.textContent}`)
          }}
          onChange={(e) => setValue(describe(e.target as unknown as HTMLInputElement))}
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
            <Reach design={design} rule={token} />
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
            <Reach design={design} rule={size} />
          </p>
        </section>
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

function Reach({ design, rule }: { design: Design; rule: RuleId }) {
  const count = affectedBy(design, rule).length
  return count
    ? `내 화면에서 이 규칙을 쓰는 요소 ${count}개도 함께 바뀌어요.`
    : '내 화면에는 이 규칙을 쓰는 요소가 아직 없어요.'
}
