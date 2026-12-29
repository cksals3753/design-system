import { useState, type ReactNode } from 'react'
import { DIMENSION, growsWithContent, hasDimensions, type Content, type Node } from '../../utils/system'

/** 요소의 너비와 높이. 비워 두면 내용과 자리에 맞춰진다. */
export function DimensionFields({ node, onChange }: { node: Node; onChange: (content: Content) => void }) {
  if (!hasDimensions(node.type)) return null
  return (
    <section className="dimensions" aria-label="너비와 높이">
      <h2>너비와 높이</h2>
      <Dimension
        label="너비"
        value={typeof node.width === 'number' ? node.width : undefined}
        placeholder={node.width === 'full' ? '가득' : '자동'}
        onChange={(width) => onChange({ width })}
      >
        <button type="button" aria-pressed={!node.width} onClick={() => onChange({ width: undefined })}>
          자동
        </button>
        <button
          type="button"
          aria-pressed={node.width === 'full'}
          onClick={() => onChange({ width: 'full' })}
        >
          가득
        </button>
      </Dimension>
      <Dimension
        label="높이"
        value={node.height}
        placeholder="자동"
        onChange={(height) => onChange({ height })}
      >
        <button type="button" aria-pressed={!node.height} onClick={() => onChange({ height: undefined })}>
          자동
        </button>
      </Dimension>
      <p className="hint">
        {growsWithContent(node.type)
          ? '자리보다 넓어지거나 내용보다 낮아지지는 않아요.'
          : '자리보다 넓어지지는 않아요.'}
      </p>
    </section>
  )
}

function Dimension({
  label,
  value,
  placeholder,
  onChange,
  children,
}: {
  label: string
  value?: number
  placeholder: string
  onChange: (px: number) => void
  children: ReactNode
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const { min, max } = DIMENSION
  const parse = (text: string) => {
    const n = Number(text)
    return text.trim() && Number.isInteger(n) && n >= min && n <= max ? n : null
  }
  return (
    <div className="dimension" role="group" aria-label={label}>
      <span>{label}</span>
      <input
        type="text"
        inputMode="numeric"
        aria-label={`${label} 숫자, ${min}부터 ${max}까지`}
        aria-invalid={!!draft && parse(draft) === null}
        placeholder={placeholder}
        value={draft ?? value ?? ''}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        // 200을 치는 중의 20처럼 작은 값이 잠깐 적용되지 않게, 입력을 마칠 때 반영한다.
        onBlur={() => {
          const px = draft === null ? null : parse(draft)
          if (px !== null && px !== value) onChange(px)
          setDraft(null)
        }}
      />
      <span aria-hidden="true">px</span>
      {children}
    </div>
  )
}
