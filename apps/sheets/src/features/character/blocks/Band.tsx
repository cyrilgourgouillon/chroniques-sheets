import { useDeferredValue, useLayoutEffect, useRef } from 'react';
import {
  characterLevel, currentRound, derivedPassivePerception, endFight, hasEarnedLevel, initiativeBonus, maxHitDice, nextLevel, proficiencyBonus, remainingHitDice, startFight,
} from '@/features/character/model';
import { CompanionFaces } from '@/features/companions';
import { CheckDie } from '@/features/dice';
import { t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import Icon from '@/shared/ui/common/Icon';
import { formatModifier } from '@/shared/utils/formatModifier';
import { isAroundName, paintScene } from '../model/bandScenes';
import { letCodeRain } from '../model/codeRain';
import { paintResin } from '../model/resin';
import HitPoints from './HitPoints';
import Inspiration from './Inspiration';
import Portrait from './Portrait';

/** Who the character is, and everything the table asks for before an action. */
export default function Band({ theme }: { theme: string }) {
  const { data, apply } = useSheet();
  const { edit } = useEditing();
  const resin = useRef<HTMLCanvasElement>(null);
  // The letters come first, and the sky around them once there is time for it.
  const name = useDeferredValue(isAroundName(theme) ? fieldText(data.nom_personnage).trim() : '');
  // Read on the band itself: the page only takes its new theme afterwards.
  useLayoutEffect(() => {
    if (!resin.current) return undefined;
    if (theme === 'terminal') return letCodeRain(resin.current);
    const stop = paintScene(resin.current, theme);
    if (!stop) paintResin(resin.current, resin.current);
    return stop;
    // The scenes leave room for the name.
  }, [theme, name]);

  const read = (field: string) => fieldText(data[field]).trim();
  const level = characterLevel(data);
  const trade = read('classe') ? t('classAndLevel', { className: read('classe'), level }) : t('levelNumber', { level });
  const armorClass = read('classe_armure') || '—';
  const isFighting = currentRound(data) !== null;
  const fight = t(isFighting ? 'endFight' : 'startFight');
  const facts = [
    [t('speed'), read('vitesse') || '—'],
    [t('proficiencyLabel'), formatModifier(proficiencyBonus(data))],
    [t('passivePerceptionShort'), read('perception_passive') || String(derivedPassivePerception(data))],
    [t('hitDice'), `${remainingHitDice(data)} / ${maxHitDice(data)}`],
  ];
  return (
    <header className="band" id="sheet-band" data-theme={theme}>
      <canvas ref={resin} aria-hidden="true" />
      <div className="band-in">
        <div className="who">
          <Portrait />
          <div>
            <h1><button type="button" className="reach" title={t('editIdentity')} onClick={() => edit({ kind: 'identity' })}>{read('nom_personnage') || t('unnamed')}</button></h1>
            <p>{[trade, read('sous_classe')].filter(Boolean).join(', ')}</p>
            {hasEarnedLevel(data) && <button type="button" className="level-earned" onClick={() => edit({ kind: 'levelUp' })}>{t('levelEarned', { level: nextLevel(data) ?? '' })}</button>}
            <p className="who-more">
              {[read('espece'), read('historique'), read('alignement')].filter(Boolean).join(', ')}
              <button type="button" className="quiet" aria-label={t('editIdentity')} onClick={() => edit({ kind: 'identity' })}>{t('modify')}</button>
            </p>
            <CompanionFaces />
          </div>
        </div>
        <HitPoints />
        <div className="stats">
          <button type="button" className="shield" title={t('editDefense')} aria-label={t('armorClassEdit', { value: armorClass })} onClick={() => edit({ kind: 'defense' })}>
            <svg viewBox="0 0 40 46" aria-hidden="true" focusable="false"><path d="M20 1.5 38 7v15c0 11-7.5 18.5-18 22.5C9.5 40.5 2 33 2 22V7Z" /></svg>
            <b>{armorClass}</b>
            <span>{t('ac')}</span>
          </button>
          <div>
            <CheckDie size="l" label={t('initiative')} bonus={initiativeBonus(data)} />
            <span>{t('initiative')}</span>
          </div>
          <div>
            <Inspiration />
            <span>{t('inspiration')}</span>
          </div>
          <dl>
            {facts.map(([term, value]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {/* The moments of the game: a fight, then what one does after it. */}
          <div className="rests">
            <button type="button" className="fight" data-on={isFighting || undefined} aria-label={fight} title={isFighting ? fight : t('fightHint')} onClick={() => apply(isFighting ? endFight : startFight)}>
              <Icon name="combat" />
              {t('fight')}
            </button>
            <button type="button" onClick={() => edit({ kind: 'shortRest' })}>
              <Icon name="shortRest" />
              {t('shortRest')}
            </button>
            <button type="button" onClick={() => edit({ kind: 'longRest' })}>
              <Icon name="longRest" />
              {t('longRest')}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
