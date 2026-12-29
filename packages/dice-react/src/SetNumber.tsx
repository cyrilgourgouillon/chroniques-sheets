import { diceSetNamed, type DiceSetId } from '@chroniques/dice-3d';
import {
  BOX, HANDS, PIXEL_DIGITS, STEP,
} from '@chroniques/dice-3d/symbols';

const MINUS = '-';

/** In squares, on a grid five rows high. */
const inSquares = (text: string) => ({
  path: [...text].flatMap((digit, position) => (digit === MINUS ? [...'000000111'] : [...PIXEL_DIGITS[Number(digit)]])
    .flatMap((bit, index) => (bit === '1' ? [`M${position * 4 + (index % 3)} ${Math.floor(index / 3)}h1v1h-1z`] : []))).join(''),
  box: `0 0 ${text.length * 4 - 1} 5`,
});

/** A number, in the writing of the dice that gave it: a pen, a knife, the squares of a screen. The others have that of their font. */
export default function SetNumber({ set, value }: { set: DiceSetId; value: number }) {
  const { numerals, hand } = diceSetNamed(set).matter;
  const text = String(value);
  if (!/^-?\d+$/.test(text) || (numerals !== 'pixels' && !hand)) return value;
  const said = <span className="visually-hidden">{text}</span>;
  if (!hand) {
    const { path, box } = inSquares(text);
    return (
      <>
        {said}
        <svg className="set-number" data-squares viewBox={box} aria-hidden="true" focusable="false"><path d={path} /></svg>
      </>
    );
  }
  const { digits, weight, ends } = HANDS[hand];
  const [around, wide] = [weight / 2 + 1, text.length * STEP - (STEP - BOX.width)];
  return (
    <>
      {said}
      <svg className="set-number" viewBox={`${-around} ${-around} ${wide + around * 2} ${BOX.height + around * 2}`} fill="none" strokeWidth={weight} strokeLinecap={ends} strokeLinejoin={ends === 'round' ? 'round' : 'miter'} aria-hidden="true" focusable="false">
        {[...text].map((digit, position) => <path key={position} transform={`translate(${position * STEP})`} d={digit === MINUS ? 'M8 37H36' : digits[Number(digit)]} />)}
      </svg>
    </>
  );
}
