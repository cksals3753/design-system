import type { Node } from '../utils/system'

/** 규칙이 여러 곳에 쓰이는 것을 보여주는 예시 화면 */
export const sample: Node = {
  id: 'page',
  type: 'page',
  children: [
    {
      id: 'booking',
      type: 'card',
      children: [
        { id: 'booking-title', type: 'title', text: '물레 수업 예약' },
        {
          id: 'booking-body',
          type: 'body',
          text: '두 시간 동안 그릇 두 점을 빚어요. 흙과 앞치마는 준비돼 있어요.',
        },
        { id: 'booking-name', type: 'input', text: '이름' },
        { id: 'booking-phone', type: 'input', text: '연락처' },
        {
          id: 'booking-actions',
          type: 'row',
          children: [
            { id: 'booking-submit', type: 'primaryButton', text: '예약하기' },
            { id: 'booking-ask', type: 'secondaryButton', text: '문의하기' },
          ],
        },
      ],
    },
    {
      id: 'pickup',
      type: 'card',
      children: [
        { id: 'pickup-state', type: 'link', text: '가마에서 나왔어요' },
        { id: 'pickup-title', type: 'title', text: '작품 찾아가기' },
        { id: 'pickup-body', type: 'body', text: '완성된 그릇은 한 달 동안 공방에 보관해요.' },
        {
          id: 'pickup-actions',
          type: 'row',
          children: [{ id: 'pickup-submit', type: 'primaryButton', text: '방문일 정하기' }],
        },
      ],
    },
  ],
}
