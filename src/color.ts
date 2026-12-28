/** 색 계산. 입력과 출력은 모두 #aabbcc 형식이다. */

type Triple = [number, number, number]

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

const linear = (hex: string) =>
  [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255)) as Triple

function luminance(hex: string) {
  const [r, g, b] = linear(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2의 대비. 1(같은 색)부터 21(검정과 흰색)까지 */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** 밝기를 바꿔도 색감이 유지되는 색 공간(OKLab) */
function toLab(hex: string): Triple {
  const [r, g, b] = linear(hex)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function fromLab([L, a, b]: Triple): Triple {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

/** 두 색이 눈에 얼마나 다르게 보이는지 */
export const distance = (a: string, b: string) => {
  const [p, q] = [toLab(a), toLab(b)]
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
}

/** 색상은 두고 밝기만 바꾼다. 화면이 낼 수 없는 색이 되면 낼 수 있을 때까지 채도를 낮춘다. */
function withLightness([, a, b]: Triple, L: number): string {
  const at = (chroma: number) => fromLab([L, a * chroma, b * chroma])
  const fits = (c: Triple) => c.every((v) => v >= -0.0005 && v <= 1.0005)
  let low = 0
  let high = 1
  if (fits(at(1))) low = 1
  else
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2
      if (fits(at(mid))) low = mid
      else high = mid
    }
  const byte = (v: number) => Math.round(toGamma(Math.min(1, Math.max(0, v))) * 255)
  return `#${at(low)
    .map((v) => byte(v).toString(16).padStart(2, '0'))
    .join('')}`
}

const STEP = 0.0025

/** 색감을 유지한 채 밝기를 조금씩 바꿔 가며, 조건을 만족하는 가장 가까운 색을 찾는다. */
export function nearest(hex: string, passes: (hex: string) => boolean): string | null {
  const lab = toLab(hex)
  for (let d = STEP; d <= 1 + STEP; d += STEP) {
    const found = [lab[0] - d, lab[0] + d]
      .filter((L) => L > -STEP && L < 1 + STEP)
      .map((L) => withLightness(lab, Math.min(1, Math.max(0, L))))
      .filter(passes)
    if (found.length) return found.sort((a, b) => distance(hex, a) - distance(hex, b))[0]
  }
  return null
}
