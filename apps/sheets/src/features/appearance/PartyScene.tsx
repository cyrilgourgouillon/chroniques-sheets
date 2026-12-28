import {
  useEffect, useMemo, useRef, type CSSProperties,
} from 'react';
import { t, type TranslationKey } from '@/shared/i18n';
import { nameOf } from '@/shared/sheet/companions';
import type { SheetData } from '@/shared/sheet/types';
import Icon from '@/shared/ui/common/Icon';
import MovingPicture from './MovingPicture';
import type { CatLook } from './pixels/cat';
import { atEase } from './partyPhoto';
import {
  headAt, setUpParty, type PartyMoment, type PlaceName,
} from './pixels/party/party';
import { PARTY, SEATS } from './pixels/party/place';

export interface Toast {
  who: NonNullable<PartyMoment['toasting']>;
  /** Changes with each toast, even from the same guest. */
  id: number;
}

interface PartySceneProps {
  /** The character first, then the friends. */
  people: readonly SheetData[];
  place?: PlaceName;
  cat: CatLook | null;
  toast?: Toast | null;
  /** Without it, the heads do not answer. */
  onToast?: (seat: number) => void;
  /** Somebody for the empty chair. Once the bench is full, there is none to show. */
  onInvite?: () => void;
}

const percent = (share: number) => `${share * 100}%`;
const percentOf = (x: number) => (x / PARTY.width) * 100;
const placeOf = (seat: number): CSSProperties => {
  const head = headAt(seat);
  return {
    left: percent(head.left), top: percent(head.top), width: percent(head.width), height: percent(head.height),
  };
};
const LABELS = {
  inn: 'companionsScene', snow: 'partyInSnow', bivouac: 'partyInCamp', village: 'partyInVillage', dungeon: 'partyInDungeon', peak: 'partyOnPeak', baths: 'partyInBaths', totality: 'partyUnderEclipse',
} as const satisfies Record<PlaceName, TranslationKey>;
/** Who is there, and where, in words. */
export function describeParty(people: readonly SheetData[], place: PlaceName) {
  const names = people.map((one) => nameOf(one) || t('unnamed'));
  return t(place === 'inn' && names.length === 1 ? 'companionsSceneAlone' : LABELS[place], { names: names.join(', ') });
}

/** The whole party in the same place, most often around a table. A touch, and one of them raises their mug. */
export default function PartyScene({
  people, place = 'inn', cat, toast = null, onToast, onInvite,
}: PartySceneProps) {
  const clock = useRef(0);
  const raised = useRef<{ who: Toast['who']; at: number }>({ who: 'all', at: -Infinity });
  useEffect(() => { if (toast) raised.current = { who: toast.who, at: clock.current }; }, [toast]);
  const draw = useMemo(() => {
    const party = setUpParty(people.map(atEase), place);
    return (tick: number) => {
      clock.current = tick;
      return party({
        tick, sinceToast: tick - raised.current.at, toasting: raised.current.who, cat,
      });
    };
  }, [people, place, cat]);
  const names = people.map((one) => nameOf(one) || t('unnamed'));
  // Who sits in front is touched before who stands behind.
  const seats = people.map((_, seat) => seat).sort((one, other) => Number(SEATS[other].isBehind) - Number(SEATS[one].isBehind));
  return (
    <div className="party">
      <MovingPicture className="party-scene" label={describeParty(people, place)} draw={draw} stillAt={4} />
      {onToast && seats.map((seat) => (
        <button key={seat} type="button" tabIndex={-1} className="party-seat" style={placeOf(seat)} aria-label={place === 'dungeon' || place === 'peak' ? names[seat] : t('toastFrom', { name: names[seat] })} onClick={() => onToast(seat)}>
          {/* Near an edge, the name leans toward the middle. */}
          <span aria-hidden="true" style={{ translate: `${-percentOf(SEATS[seat].x)}% 0` }}>{names[seat]}</span>
        </button>
      ))}
      {onInvite && place === 'inn' && SEATS[people.length]?.isBehind === false && (
        <button type="button" tabIndex={-1} className="party-seat party-seat--free" style={placeOf(people.length)} aria-label={t('inviteCompanion')} title={t('inviteCompanion')} onClick={onInvite}>
          <Icon name="add" />
        </button>
      )}
    </div>
  );
}
