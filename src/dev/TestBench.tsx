import {
  lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode,
} from 'react';
import {
  AT_REST, Campfire, CatPortrait, DAY_SIGHTS, Halt, MOODS, MovingPicture, NIGHT_SIGHTS, PixelAvatar, type Mood, type Pose,
} from '@/features/appearance';
import { isDead } from '@/features/character/model';
import {
  recordDeeds, remember, useCollection, VisitingCat, type WordKeepsake,
} from '@/features/collection';
import { KEEPSAKES, WORD_KEEPSAKES } from '@/features/collection/model/keepsakes';
import {
  checkRequest, DICE_SETS, useDice, type DiceSetId,
} from '@/features/dice';
import { TRIUMPH_LIGHT } from '@/features/dice/model/triumphLight';
import type { ThrownDie } from '@/features/dice/scene/diceThrow';
import {
  castWord, Credits, drawMoth, Hill, SecretStage, setMourning, useMagic,
} from '@/features/surprises';
import { BIOMES } from '@/features/surprises/race/scenery';
import { PLACE } from '@/features/surprises/race/engine';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import './TestBench.css';

const Race = lazy(() => import('@/features/surprises/race/Race'));

const COLLECTION_KEY = 'chroniques-des';
const BACKUP_KEY = 'chroniques-des-avant-essais';
/** A throw, its effect, and a breath before the next one. */
const TRIAL_MS = { reussite: 4300, echec: 3000 };

const SIGHT_NAMES = {
  shootingStars: 'Étoiles filantes', fullMoon: 'Pleine lune', northernLights: 'Aurore', dragon: 'Dragon', crow: 'Corbeau', butterfly: 'Papillon',
} as const;
const MOOD_NAMES: Record<Mood, string> = {
  joy: 'Joie (20)', shame: 'Honte (1)', blow: 'Coup reçu', healing: 'Soin', night: 'Nuit', fall: 'Chute à 0 PV', waking: 'Réveil', revived: 'Réveil sur un 20',
};
const WORD_NAMES: Record<WordKeepsake, string> = {
  meow: 'miaou', abracadabra: 'abracadabra', tavern: 'taverne', mimic: 'mimique', cheat: 'tricher', dracarys: 'dracarys', nox: 'nox', mellon: 'mellon', yeepee: 'yeepee', answer: '42', dog: 'pixel',
};
const PLACE_NAMES = ['Donjon', 'Village', 'Forêt', 'Plage', 'Antre'];

const HANDS = {
  alone: { label: 'Seul', others: [] },
  advantage: { label: 'Avantage', others: [{ sides: 20, value: 7, dropped: true }] },
  handful: { label: 'Avec d’autres dés', others: [{ sides: 4, value: 3, dropped: false }, { sides: 6, value: 5, dropped: false }, { sides: 8, value: 2, dropped: false }] },
} as const satisfies Record<string, { label: string; others: readonly ThrownDie[] }>;
type Hand = keyof typeof HANDS;

/** What the trials change in the notebook can be put back as it was. */
function keepCollection() {
  if (sessionStorage.getItem(BACKUP_KEY) === null) sessionStorage.setItem(BACKUP_KEY, localStorage.getItem(COLLECTION_KEY) ?? '');
}

function writeCollection(text: string) {
  if (text) localStorage.setItem(COLLECTION_KEY, text);
  else localStorage.removeItem(COLLECTION_KEY);
  // The page only listens to the other tabs: this is one of them.
  window.dispatchEvent(new StorageEvent('storage', { key: COLLECTION_KEY, storageArea: localStorage }));
}

function changeCollection(changes: Record<string, unknown>) {
  keepCollection();
  writeCollection(JSON.stringify({ ...JSON.parse(localStorage.getItem(COLLECTION_KEY) ?? '{}'), ...changes }));
}

/** The next d20 of the app falls on this face. */
function withFace(face: number, throwDice: () => void) {
  const { random } = Math;
  let isFirst = true;
  Math.random = () => {
    const value = isFirst ? (face - 0.5) / 20 : 0.5;
    isFirst = false;
    return value;
  };
  try {
    throwDice();
  } finally {
    Math.random = random;
  }
}

interface Trial {
  key: number;
  critical: 'reussite' | 'echec';
  /** The first one is played, the others wait for their turn. */
  sets: readonly DiceSetId[];
}

