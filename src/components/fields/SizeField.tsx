import { useState } from 'react'
import { SIZES, type SizeId } from '../../utils/system'

/** 끌어서 대강 맞추고, 숫자로 정확히 정한다. */
export function SizeField({
  size,
  value,
  onChange,
}: {
  size: SizeId
  value: number
  onChange: (v: number) => void
}) {
  const { name, min, max } = SIZES[size]
  const [draft, setDraft] = useState<string | null>(null)
  const parse = (text: string) => {
    const n = Number(text)
    return text.trim() && Number.isInteger(n) && n >= min && n <= max ? n : null
  }
  return (
    <div className="size">
      <input
        type="range"
        aria-label={`${name} 조절`}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <input
        type="text"
        inputMode="numeric"
        aria-label={`${name} 숫자, ${min}부터 ${max}까지`}
        aria-invalid={draft !== null && parse(draft) === null}
        value={draft ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setDraft(e.target.value)
          const n = parse(e.target.value)
          if (n !== null) onChange(n)
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={() => setDraft(null)}
      />
      <span aria-hidden="true">px</span>
    </div>
  )
}
