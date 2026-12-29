import { useState } from 'react'
import { CATALOG } from '../../data/catalog'
import { Element } from '../common/Element'
import { variablesOf, type Design, type Mode, type Node } from '../../utils/system'

/** 입력 요소가 바뀌었을 때 보여 줄 말 */
function describe(input: HTMLInputElement): string | null {
  if (input.role === 'switch') return input.checked ? '켰어요.' : '껐어요.'
  if (input.type === 'checkbox') return input.checked ? '선택했어요.' : '선택을 풀었어요.'
  if (!input.value) return null
  if (input.type === 'password') return `${input.value.length}자를 입력했어요.`
  if (input.type === 'file') return `고른 파일: ${input.files?.[0]?.name}`
  return `지금 값: ${input.value}`
}

export function Stage({ node, design, mode }: { node: Node; design: Design; mode: Mode }) {
  const { group } = CATALOG[node.type]
  const [clicks, setClicks] = useState(0)
  const [value, setValue] = useState<string | null>(null)
  const still = group === '글' || group === '표시' || group === '상태'
  const guide = still ? '설정에서 색과 내용을 바꿔 보세요.' : '직접 써 보세요.'
  const result = group === '버튼' && clicks ? `${clicks}번 눌렀어요.` : value
  return (
    <>
      <div
        className="page"
        style={{ ...variablesOf(design), colorScheme: mode, background: 'var(--color-surface)' }}
      >
        <div
          className="specimen"
          data-wide={node.width ? '' : undefined}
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
