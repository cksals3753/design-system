import { MODES, type Mode } from '../../utils/system'

/** 다른 요소를 고르고 있어도 문제가 생기면 보이게 하고, 누를 때마다 다음 문제로 간다. */
export function Summary({
  mode,
  issues,
  selected,
  onSelect,
}: {
  mode: Mode
  issues: ReadonlySet<string>
  selected: string
  onSelect: (id: string) => void
}) {
  const ids = [...issues]
  const next = ids[(ids.indexOf(selected) + 1) % ids.length]
  return (
    <div className="summary" role="status">
      {next ? (
        <button type="button" className="box" onClick={() => onSelect(next)}>
          대비 부족 {ids.length}곳 보기
        </button>
      ) : (
        <p>{MODES[mode]}의 모든 글자가 읽기 쉬운 대비예요.</p>
      )}
    </div>
  )
}
