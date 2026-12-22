import type { SheetComparison } from './model/compareSheets';

/** Before and after, for what a rest or a level changes. */
export default function Gains({ changes }: { changes: SheetComparison[] }) {
  return (
    <ul className="gains">
      {changes.map(({ label, before, after }, index) => (
        <li key={`${label}-${index}`}>
          <span>{label}</span>
          <b>
            <s>{before}</s>
            {' '}
            {after}
          </b>
        </li>
      ))}
    </ul>
  );
}
