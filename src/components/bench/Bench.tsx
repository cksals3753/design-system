import { Palette } from '../common/Palette'
import { SPECIMENS, type SpecimenType } from '../../data/specimen'
import { type Design, type Mode, type Node } from '../../utils/system'
import { Stage } from './Stage'

const TYPES = Object.keys(SPECIMENS) as SpecimenType[]

/** 요소 하나만 놓고 실제로 누르고 입력해 보는 화면 */
export function Bench({
  node,
  design,
  mode,
  onPick,
}: {
  node: Node
  design: Design
  mode: Mode
  onPick: (type: SpecimenType) => void
}) {
  return (
    <main className="bench" aria-label="요소 하나씩 써보기">
      <Palette types={TYPES} label="써볼 요소" current={node.type as SpecimenType} onPick={onPick} />
      {/* 요소나 선택지가 바뀌면 이전에 고른 값을 버린다. */}
      <Stage
        key={JSON.stringify([node.type, node.options, node.value])}
        node={node}
        design={design}
        mode={mode}
      />
    </main>
  )
}
