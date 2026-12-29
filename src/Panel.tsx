import type { ReactNode } from 'react'

interface Props {
  /** 접었을 때도 보이는 이름 */
  title: string
  /** 대비가 부족한 곳의 수 */
  issues: number
  /** 좁은 화면에서 패널을 펴 두었는지. 넓은 화면에서는 늘 펴져 있다. */
  open: boolean
  onToggle: () => void
  onUndo: (() => void) | null
  onRedo: (() => void) | null
  onExport: () => void
  onReset: (() => void) | null
  /** 브라우저에 저장하지 못하고 있으면 false */
  saved: boolean
  children: ReactNode
}

export function Panel(props: Props) {
  const { title, issues, open, onToggle, onUndo, onRedo, onExport, onReset, saved, children } = props
  return (
    <aside className="inspector" aria-label="선택한 요소" data-open={open || undefined}>
      <button
        type="button"
        className="panel-bar"
        aria-expanded={open}
        aria-controls="panel-body"
        onClick={onToggle}
      >
        <b>{title}</b>
        {issues > 0 && <span className="count">대비 부족 {issues}곳</span>}
        <span className="toggle" aria-hidden="true">
          {open ? '접기' : '펴기'}
        </span>
      </button>
      <div id="panel-body" className="panel-body">
        <div className="history">
          <button type="button" className="box" disabled={!onUndo} onClick={() => onUndo?.()}>
            실행 취소
          </button>
          <button type="button" className="box" disabled={!onRedo} onClick={() => onRedo?.()}>
            다시 실행
          </button>
          <button type="button" className="box" onClick={onExport}>
            코드 내보내기
          </button>
          <button type="button" className="box" disabled={!onReset} onClick={() => onReset?.()}>
            처음 상태로
          </button>
        </div>
        <p className="saved" data-failed={!saved || undefined} role="status">
          {saved
            ? '바꾼 내용은 이 브라우저에 저장돼요.'
            : '저장하지 못했어요. 창을 닫으면 바꾼 내용이 사라져요.'}
        </p>
        {children}
      </div>
    </aside>
  )
}
