import type { ReactNode } from 'react'
import { MODES, type Mode } from '../../utils/system'

/** 규칙 하나를 바꾸는 칸. 가리키는 동안 함께 바뀔 요소를 화면에 표시한다. */
export function Rule({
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
