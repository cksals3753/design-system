import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { audit, passes, type Check } from './utils/audit'
import { Bench } from './components/bench/Bench'
import { BenchSettings } from './components/bench/BenchSettings'
import { Canvas } from './components/builder/Canvas'
import { commit, redo, start, undo, type History } from './utils/history'
import { ExportDialog } from './components/common/ExportDialog'
import { Inspector, type Scope } from './components/builder/Inspector'
import { Palette } from './components/common/Palette'
import { Panel } from './components/common/Panel'
import { sample } from './data/sample'
import { PALETTE, place, SPECIMENS, toNode, type PaletteType, type SpecimenType } from './data/specimen'
import { load } from './utils/storage'
import {
  affectedBy,
  changedMode,
  COMPONENTS,
  createDesign,
  MODES,
  otherMode,
  pathTo,
  reduce,
  viewOf,
  type Action,
  type ComponentType,
  type Content,
  type Design,
  type Mode,
  type RuleId,
} from './utils/system'
import { find, neighbor, placeOf, type Place } from './utils/tree'
import { useAutosave } from './hooks/useAutosave'

const initial = createDesign(sample)
/** 매번 새로 만들면 모든 요소의 props가 달라져 다시 렌더링된다. */
const NONE: ReadonlySet<string> = new Set()
const PALETTE_TYPES = Object.keys(PALETTE) as PaletteType[]

type Edit =
  { type: 'undo' } | { type: 'redo' } | { type: 'edit'; action: Action; at: number; single?: boolean }

function groupKey(a: Action): string | undefined {
  if (a.type === 'setToken') return `token:${a.mode}:${a.token}`
  if (a.type === 'setOverride') return `own:${a.mode}:${a.id}:${a.slot}`
  if (a.type === 'setSize') return `size:${a.size}`
  if (a.type === 'setOwnSize') return `ownSize:${a.id}:${a.size}`
  if (a.type === 'edit' && !('disabled' in a.content)) return `edit:${a.id}:${Object.keys(a.content).join()}`
}

function editor(h: History<Design>, e: Edit): History<Design> {
  if (e.type === 'undo') return undo(h)
  if (e.type === 'redo') return redo(h)
  return commit(h, reduce(h.present, e.action), e.at, e.single ? undefined : groupKey(e.action))
}

/** 대비가 부족한 요소 */
const failingIds = (checks: Check[]) => [...new Set(checks.filter((c) => !passes(c)).map((c) => c.id))]

