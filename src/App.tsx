import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { Canvas } from './Canvas'
import { commit, redo, start, undo, type History } from './history'
import { Inspector, type Scope } from './Inspector'
import { sample } from './sample'
import { affectedBy, createDesign, reduce, type Action, type Design, type TokenId } from './system'
import { neighbor, type Place } from './tree'

type Edit = { type: 'undo' } | { type: 'redo' } | { type: 'edit'; action: Action; at: number }

function groupKey(a: Action): string | undefined {
  if (a.type === 'setToken') return `token:${a.token}`
  if (a.type === 'setOverride') return `own:${a.id}:${a.slot}`
}

function editor(h: History<Design>, e: Edit): History<Design> {
  if (e.type === 'undo') return undo(h)
  if (e.type === 'redo') return redo(h)
  return commit(h, reduce(h.present, e.action), e.at, groupKey(e.action))
}

export function App() {
  const [history, send] = useReducer(editor, sample, (root) => start(createDesign(root)))
  const design = history.present
  const { overrides, root } = design
  const [selected, setSelected] = useState('booking-submit')
  const [scope, setScope] = useState<Scope>('token')
  const [aim, setAim] = useState<TokenId | null>(null)

  const affected = useMemo(() => new Set(aim ? affectedBy(root, overrides, aim) : []), [aim, root, overrides])
  const select = useCallback((id: string) => {
    setSelected(id)
    setAim(null)
  }, [])
  const dispatch = useCallback((action: Action) => send({ type: 'edit', action, at: Date.now() }), [])
  const move = useCallback((id: string, to: Place) => dispatch({ type: 'move', id, to }), [dispatch])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        const to = neighbor(root, selected, e.key === 'ArrowUp' ? -1 : 1)
        e.preventDefault()
        if (to) move(selected, to)
        return
      }
      // 색 코드를 고치는 중에는 글자 되돌리기를 브라우저에 맡긴다.
      const typing = e.target instanceof HTMLInputElement && e.target.type === 'text' && !e.target.readOnly
      if (typing || !(e.metaKey || e.ctrlKey) || e.altKey) return
      const key = e.key.toLowerCase()
      if (key !== 'z' && !(key === 'y' && e.ctrlKey)) return
      e.preventDefault()
      send({ type: key === 'y' || e.shiftKey ? 'redo' : 'undo' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [root, selected, move])

  return (
    <>
      <Canvas design={design} selected={selected} affected={affected} onSelect={select} onMove={move} />
      <Inspector
        design={design}
        selected={selected}
        scope={scope}
        onScope={setScope}
        onSelect={select}
        onAim={setAim}
        dispatch={dispatch}
        onUndo={history.past.length ? () => send({ type: 'undo' }) : null}
        onRedo={history.future.length ? () => send({ type: 'redo' }) : null}
      />
    </>
  )
}
