import type * as kit from '../kit/components'
import type { ComponentType, Content, Node } from '../utils/system'

export const GROUPS = ['버튼', '입력', '글', '표시', '상태', '이동', '펼침', '배치'] as const
export type Group = (typeof GROUPS)[number]

interface Entry {
  group: Group
  /** kit/components.tsx의 어떤 컴포넌트로 그리고 내보내는지 */
  react: keyof typeof kit
  /** 이 요소를 정하는 고정 속성 */
  fixed?: Record<string, string>
  /** 글자를 어디에 넣는지 */
  text?: 'children' | 'label' | 'placeholder'
  /** 여러 줄로 적는 내용을 어느 속성에 어떤 모양으로 넣는지 */
  list?: { prop: string; label: string; as?: 'cells' | 'one' }
  number?: { prop: string; label: string; min: number; max: number }
  /** 비활성으로 만들 수 있는지 */
  disables?: boolean
  /** 직접 글자를 치는 요소인지. 만드는 화면에서는 읽기 전용으로 둔다. */
  typed?: boolean
  /** 처음 내용 */
  content: Content
}

const OPTIONS = { prop: 'options', label: '선택지 (한 줄에 하나)' }
const ITEMS = { prop: 'items', label: '항목 (한 줄에 하나)' }
const LINES = { prop: 'lines', label: '내용 (한 줄에 한 문단)' }