/** The dice of the app on a table apart: nothing is written, neither on the sheet nor in its log. */
function TrialTable({
  set, critical, hand, onEnd,
}: { set: DiceSetId; critical: Trial['critical']; hand: Hand; onEnd: () => void }) {
  const table = useRef<HTMLDivElement>(null);
  const end = useRef(onEnd);
  end.current = onEnd;
  const [hasLanded, setHasLanded] = useState(false);
  useEffect(() => {
    let stop = () => {};
    let isGone = false;
    import('@/features/dice/scene/diceThrow').then(({ createDiceThrow }) => {
      if (isGone || !table.current) return;
      let timer = 0;
      const thrown = createDiceThrow(table.current, [{ sides: 20, value: critical === 'reussite' ? 20 : 1, dropped: false }, ...HANDS[hand].others], {
        critical, reducedMotion: false, manual: false, power: 1, spin: 1, size: 1, set,
      });
      thrown.play(() => {
        setHasLanded(true);
        timer = window.setTimeout(() => end.current(), TRIAL_MS[critical]);
      }, () => {});
      stop = () => {
        window.clearTimeout(timer);
        thrown.destroy();
      };
    });
    return () => {
      isGone = true;
      stop();
    };
  }, [set, critical, hand]);
  return (
    <div className="bench-table">
      <div className="dice-backdrop" data-settled={hasLanded} data-critique={hasLanded ? critical : undefined} style={{ '--triumph': TRIUMPH_LIGHT[set] } as CSSProperties} />
      <div className="bench-dice" ref={table} />
      <p>{t(DICE_SETS.find(({ id }) => id === set)?.nameKey ?? 'gemDice')}</p>
    </div>
  );
}

/** One mood of the portrait, from its first pose to the last. */
function PlayedMood({ mood }: { mood: Mood }) {
  const { data } = useSheet();
  const [pose, setPose] = useState<Pose>(AT_REST);
  useEffect(() => {
    let timer = 0;
    const play = (index: number) => {
      const [beat, duration] = MOODS[mood][index] ?? [AT_REST, 0];
      setPose(beat);
      if (duration) timer = window.setTimeout(() => play(index + 1), duration);
    };
    play(0);
    return () => window.clearTimeout(timer);
  }, [mood]);
  return <PixelAvatar data={{ ...data, points_vie_actuel: mood === 'fall' ? '0' : data.points_vie_max }} pose={pose} />;
}

