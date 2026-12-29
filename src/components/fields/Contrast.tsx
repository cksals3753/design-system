import { useMemo } from 'react'
import { fixesFor, passes, type Check, type Source } from '../../utils/audit'
import {
  affectedBy,
  SLOT_NAMES,
  TOKENS,
  viewOf,
  type Action,
  type Design,
  type Node,
  type RuleId,
} from '../../utils/system'

const KINDS: Record<Check['kind'], { title: string; problem: string }> = {
  text: { title: '글자 대비', problem: '배경과 비슷해서 읽기 어려워요.' },
  edge: { title: '테두리 대비', problem: '입력칸이 어디인지 알아보기 어려워요.' },
  accent: { title: '강조 색 대비', problem: '배경과 비슷해서 무엇을 골랐는지 알아보기 어려워요.' },
}

/** 4.499를 4.5로 올려 통과처럼 보이지 않게 내림한다. */
const show = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2)

const nameOf = (s: Source) => (s.token ? `‘${TOKENS[s.token].name}’ 규칙` : `이 ${SLOT_NAMES[s.slot]} 색`)

export function Contrast({
  design,
  roots,
  check,
  onAim,
  onFix,
}: {
  design: Design
  /** 고친 뒤에도 통과해야 하는 화면. 없으면 만드는 화면만 본다. */
  roots?: Node[]
  check: Check
  onAim: (rule: RuleId | null) => void
  onFix: (action: Action) => void
}) {
  const ok = passes(check)
  const { title, problem } = KINDS[check.kind]
  const fixes = useMemo(() => (ok ? [] : fixesFor(design, check, roots)), [design, check, ok, roots])
  return (
    <section className="contrast" aria-label={title}>
      <h2>
        {title}
        <span data-ok={ok}>
          {show(check.ratio)} · {ok ? '통과' : '부족'}
        </span>
      </h2>
      <p className="hint">
        {ok ? `기준 ${check.need} 이상이에요.` : `${problem} ${check.need} 이상이어야 해요.`}
      </p>
      {!ok && !fixes.length && (
        <p className="hint">한 가지 색만 바꿔서는 모든 곳이 통과하지 못해요. 두 색을 함께 바꿔 보세요.</p>
      )}
      {fixes.map(({ source, value, action }) => {
        const count = source.token ? affectedBy(viewOf(design, check.mode), source.token).length : 1
        return (
          <button
            key={source.slot + source.id}
            type="button"
            className="fix"
            onClick={() => {
              onAim(null)
              onFix(action)
            }}
            onPointerEnter={() => onAim(source.token)}
            onPointerLeave={() => onAim(null)}
            onFocus={() => onAim(source.token)}
            onBlur={() => onAim(null)}
          >
            <i style={{ background: source.value }} />
            <i style={{ background: value }} />
            <span>
              {nameOf(source)}을 {value}로 바꾸기
              <small>{source.token ? `요소 ${count}개가 함께 바뀌어요` : '이 요소만 바뀌어요'}</small>
            </span>
          </button>
        )
      })}
    </section>
  )
}