export const CATALOG: Record<ComponentType, Entry> = {
  primaryButton: {
    group: '버튼',
    react: 'Button',
    text: 'children',
    disables: true,
    content: { text: '예약하기' },
  },
  secondaryButton: {
    group: '버튼',
    react: 'Button',
    fixed: { variant: 'secondary' },
    text: 'children',
    disables: true,
    content: { text: '문의하기' },
  },
  dangerButton: {
    group: '버튼',
    react: 'Button',
    fixed: { variant: 'danger' },
    text: 'children',
    disables: true,
    content: { text: '예약 취소' },
  },
  textButton: {
    group: '버튼',
    react: 'Button',
    fixed: { variant: 'text' },
    text: 'children',
    disables: true,
    content: { text: '나중에 하기' },
  },
  anchor: {
    group: '버튼',
    react: 'Anchor',
    fixed: { href: '#' },
    text: 'children',
    content: { text: '오시는 길 보기' },
  },

  input: {
    group: '입력',
    react: 'Input',
    text: 'placeholder',
    disables: true,
    typed: true,
    content: { text: '이름' },
  },
  textarea: {
    group: '입력',
    react: 'Textarea',
    text: 'placeholder',
    disables: true,
    typed: true,
    content: { text: '요청 사항' },
  },
  select: {
    group: '입력',
    react: 'Select',
    text: 'label',
    list: OPTIONS,
    disables: true,
    content: { text: '수업 시간', options: ['오전 10시', '오후 2시', '저녁 7시'] },
  },
  radio: {
    group: '입력',
    react: 'RadioGroup',
    text: 'label',
    list: OPTIONS,
    disables: true,
    content: { text: '만들 그릇', options: ['컵', '접시', '화병'] },
  },
  checkbox: {
    group: '입력',
    react: 'Checkbox',
    text: 'children',
    disables: true,
    content: { text: '앞치마를 빌릴게요' },
  },
  switch: {
    group: '입력',
    react: 'Switch',
    text: 'children',
    disables: true,
    content: { text: '알림 받기' },
  },
  slider: {
    group: '입력',
    react: 'Slider',
    text: 'children',
    disables: true,
    content: { text: '그릇 크기' },
  },
  segmented: {
    group: '입력',
    react: 'Segmented',
    text: 'label',
    list: OPTIONS,
    disables: true,
    content: { text: '수업 방식', options: ['혼자', '둘이', '단체'] },
  },
  number: {
    group: '입력',
    react: 'NumberInput',
    text: 'label',
    number: { prop: 'defaultValue', label: '처음 값', min: 0, max: 999 },
    disables: true,
    typed: true,
    content: { text: '인원', value: 2 },
  },
  date: {
    group: '입력',
    react: 'DateInput',
    text: 'label',
    disables: true,
    // 읽기 전용으로 두면 달력 아이콘이 사라져 내보낸 화면과 달라진다.
    content: { text: '방문일' },
  },
  search: {
    group: '입력',
    react: 'SearchInput',
    text: 'placeholder',
    disables: true,
    typed: true,
    content: { text: '수업 찾기' },
  },
  password: {
    group: '입력',
    react: 'PasswordInput',
    text: 'placeholder',
    disables: true,
    typed: true,
    content: { text: '비밀번호' },
  },
  file: {
    group: '입력',
    react: 'FileInput',
    text: 'label',
    disables: true,
    content: { text: '참고 사진' },
  },
  rating: {
    group: '입력',
    react: 'Rating',
    text: 'label',
    number: { prop: 'defaultValue', label: '처음 별 개수', min: 0, max: 5 },
    disables: true,
    content: { text: '수업은 어땠나요?', value: 4 },
  },

  title: { group: '글', react: 'Title', text: 'children', content: { text: '제목' } },
  body: { group: '글', react: 'Body', text: 'children', content: { text: '설명을 적어 주세요.' } },
  link: { group: '글', react: 'Emphasis', text: 'children', content: { text: '강조할 글자' } },
  list: {
    group: '글',
    react: 'List',
    list: ITEMS,
    content: { options: ['편한 옷을 입고 오세요', '손톱은 짧게 깎아 주세요', '10분 일찍 와 주세요'] },
  },
  quote: {
    group: '글',
    react: 'Quote',
    text: 'children',
    content: { text: '처음인데도 마음에 드는 컵을 만들었어요.' },
  },
  code: { group: '글', react: 'Code', text: 'children', content: { text: 'npm install' } },

  badge: { group: '표시', react: 'Badge', text: 'children', content: { text: '새 수업' } },
  tags: {
    group: '표시',
    react: 'Tags',
    list: ITEMS,
    content: { options: ['물레', '초보 환영', '주말'] },
  },
  avatar: { group: '표시', react: 'Avatar', text: 'label', content: { text: '도예 선생님' } },
  image: { group: '표시', react: 'ImagePlaceholder', text: 'label', content: { text: '작업실 사진' } },
  divider: { group: '표시', react: 'Divider', content: {} },
  table: {
    group: '표시',
    react: 'Table',
    list: { prop: 'rows', label: '줄마다 한 행, 칸은 | 로 나누기', as: 'cells' },
    content: { options: ['수업 | 시간 | 자리', '물레 | 2시간 | 3', '손빚기 | 1시간 | 5'] },
  },
  stat: {
    group: '표시',
    react: 'Stat',
    text: 'label',
    list: { prop: 'value', label: '값', as: 'one' },
    content: { text: '이번 달 예약', options: ['128건'] },
  },

  infoAlert: {
    group: '상태',
    react: 'Alert',
    fixed: { kind: 'info' },
    text: 'children',
    content: { text: '이번 주는 저녁 수업만 열려요.' },
  },
  successAlert: {
    group: '상태',
    react: 'Alert',
    fixed: { kind: 'success' },
    text: 'children',
    content: { text: '예약했어요.' },
  },
  warningAlert: {
    group: '상태',
    react: 'Alert',
    fixed: { kind: 'warning' },
    text: 'children',
    content: { text: '자리가 두 개 남았어요.' },
  },
  dangerAlert: {
    group: '상태',
    react: 'Alert',
    fixed: { kind: 'danger' },
    text: 'children',
    content: { text: '결제하지 못했어요. 카드를 확인해 주세요.' },
  },
  progress: {
    group: '상태',
    react: 'Progress',
    text: 'label',
    number: { prop: 'value', label: '진행률 (0~100)', min: 0, max: 100 },
    content: { text: '가마 굽기', value: 60 },
  },
  spinner: { group: '상태', react: 'Spinner', text: 'label', content: { text: '불러오는 중' } },
  skeleton: { group: '상태', react: 'Skeleton', content: {} },

  tabs: {
    group: '이동',
    react: 'Tabs',
    text: 'label',
    list: OPTIONS,
    content: { text: '수업 정보', options: ['소개', '후기', '위치'] },
  },
  breadcrumbs: {
    group: '이동',
    react: 'Breadcrumbs',
    text: 'label',
    list: ITEMS,
    content: { text: '지금 위치', options: ['홈', '수업', '물레 체험'] },
  },
  pagination: {
    group: '이동',
    react: 'Pagination',
    text: 'label',
    number: { prop: 'total', label: '전체 페이지 (1~9)', min: 1, max: 9 },
    content: { text: '페이지', value: 5 },
  },
  steps: {
    group: '이동',
    react: 'Steps',
    list: ITEMS,
    number: { prop: 'current', label: '지금 단계', min: 1, max: 9 },
    content: { options: ['날짜', '정보', '결제'], value: 2 },
  },

  accordion: {
    group: '펼침',
    react: 'Accordion',
    text: 'label',
    list: LINES,
    content: { text: '취소할 수 있나요?', options: ['수업 하루 전까지 취소할 수 있어요.'] },
  },
  menu: {
    group: '펼침',
    react: 'Menu',
    text: 'label',
    list: ITEMS,
    content: { text: '더 보기', options: ['날짜 바꾸기', '친구에게 보내기', '예약 취소'] },
  },
  tooltip: {
    group: '펼침',
    react: 'Tooltip',
    text: 'label',
    list: { prop: 'tip', label: '설명', as: 'one' },
    content: { text: '초벌이란?', options: ['유약을 바르기 전에 한 번 굽는 일이에요.'] },
  },
  modal: {
    group: '펼침',
    react: 'Modal',
    text: 'label',
    list: LINES,
    content: { text: '이용 안내', options: ['작품은 한 달 뒤에 찾을 수 있어요.', '보관은 한 달까지 해요.'] },
  },

  page: { group: '배치', react: 'Page', content: {} },
  card: { group: '배치', react: 'Card', content: {} },
  row: { group: '배치', react: 'Row', content: {} },
}

const CELL = /\s*\|\s*/

/** 편집기가 그릴 때와 코드를 적을 때 똑같이 쓰는 속성. 글자를 안에 넣는 요소는 children에 담긴다. */
export function toProps(node: Node): Record<string, unknown> {
  const { text, list, number } = CATALOG[node.type]
  const props: Record<string, unknown> = {}
  if (node.disabled) props.disabled = true
  const value = node.text ?? ''
  if (text === 'children') props.children = value
  if (text === 'label') props.label = value
  if (text === 'placeholder') {
    props['aria-label'] = value
    props.placeholder = value
  }
  if (list) {
    const lines = node.options ?? []
    props[list.prop] =
      list.as === 'one' ? lines.join(' ') : list.as === 'cells' ? lines.map((l) => l.split(CELL)) : lines
  }
  if (number) props[number.prop] = Math.min(number.max, Math.max(number.min, Math.round(node.value ?? 0)))
  return props
}

/** 고르는 요소의 선택지는 서로 달라야 구별된다. 목록이나 표의 줄은 겹쳐도 된다. */
export const cleanLines = (type: ComponentType, lines: string[]) =>
  CATALOG[type].list?.prop === 'options' ? [...new Set(lines)] : lines
