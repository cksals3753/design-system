import { MODES, type Mode } from '../../utils/system'

/** 보고 있지 않은 모드의 문제를 알리고, 누르면 그 모드로 간다. */
export function OtherMode({ mode, count, onGo }: { mode: Mode; count: number; onGo: () => void }) {
  return (
    <button type="button" className="box other-mode" onClick={onGo}>
      {MODES[mode]}에서 대비 부족 {count}곳 보기
    </button>
  )
}
