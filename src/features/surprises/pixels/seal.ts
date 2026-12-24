import { drawRows } from '@/features/appearance/pixels/rows';

const PAINTS = {
  o: '#1d1328', v: '#5b3f8f', V: '#9a78d6', y: '#ffd45e', a: '#c98a2e', r: '#d8354a', R: '#ff8f7a', d: '#8a1f3a', c: '#f3dfc2',
};

/** The notebook, held shut by a strap and a seal of red wax. Written by its left half. */
export const SEALED_NOTEBOOK = drawRows([
  '............', '..oooooooooo', '.oyyyVVVVVVV', '.oyayvvvvvvv', '.oyyvvvvvvvv', '.oVvvyyyyyyy', '.oVvvyvvvvvv', '.oVvvyvvvooo',
  '.oVvvyvoorrr', '.oVvvyvorRRr', 'oooooooorRrr', 'oyyyyyyorRry', 'oaaaaaaorryy', 'oaaaaaaorrry', 'ooooooooorrr', '.oVvvyvoodrr',
  '.oVvvyvvvooo', '.oVvvyvvvvvv', '.oVvvyyyyyyy', '.oyyvvvvvvvv', '.oyayvvvvvvv', '.oyyyvvvvvvv', '.occcccccccc', '..oooooooooo',
].map((half) => half + [...half].reverse().join('')), PAINTS);
