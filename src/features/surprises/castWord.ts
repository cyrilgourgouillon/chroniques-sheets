import {
  getCollection, recordDeeds, remember, writeOldCode, type WordKeepsake,
} from '@/features/collection';
import { throwNoDie } from '@/features/dice';
import { t } from '@/shared/i18n';
import type { NotifyStatus } from '@/shared/types/status';
import {
  isNight, launchFireworks, setNight, setRacing, setStacking, setThrowingAll, turnIntoFrog,
} from './magic';
import type { SpokenWord } from './model';
import { hasStage } from './SecretStage';

/** Does what the word says. Gives back the word when it has a scene to play in the search. */
export function castWord({ keepsake, isLumos }: SpokenWord, spoken: string, who: string, notify: NotifyStatus): WordKeepsake | null {
  if (keepsake === 'race') {
    // Written in the notebook once it has begun.
    setRacing(true);
    return null;
  }
  if (keepsake === 'tower') {
    setStacking(true);
    return null;
  }
  if (keepsake === 'everyDie') {
    setThrowingAll(true);
    return null;
  }
  if (keepsake === 'nothing') {
    throwNoDie(spoken);
    return null;
  }
  if (keepsake === 'code') {
    writeOldCode();
    return null;
  }
  if (keepsake === 'forgotten') {
    if (getCollection().found.includes('forgotten')) notify(t('emptyMargin'), 'info');
    recordDeeds({ lastLines: 1 }, who);
    return null;
  }
  remember(keepsake, who);
  if (hasStage(keepsake)) return keepsake;
  if (keepsake === 'abracadabra') {
    turnIntoFrog();
    notify(t('secretFrog'), 'info', { icon: 'star' });
  }
  if (keepsake === 'yeepee') launchFireworks();
  if (keepsake === 'nox') {
    if (isLumos) notify(t(isNight() ? 'secretLumos' : 'secretLumosByDay'), 'info', { icon: 'star' });
    else notify(t('secretNox'), 'info', { icon: 'star' });
    setNight(!isLumos);
  }
  return null;
}