/** Every animation and every secret, one click away. Loaded by the development server alone. */
export default function TestBench({ notify, onOpenNotebook }: { notify: NotifyStatus; onOpenNotebook: () => void }) {
  const { data } = useSheet();
  const { roll } = useDice();
  const { hasCat, cat } = useCollection();
  const { isMourning } = useMagic();
  const [isOpen, setIsOpen] = useState(false);
  const [stage, setStage] = useState<{ key: number; content: ReactNode } | null>(null);
  const [trial, setTrial] = useState<Trial | null>(null);
  const [hand, setHand] = useState<Hand>('alone');
  const [raceFrom, setRaceFrom] = useState<number | null>(null);
  const [isEnding, setIsEnding] = useState(false);
  const [visits, setVisits] = useState(0);

  if (!isOpen) return <button type="button" className="bench-open" onClick={() => setIsOpen(true)}>Tests</button>;

  const companion = hasCat ? cat : null;
  const show = (content: ReactNode) => setStage((last) => ({ key: (last?.key ?? 0) + 1, content }));
  const tryDice = (critical: Trial['critical'], sets: readonly DiceSetId[]) => setTrial((last) => ({ key: (last?.key ?? 0) + 1, critical, sets }));
  const goOn = () => setTrial((last) => (last && last.sets.length > 1 ? { ...last, key: last.key + 1, sets: last.sets.slice(1) } : null));
  const throwForReal = (face: number) => {
    keepCollection();
    withFace(face, () => roll(checkRequest('Essai', 0)));
  };
  const say = (keepsake: WordKeepsake, isLumos?: true) => {
    keepCollection();
    const word = castWord({ keepsake, isLumos }, '', notify);
    if (word) show(<SecretStage word={word} />);
    else setStage(null);
  };
  const button = (label: string, onClick: () => void, isPressed?: boolean) => <button key={label} type="button" aria-pressed={isPressed} onClick={onClick}>{label}</button>;
  const isPlaying = (critical: Trial['critical'], set: DiceSetId) => trial?.critical === critical && trial.sets[0] === set;

  return (
    <>
      <section className="bench" data-busy={trial !== null || undefined} aria-label="Banc d’essai">
        <header>
          <b>Tests</b>
          {(stage || trial) && button('Arrêter', () => { setStage(null); setTrial(null); })}
          {button('Réduire', () => setIsOpen(false))}
        </header>
        <div className="bench-stage" key={stage?.key}>{stage?.content}</div>
        <div className="bench-body">
          <h4>Un 20 naturel, jeu par jeu</h4>
          <div>{(Object.keys(HANDS) as Hand[]).map((name) => button(HANDS[name].label, () => setHand(name), hand === name))}</div>
          <div>
            {DICE_SETS.map(({ id, nameKey }) => button(t(nameKey), () => tryDice('reussite', [id]), isPlaying('reussite', id)))}
            {button('Les seize à la suite', () => tryDice('reussite', DICE_SETS.map(({ id }) => id)))}
          </div>
          <p>Rien ne s’écrit : ni sur la fiche, ni dans l’historique, ni dans vos trouvailles.</p>
          <h4>Un vrai lancer, avec sa carte de résultat</h4>
          <div>
            {button('20', () => throwForReal(20))}
            {button('1', () => throwForReal(1))}
          </div>
          <p>Avec les dés de la fiche. Deux « 1 » de suite, et le dé va au cachot.</p>
          <h4>La course</h4>
          <div>
            {BIOMES.map((_, index) => button(PLACE_NAMES[index], () => setRaceFrom(index * PLACE)))}
            {button('À pleine vitesse', () => setRaceFrom(BIOMES.length * PLACE))}
          </div>
          <p>Seule une course partie du donjon compte pour le record.</p>
          <h4>Mots de la recherche</h4>
          <div>
            {WORD_KEEPSAKES.map((word) => button(WORD_NAMES[word], () => say(word)))}
            {button('lumos', () => say('nox', true))}
          </div>
          <h4>Repos</h4>
          <div>
            {button('Bivouac', () => show(<Campfire data={data} cat={companion} watcher={0.6} onTreat={() => notify('Guimauve', 'info')} />))}
            {button('Pause', () => show(<Halt data={data} cat={companion} bites={0} />))}
            {NIGHT_SIGHTS.map((sight) => button(SIGHT_NAMES[sight], () => show(<Campfire data={data} cat={companion} sight={sight} />)))}
            {DAY_SIGHTS.map((sight) => button(SIGHT_NAMES[sight], () => show(<Halt data={data} cat={companion} bites={0} sight={sight} />)))}
          </div>
          <p>Touchez le feu du bivouac : dix fois pour la guimauve, vingt-six pour la brûler.</p>
          <h4>Le chat</h4>
          <div>
            {button(hasCat ? 'Le renvoyer dans les bois' : 'L’apprivoiser', () => changeCollection({ hasCat: !hasCat }))}
            {button('Visite', () => setVisits((count) => count + 1))}
            {button('Chez lui', () => show(<CatPortrait cat={cat} label="Le chat" />))}
          </div>
          <h4>Portrait</h4>
          <div>
            {(Object.keys(MOODS) as Mood[]).map((mood) => button(MOOD_NAMES[mood], () => show(<PlayedMood mood={mood} />)))}
            {['Minsc', 'Vecna'].map((name) => button(name, () => show(<PixelAvatar data={{ ...data, nom_personnage: name }} />)))}
          </div>
          <h4>Scènes</h4>
          <div>
            {button('La colline', () => { keepCollection(); setMourning(true); })}
            {button('Générique', () => { keepCollection(); setIsEnding(true); })}
            {button('Bourse vide', () => show(<MovingPicture className="moth-flight" label="Une mite" draw={drawMoth} stillAt={10} />))}
            {button('Trouver des dés', () => {
              changeCollection({ found: [], deeds: {} });
              recordDeeds({ naturalOnes: 10 });
            })}
          </div>
          <h4>Le carnet</h4>
          <div>
            {button('Ouvrir', onOpenNotebook)}
            {button('Remplir', () => { keepCollection(); KEEPSAKES.forEach((keepsake) => remember(keepsake, String(data.nom_personnage ?? ''))); })}
            {button('Vider', () => changeCollection({ memories: {}, race: null }))}
            {button('Remettre mes trouvailles', () => {
              const kept = sessionStorage.getItem(BACKUP_KEY);
              if (kept !== null) writeCollection(kept);
              sessionStorage.removeItem(BACKUP_KEY);
            })}
          </div>
          <p>Hors des 20 du haut, les essais comptent dans vos trouvailles. Le dernier bouton les remet comme avant le premier essai.</p>
        </div>
      </section>
      {trial && <TrialTable key={trial.key} set={trial.sets[0]} critical={trial.critical} hand={hand} onEnd={goOn} />}
      {visits > 0 && <VisitingCat key={visits} look={cat} isWelcome onGone={() => setVisits(0)} />}
      {/* The page shows it by itself for who has really died. */}
      {isMourning && !isDead(data) && <Hill notify={notify} />}
      {isEnding && <Credits onClose={() => setIsEnding(false)} />}
      {raceFrom !== null && <Suspense><Race from={raceFrom} onClose={() => setRaceFrom(null)} /></Suspense>}
    </>
  );
}