export function App() {
  const [history, send] = useReducer(editor, null, () => start(load() ?? initial))
  const design = history.present
  const [mode, setMode] = useState<Mode>('light')
  const view = useMemo(() => viewOf(design, mode), [design, mode])
  const { overrides, ownSizes, root } = view
  const [wanted, setSelected] = useState('booking-submit')
  // 실행 취소나 비우기로 고른 요소가 사라지면 화면을 고른 것으로 본다.
  const selected = find(root, wanted) ? wanted : root.id
  const [scope, setScope] = useState<Scope>('token')
  const [exporting, setExporting] = useState(false)
  const saved = useAutosave(design)
  const [open, setOpen] = useState(true)
  const [bench, setBench] = useState(false)
  const [picked, setPicked] = useState<SpecimenType>('primaryButton')
  const [settings, setSettings] = useState<Record<SpecimenType, Content>>(SPECIMENS)
  const specimen = useMemo(() => toNode(picked, settings[picked]), [picked, settings])
  const [aim, setAim] = useState<RuleId | null>(null)

  const affected = useMemo(
    () => (aim ? new Set(affectedBy({ mode, root, overrides, ownSizes }, aim)) : NONE),
    [aim, mode, root, overrides, ownSizes],
  )
  const checks = useMemo(() => audit(view), [view])
  const otherIssues = useMemo(() => failingIds(audit(viewOf(design, otherMode(mode)))), [design, mode])
  // 색을 고르며 끄는 동안에도 걸리는 요소가 그대로면 같은 Set을 써서 다시 렌더링하지 않는다.
  const failing = failingIds(checks).join('\n')
  const issues = useMemo(() => new Set(failing ? failing.split('\n') : []), [failing])
  const select = useCallback((id: string) => {
    setSelected(id)
    setAim(null)
  }, [])
  const dispatch = useCallback((action: Action) => send({ type: 'edit', action, at: Date.now() }), [])
  // 제안 적용은 직전에 고르던 색과 묶지 않고 따로 되돌린다.
  const apply = useCallback(
    (action: Action) => send({ type: 'edit', action, at: Date.now(), single: true }),
    [],
  )
  /** 되돌린 색이 다른 모드의 것이면 그 모드를 보여 준다. */
  const travel = useCallback(
    (type: 'undo' | 'redo') => {
      const to = type === 'undo' ? history.past.at(-1) : history.future[0]
      if (!to) return
      setMode(changedMode(design, to) ?? mode)
      send({ type })
    },
    [history, design, mode],
  )
  const move = useCallback((id: string, to: Place) => dispatch({ type: 'move', id, to }), [dispatch])

  const reveal = () =>
    requestAnimationFrame(() =>
      document.querySelector('.canvas [data-selected]')?.scrollIntoView({ block: 'nearest' }),
    )
  const add = (type: ComponentType, content: Content) => {
    const { node, to, id } = place(root, pathTo(root, selected), type, content)
    apply({ type: 'add', node, to })
    select(id)
    setBench(false)
    reveal()
  }
  const removeSelected = useCallback(() => {
    const from = placeOf(root, selected)
    if (!from) return
    const siblings = find(root, from.parent)!.children!
    select((siblings[from.index + 1] ?? siblings[from.index - 1])?.id ?? from.parent)
    apply({ type: 'remove', id: selected })
  }, [root, selected, select, apply])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (exporting) return
      if (!bench && e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        const to = neighbor(root, selected, e.key === 'ArrowUp' ? -1 : 1)
        e.preventDefault()
        if (to) move(selected, to)
        return
      }
      // 글자를 고치는 중에는 글자 되돌리기를 브라우저에 맡긴다.
      const typing =
        (e.target instanceof HTMLTextAreaElement && !e.target.readOnly) ||
        (e.target instanceof HTMLInputElement && e.target.type === 'text' && !e.target.readOnly)
      // 패널의 버튼이나 범위를 고르다가 실수로 지우지 않게, 화면을 다루고 있을 때만 받는다.
      const onScreen = e.target === document.body || !!(e.target as Element).closest?.('.canvas')
      if (!bench && onScreen && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault()
        removeSelected()
        return
      }
      if (typing || !(e.metaKey || e.ctrlKey) || e.altKey) return
      const key = e.key.toLowerCase()
      if (key !== 'z' && !(key === 'y' && e.ctrlKey)) return
      e.preventDefault()
      travel(key === 'y' || e.shiftKey ? 'redo' : 'undo')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [root, selected, move, removeSelected, travel, exporting, bench])

  const toggle = () => {
    setOpen(!open)
    // 패널을 펴면 화면이 줄어드니, 고른 요소가 가려지지 않게 한다.
    reveal()
  }

  return (
    <>
      <div className="workspace">
        <nav className="modes" aria-label="보기">
          <button type="button" aria-pressed={!bench} onClick={() => setBench(false)}>
            화면 만들기
          </button>
          <button type="button" aria-pressed={bench} onClick={() => setBench(true)}>
            요소 하나씩
          </button>
          <button
            type="button"
            className="dark-toggle"
            aria-pressed={mode === 'dark'}
            aria-label={MODES.dark}
            title={MODES.dark}
            onClick={() => setMode(otherMode(mode))}
          >
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
              <path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7Z" />
            </svg>
            <span>{MODES.dark}</span>
          </button>
          {!bench && (
            <button
              type="button"
              className="clear"
              disabled={!root.children?.length}
              onClick={() =>
                apply({
                  type: 'reset',
                  to: {
                    ...design,
                    root: { ...root, children: [] },
                    overrides: {},
                    ownSizes: {},
                    dark: { ...design.dark, overrides: {} },
                  },
                })
              }
            >
              빈 화면으로
            </button>
          )}
        </nav>
        {bench ? (
          <Bench node={specimen} design={design} mode={mode} onPick={setPicked} />
        ) : (
          <div className="builder">
            <Palette
              types={PALETTE_TYPES}
              label="화면에 추가할 요소"
              onPick={(type) => add(type, PALETTE[type])}
            />
            <Canvas
              design={design}
              mode={mode}
              selected={selected}
              affected={affected}
              issues={issues}
              onSelect={select}
              onMove={move}
              onResize={(id, content) => apply({ type: 'edit', id, content })}
            />
          </div>
        )}
      </div>
      <Panel
        title={COMPONENTS[bench ? picked : find(root, selected)!.type].name}
        issues={issues.size + otherIssues.length}
        open={open}
        onToggle={toggle}
        saved={saved}
        onExport={() => setExporting(true)}
        onReset={design === initial ? null : () => apply({ type: 'reset', to: initial })}
        onUndo={history.past.length ? () => travel('undo') : null}
        onRedo={history.future.length ? () => travel('redo') : null}
      >
        {bench ? (
          <BenchSettings
            design={design}
            mode={mode}
            onMode={setMode}
            node={specimen}
            onContent={(next) => setSettings({ ...settings, [picked]: { ...settings[picked], ...next } })}
            onAdd={() => add(picked, settings[picked])}
            dispatch={dispatch}
            onFix={apply}
          />
        ) : (
          <Inspector
            design={design}
            mode={mode}
            checks={checks}
            issues={issues}
            otherIssues={otherIssues}
            onMode={setMode}
            selected={selected}
            scope={scope}
            onScope={setScope}
            onSelect={select}
            onAim={setAim}
            dispatch={dispatch}
            onFix={apply}
            onRemove={removeSelected}
          />
        )}
      </Panel>
      {exporting && <ExportDialog design={design} onClose={() => setExporting(false)} />}
    </>
  )
}
