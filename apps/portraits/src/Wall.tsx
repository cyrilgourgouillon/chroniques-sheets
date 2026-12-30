import { useState, type CSSProperties } from 'react';
import { Icon } from '@chroniques/ui/controls';
import { AT_REST } from '@chroniques/portrait';
import { Picture } from '@chroniques/portrait/editor';
import {
  calledBy, describe, type Id, type Somebody,
} from './people';
import { SMILING, useJoy } from './useJoy';
import type { Translate } from './words';

interface WallProps {
  t: Translate;
  group: readonly Somebody[];
  /** The one whose portrait hangs alone. */
  chosen: Somebody | null;
  isKept: (id: Id) => boolean;
  pick: (id: Id) => void;
  drawAlike: () => void;
  takeGroup: () => void;
}

/** Where the portraits hang: the whole group, or the one that was chosen above the others. */
export function Wall({
  t, group, chosen, isKept, pick, drawAlike, takeGroup,
}: WallProps) {
  const [noticed, notice] = useState<Id | null>(null);
  const pose = useJoy(chosen?.id ?? null);
  if (chosen) {
    return (
      <section className="wall" aria-label={describe(chosen)}>
        <div className="alone" key={chosen.id}>
          <Picture fields={chosen.fields} state={chosen.token.state} pose={pose} label={t('Portrait', 'Portrait')} />
          <Picture kind="token" fields={chosen.fields} state={chosen.token.state} token={chosen.token} label={t('Jeton', 'Token')} />
        </div>
        <button type="button" className="wall-action" onClick={drawAlike}>{t('Dans le même genre', 'More like this')}</button>
        <nav className="line" aria-label={t('Le groupe', 'The group')}>
          {group.map((one) => (
            <button key={one.id} type="button" aria-label={describe(one)} title={describe(one)} aria-current={one.id === chosen.id || undefined} onClick={() => pick(one.id)}>
              <Picture isSmall kind="bust" fields={one.fields} state={one.token.state} />
            </button>
          ))}
        </nav>
      </section>
    );
  }
  return (
    <section className="wall" aria-label={t('Le groupe', 'The group')}>
      <div className="group">
        {group.map((one, turn) => (
          <button
            key={one.id}
            type="button"
            data-person={one.id}
            style={{ '--turn': turn } as CSSProperties}
            onPointerEnter={(event) => { if (event.pointerType === 'mouse') notice(one.id); }}
            onPointerLeave={() => notice(null)}
            onFocus={() => notice(one.id)}
            onBlur={() => notice(null)}
            onClick={() => {
              notice(null);
              pick(one.id);
            }}
          >
            <Picture fields={one.fields} state={one.token.state} pose={noticed === one.id ? SMILING : AT_REST} />
            <span className="plate">
              <b>{calledBy(one)}</b>
              <small>{one.fields.espece}</small>
            </span>
            {isKept(one.id) && <i className="starred" title={t('Gardé', 'Kept')}><Icon name="star" /></i>}
          </button>
        ))}
      </div>
      <button type="button" className="wall-action" onClick={takeGroup}>{t('Emporter le groupe', 'Take the group')}</button>
    </section>
  );
}
