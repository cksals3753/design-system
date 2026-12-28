export interface History<T> {
  past: T[]
  present: T
  future: T[]
  /** 마지막 변경이 무엇을 언제 바꿨는지. 이어지는 변경을 한 번으로 묶는 데 쓴다. */
  last: { key: string; at: number } | null
}

const LIMIT = 200
/** 색을 고르며 끄는 동안 생기는 수십 번의 변경을 실행 취소 한 번으로 묶는다. */
const GROUP_MS = 800

export const start = <T>(present: T): History<T> => ({ past: [], present, future: [], last: null })

/** key가 있으면 같은 대상을 짧은 간격으로 바꾼 것끼리 묶는다. */
export function commit<T>(h: History<T>, present: T, at: number, key?: string): History<T> {
  if (present === h.present) return h
  const last = key ? { key, at } : null
  if (key && h.last?.key === key && at - h.last.at < GROUP_MS) return { ...h, present, future: [], last }
  return { past: [...h.past, h.present].slice(-LIMIT), present, future: [], last }
}

export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h
  return {
    past: h.past.slice(0, -1),
    present: h.past[h.past.length - 1],
    future: [h.present, ...h.future],
    last: null,
  }
}

export function redo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), last: null }
}
