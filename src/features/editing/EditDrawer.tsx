import {
  useEffect, useRef, useState, type ReactNode,
} from 'react';
import {
  afterLevelUp, afterLongRest, afterShortRest, averageHitDie, characterLevel, hitDieSides, levelHitPoints, nextLevel,
} from '@/features/character/model';
import { attunementLimit } from '@/features/inventory';
import { t, type TranslationKey } from '@/shared/i18n';
import { ABILITIES } from '@/shared/sheet/abilities';
import { COIN_TYPES } from '@/shared/sheet/currency';
import type { EditTarget } from '@/shared/sheet/editing';
import { withRowRemoved } from '@/shared/sheet/model';
import {
  filledRows, ROW_LISTS, rowTitleField, type RowListKey,
} from '@/shared/sheet/rowLists';
import { useSheet, useSheetField } from '@/shared/sheet/SheetContext';
import type { SheetData } from '@/shared/sheet/types';
import Icon from '@/shared/ui/common/Icon';
import { encyclopediaLink } from '@/shared/utils/encyclopediaLink';
import { NumberLine, Section, Write } from './fields';
import CastingPanel from './panels/CastingPanel';
import {
  AbilityPanel, DefensePanel, HitPointsPanel, IdentityPanel, PortraitPanel, ProficienciesPanel, SkillsPanel, StoryPanel,
} from './panels/CharacterPanels';
import FeaturePanel from './panels/FeaturePanel';
import ItemPanel from './panels/ItemPanel';
import {
  levelDraftHitPoints, LevelGainedPanel, LevelUpPanel, type LevelDraft,
} from './panels/LevelPanels';
import OrderPanel from './panels/OrderPanel';
import QuestPanel from './panels/QuestPanel';
import RestPanel from './panels/RestPanel';
import SpellPanel from './panels/SpellPanel';
import StatesPanel from './panels/StatesPanel';
import WeaponPanel from './panels/WeaponPanel';

export type DrawerSide = 'left' | 'right';

interface EditDrawerProps {
  target: EditTarget;
  side: DrawerSide;
  /** A row that was just created: its name comes first, and it can still be given up. */
  isNew: boolean;
  /** The panels it was reached from, the closest last. */
  trail: EditTarget[];
  backFrom?: EditTarget;
  onGoTo: (target: EditTarget) => void;
  onGoBack: () => void;
  /** Opens a new row, and comes back here afterwards. */
  onAddRow: (list: RowListKey) => void;
  /** Puts the sheet back as it was when the panel opened. */
  onCancel: () => void;
  onClose: () => void;
}

const TITLES: Partial<Record<EditTarget['kind'], TranslationKey>> = {
  identity: 'character',
  portrait: 'portrait',
  hitPoints: 'hitPointsLabel',
  defense: 'defenseAndSpeed',
  skills: 'skills',
  casting: 'spellcasting',
  coins: 'coins',
  bagNotes: 'bagNotes',
  story: 'personality',
  notes: 'notes',
  proficiencies: 'proficiencies',
  shortRest: 'shortRest',
  longRest: 'longRest',
  states: 'editStates',
  levelUp: 'levelUp',
};

function LinkedItemPanel({ row }: { row: number }) {
  const [name] = useSheetField(rowTitleField('liens_magiques', row));
  const { data } = useSheet();
  const [count, limit] = [filledRows(data, 'liens_magiques').length, attunementLimit(data)];
  return (
    <>
      <Section><p className="aside">{count > limit ? t('attunementFull', { count, limit }) : t('attunementHint', { limit })}</p></Section>
      <Section><p className="aside">{name.trim() ? <a href={encyclopediaLink(name.trim())} target="_blank" rel="noreferrer">{t('seeOnAidedd')}</a> : t('magicItemHint')}</p></Section>
    </>
  );
}

