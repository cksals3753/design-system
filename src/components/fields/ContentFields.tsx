import { useState, type ChangeEvent } from 'react'
import { CATALOG } from '../../data/catalog'
import { parseOptions } from '../../data/specimen'
import { type Content, type Node } from '../../utils/system'

/** 요소마다 고칠 수 있는 내용. 구분선이나 담기만 하는 요소는 없다. */
export function ContentFields({ node, onChange }: { node: Node; onChange: (content: Content) => void }) {
  const { text, list, number, disables } = CATALOG[node.type]
  if (!text && !list && !number) return null
  return (
    <section className="settings" aria-label="내용">
      <h2>내용</h2>
      {text && (
        <label>
          글자
          <input type="text" value={node.text ?? ''} onChange={(e) => onChange({ text: e.target.value })} />
        </label>
      )}
      {list && (
        <Draft
          label={list.label}
          rows={list.as === 'one' ? 2 : 4}
          value={(node.options ?? []).join('\n')}
          onChange={(v) => onChange({ options: parseOptions(node.type, v) })}
        />
      )}
      {number && (
        <Draft
          label={number.label}
          value={String(node.value ?? 0)}
          onChange={(v) => {
            const n = Number(v)
            if (v.trim() && Number.isInteger(n) && n >= number.min && n <= number.max) onChange({ value: n })
          }}
        />
      )}
      {disables && (
        <label className="check">
          <input
            type="checkbox"
            checked={!!node.disabled}
            onChange={(e) => onChange({ disabled: e.target.checked || undefined })}
          />
          비활성
        </label>
      )}
    </section>
  )
}

/** 치는 중의 빈 줄이나 지운 숫자는 아직 내용이 아니지만 입력칸에는 남아 있어야 한다. */
function Draft({
  label,
  rows,
  value,
  onChange,
}: {
  label: string
  /** 있으면 여러 줄 입력 */
  rows?: number
  value: string
  onChange: (value: string) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const props = {
    value: draft ?? value,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setDraft(e.target.value)
      onChange(e.target.value)
    },
    onBlur: () => setDraft(null),
  }
  return (
    <label>
      {label}
      {rows ? <textarea rows={rows} {...props} /> : <input type="text" inputMode="numeric" {...props} />}
    </label>
  )
}
