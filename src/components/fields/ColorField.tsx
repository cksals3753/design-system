import { useState } from 'react'
import { parseHex } from '../../utils/system'

export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  // 입력하는 동안에만 쓰던 글자를 붙잡아 두고, 끝나면 실제 값으로 돌아간다.
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <div className="color">
      <input
        type="color"
        aria-label={`${label} 색 고르기`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        type="text"
        aria-label={`${label} 색 코드`}
        aria-invalid={draft !== null && !parseHex(draft)}
        spellCheck={false}
        maxLength={7}
        value={draft ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setDraft(e.target.value)
          const hex = parseHex(e.target.value)
          // 세 자리는 여섯 자리를 치는 중일 수 있어서 입력을 마칠 때 반영한다.
          if (hex && e.target.value.replace('#', '').trim().length === 6) onChange(hex)
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={() => {
          const hex = draft && parseHex(draft)
          if (hex && hex !== value) onChange(hex)
          setDraft(null)
        }}
      />
    </div>
  )
}