interface PanelOptions {
  isNew: boolean;
  goTo: (target: EditTarget) => void;
  onAddRow: (list: RowListKey) => void;
  levelDraft: LevelDraft;
  setLevelDraft: (draft: LevelDraft) => void;
}

function panelOf(target: EditTarget, {
  isNew, goTo, onAddRow, levelDraft, setLevelDraft,
}: PanelOptions): ReactNode {
  switch (target.kind) {
    case 'row': {
      const { row } = target;
      switch (target.list) {
        case 'armes': return <WeaponPanel row={row} isNew={isNew} />;
        case 'capacites': return <FeaturePanel row={row} isNew={isNew} />;
        case 'sorts': return <SpellPanel row={row} isNew={isNew} />;
        case 'inventaire': return <ItemPanel row={row} />;
        case 'quetes': return <QuestPanel row={row} />;
        default: return <LinkedItemPanel row={row} />;
      }
    }
    case 'order': return <OrderPanel list={target.list} />;
    case 'ability': return <AbilityPanel ability={target.ability} goTo={goTo} />;
    case 'identity': return <IdentityPanel goTo={goTo} />;
    case 'portrait': return <PortraitPanel />;
    case 'hitPoints': return <HitPointsPanel />;
    case 'defense': return <DefensePanel />;
    case 'skills': return <SkillsPanel />;
    case 'casting': return <CastingPanel />;
    case 'coins': return <Section>{[...COIN_TYPES].reverse().map((coin) => <NumberLine key={coin} label={t(coin)} field={coin} mark={<i className="coin" data-coin={coin} aria-hidden="true" />} />)}</Section>;
    case 'bagNotes': return <Section><Write tall label={t('bagNotes')} field="equipement" placeholder={t('bagNotesHint')} /></Section>;
    case 'proficiencies': return <ProficienciesPanel />;
    case 'notes': return <Section><Write tall label={t('notes')} field="notes" placeholder={t('notesHint')} /></Section>;
    case 'story': return <StoryPanel />;
    case 'states': return <StatesPanel />;
    case 'levelUp': return <LevelUpPanel draft={levelDraft} onChange={setLevelDraft} />;
    case 'levelGained': return <LevelGainedPanel goTo={goTo} onAddRow={onAddRow} />;
    default: return <RestPanel long={target.kind === 'longRest'} />;
  }
}

function titleOf(target: EditTarget, data: SheetData) {
  if (target.kind === 'levelGained') return t('levelEarned', { level: characterLevel(data) });
  if (target.kind === 'row') return t(ROW_LISTS[target.list].nameKey);
  if (target.kind === 'ability') return t(ABILITIES.find(({ key }) => key === target.ability)?.labelKey ?? 'ability');
  if (target.kind === 'order') return t('orderTitle');
  return t(TITLES[target.kind] ?? 'modify');
}

/** The name is the title of the panel, and it is edited where it is read. */
function NameField({ field, label }: { field: string; label: string }) {
  const [name, setName] = useSheetField(field);
  return <input className="drawer-name" data-edit-field={field} value={name} aria-label={label} placeholder={label} autoComplete="off" onChange={(event) => setName(event.target.value)} />;
}

/** Two clicks to remove a row: what it holds could not be typed again. */
function RemoveRow({ target, onRemoved }: { target: Extract<EditTarget, { kind: 'row' }>; onRemoved: () => void }) {
  const { apply } = useSheet();
  const [asking, setAsking] = useState(false);
  const { list, removeKey } = ROW_LISTS[target.list];
  if (!asking) return <button type="button" className="remove" onClick={() => setAsking(true)}>{t(removeKey)}</button>;
  return (
    <div className="removing" role="alert">
      <span>{t('removeForGood')}</span>
      <button
        type="button"
        className="danger"
        onClick={() => {
          onRemoved();
          apply((sheet) => withRowRemoved(sheet, list, target.row));
        }}
      >
        {t('deleteRow')}
      </button>
      <button type="button" className="quiet" onClick={() => setAsking(false)}>{t('keepRow')}</button>
    </div>
  );
}

/** One subject at a time, beside what it changes: the sheet follows every keystroke. */
export default function EditDrawer({
  target, side, isNew, trail, backFrom, onGoTo, onGoBack, onAddRow, onCancel, onClose,
}: EditDrawerProps) {
  const { data, apply } = useSheet();
  const panel = useRef<HTMLElement>(null);
  const [typedLevel, setTypedLevel] = useState<LevelDraft | null>(null);
  const usualDie = hitDieSides(data);
  const levelDraft = typedLevel ?? { sides: usualDie, hitPoints: String(levelHitPoints(data, averageHitDie(usualDie))) };
  const isRest = target.kind === 'shortRest' || target.kind === 'longRest';
  // The six abilities share a panel: going from one to the next keeps the focus where it is.
  const key = target.kind === 'row' ? `${target.list}-${target.row}` : target.kind;
  let name: { field: string; label: string } | null = null;
  if (target.kind === 'row') name = { field: rowTitleField(target.list, target.row), label: t(ROW_LISTS[target.list].nameKey) };
  if (target.kind === 'identity') name = { field: 'nom_personnage', label: t('characterName') };

  useEffect(() => {
    const opener = document.activeElement;
    // A keyboard on the screen would hide the panel: only a new row waits for its name.
    const title = isNew ? panel.current?.querySelector<HTMLElement>('.drawer-name') : null;
    (title ?? panel.current)?.focus({ preventScroll: true });
    // Back from another panel, where it was left.
    if (backFrom) panel.current?.querySelector<HTMLElement>(`[data-leads-to="${backFrom.kind === 'row' ? backFrom.list : backFrom.kind}"]`)?.focus();
    return () => { if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true }); };
  }, [key, isNew, backFrom]);

  const previous = trail.at(-1);
  const next = nextLevel(data);
  const finish = () => {
    if (isRest) apply(target.kind === 'longRest' ? afterLongRest : afterShortRest);
    if (target.kind === 'levelUp' && next) {
      apply((sheet) => afterLevelUp(sheet, { sides: levelDraft.sides, hitPoints: levelDraftHitPoints(levelDraft) }));
      setTypedLevel(null);
      onGoTo({ kind: 'levelGained' });
    } else if (isNew && previous) onGoBack();
    else onClose();
  };
  let done = t(isNew ? 'add' : 'done');
  if (target.kind === 'levelUp' && next) done = t('levelUpTo', { level: next });
  if (isRest) done = t(target.kind === 'longRest' ? 'finishLongRest' : 'finishShortRest');

  return (
    <section
      ref={panel}
      id="edit-drawer"
      className="drawer"
      role="dialog"
      tabIndex={-1}
      aria-label={name?.label ?? titleOf(target, data)}
      data-kind={target.kind}
      data-side={side}
    >
      <header>
        {previous && (
          <button type="button" className="drawer-back" aria-label={t('backTo', { name: titleOf(previous, data) })} onClick={onGoBack}>
            <Icon name="back" />
            {titleOf(previous, data)}
          </button>
        )}
        {name ? <NameField key={name.field} {...name} /> : <h2>{titleOf(target, data)}</h2>}
      </header>
      <div className="drawer-body" key={key}>
        {panelOf(target, {
          isNew, goTo: onGoTo, onAddRow, levelDraft, setLevelDraft: setTypedLevel,
        })}
        {target.kind === 'row' && !isNew && <RemoveRow target={target} onRemoved={onClose} />}
      </div>
      <footer>
        {/* The level is already taken: undoing it is one step back in the history. */}
        {target.kind !== 'levelGained' && <button type="button" className="secondary" onClick={onCancel}>{t('cancel')}</button>}
        <button type="button" className="primary" onClick={finish}>{done}</button>
      </footer>
    </section>
  );
}
