import {
  useDeferredValue, useId, useRef, useState, type CSSProperties, type ReactNode,
} from 'react';
import { Segments } from '@chroniques/ui/controls';
import {
  chosenRace, clothingColorOf, modelColors, raceOf, sceneFor, textOf, usualOf, type Fields,
} from '../appearance';
import {
  BEARDS, BOTTOMS, FRAMES, GAZES, GENDERS, HAIRSTYLES, HATS, MOODS, OBJECTS, OVERS, PLACES, RACES, SECOND_OBJECTS, TOPS,
} from '../choices';
import {
  CLOTHES, CLOTHING_COLORS, colorIn, HAIR_COLORS, OBJECT_COLORS, SKIN_COLORS, type Swatch,
} from '../colors';
import {
  nameIn, say, type Answer, type Language, type Name,
} from '../names';
import { metalOf } from '../pixels/frame';
import {
  canBePainted, holdsBoth, isOfTheTop, makingColor,
} from '../pixels/held';
import { overColor } from '../pixels/outfit';
import { Picture } from './Picture';
import { Question } from './Question';
import { scrollerOf } from './scrollerOf';

const PARTS = [
  { value: 'face', label: say('Portrait', 'Portrait') },
  { value: 'clothes', label: say('Tenue', 'Outfit') },
  { value: 'items', label: say('Accessoires', 'Accessories') },
  { value: 'place', label: say('Décor', 'Setting') },
] as const;
export type Part = (typeof PARTS)[number]['value'];
/** The fields of each part, for who changes them all at once. */
export const PART_FIELDS: Record<Part, readonly string[]> = {
  face: ['avatar_mood', 'avatar_skin_color', 'avatar_hair_color', 'avatar_hair_style', 'avatar_beard_style'],
  clothes: ['avatar_shirt_style', 'avatar_shirt_color', 'avatar_trousers_style', 'avatar_trousers_color', 'avatar_over', 'avatar_over_color'],
  items: ['avatar_hat_style', 'avatar_hat_color', 'avatar_glasses', 'avatar_weapon', 'avatar_weapon_color', 'avatar_second_item', 'avatar_second_item_color'],
  place: ['avatar_scene'],
};

const WORDS = {
  parts: say('Partie du personnage', 'Part of the character'),
  mood: say('Émotion', 'Mood'),
  usualMood: say('Habituelle', 'Usual'),
  race: say('Espèce', 'Species'),
  gender: say('Genre', 'Gender'),
  skin: say('Peau', 'Skin'),
  scales: say('Écailles', 'Scales'),
  hair: say('Coiffure', 'Hairstyle'),
  beard: say('Barbe', 'Beard'),
  top: say('Haut', 'Top'),
  over: say('Par-dessus', 'Over it'),
  bottom: say('Jambes', 'Legs'),
  main: say('Dans une main', 'In one hand'),
  second: say('Dans l’autre main', 'In the other hand'),
  hat: say('Sur la tête', 'On the head'),
  gaze: say('Sur le visage', 'On the face'),
  place: say('Lieu', 'Place'),
  frame: say('Cadre', 'Frame'),
  color: say('Couleur', 'Color'),
  stone: say('Pierre', 'Stone'),
  fromSpecies: say('Selon l’espèce', 'From the species'),
  fromClass: say('Selon la classe', 'From the class'),
  bothHands: say('Les deux mains sont prises.', 'Both hands are taken.'),
  frameFollows: say(
    'Le cadre suit le niveau : bronze, argent au niveau 5, or au niveau 11, puis violet au niveau 17.',
    'The frame follows the level: bronze, silver at level 5, gold at level 11, then violet at level 17.',
  ),
} as const;
const SHUFFLE: Record<Part, Name> = {
  face: say('Un autre visage au hasard', 'Another face at random'),
  clothes: say('Une autre tenue au hasard', 'Another outfit at random'),
  items: say('D’autres accessoires au hasard', 'Other accessories at random'),
  place: say('Un autre décor au hasard', 'Another setting at random'),
};

interface PortraitEditorProps {
  fields: Fields;
  language: Language;
  onChange: (more: Record<string, string>) => void;
  /** A sheet can answer for the player: from the species, from the class. Its frame follows the level. */
  isOfASheet?: boolean;
  /** What stays in sight above the parts, such as the character on a page that hides them. */
  head?: ReactNode;
  /** Draws a whole part again. */
  onShuffle?: (part: Part) => void;
  /** One more part, that belongs to the application. */
  more?: { label: string; content: ReactNode };
}

/** Every answer of the workshop, one question at a time. The character is shown with each choice: it is easier to pick than a name. */
export function PortraitEditor({
  fields, language, onChange, isOfASheet = false, head, onShuffle, more,
}: PortraitEditorProps) {
  const group = useId();
  const editor = useRef<HTMLDivElement>(null);
  const [part, setPart] = useState<Part | 'more'>('face');
  const [open, setOpen] = useState<string | null>('mood');
  /** The large portrait follows at once, and the small ones when there is time. */
  const settled = useDeferredValue(fields);
  const isFeminine = fields.avatar_gender === 'female';
  const race = raceOf(fields).value;
  const isScaly = race === 'dragonborn';
  const usual = usualOf(fields);
  const model = modelColors(fields);
  const word = (words: Name) => words[language];
  const pick = (field: string, value: string) => { if (textOf(fields[field]) !== value) onChange({ [field]: value }); };

  /** Another part starts from its top, even if the one before was read further down. */
  const turnTo = (next: Part | 'more') => {
    const { current } = editor;
    const edge = current && scrollerOf(current)?.getBoundingClientRect().top;
    if (current && edge && current.getBoundingClientRect().top < edge) current.scrollIntoView({ block: 'start' });
    setPart(next);
    setOpen({
      face: 'mood', clothes: 'top', items: 'main', place: 'place', more: null,
    }[next]);
  };

  interface Faces { field: string; label: Name; answers: readonly Answer[]; chosen: string; isBust?: boolean; isFew?: boolean }
  const faces = ({
    field, label, answers, chosen, isBust = false, isFew = false,
  }: Faces) => (
    <div className="answer-faces" role="radiogroup" aria-label={word(label)} data-few={isFew || undefined}>
      {answers.map((answer) => (
        <label key={answer.value}>
          <input type="radio" name={`${group}-${field}`} checked={chosen === answer.value} onChange={() => pick(field, answer.value)} />
          <Picture isSmall kind={isBust ? 'bust' : 'portrait'} fields={{ ...settled, [field]: answer.value }} />
          <b>{nameIn(language, answer, isFeminine)}</b>
        </label>
      ))}
    </div>
  );

  interface Colors { field: string; label: Name; swatches: readonly Swatch[]; chosen: string; own?: string }
  const colors = ({
    field, label, swatches, chosen, own,
  }: Colors) => {
    const known = swatches.find(({ value }) => value === chosen) ?? swatches[0];
    return (
      <fieldset className="answer-colors">
        <legend>
          {word(label)}
          <span>{word(known.label)}</span>
        </legend>
        <div>
          {swatches.map(({ value, label: called, color }) => (
            <button key={value} type="button" data-own={color ? undefined : true} style={{ '--swatch': color ?? own } as CSSProperties} aria-label={word(called)} title={word(called)} aria-pressed={known.value === value} onClick={() => pick(field, value)} />
          ))}
        </div>
      </fieldset>
    );
  };

  interface Asked extends Faces { id: string; color?: string; after?: ReactNode; instead?: ReactNode }
  const question = ({
    id, color, after, instead, ...asked
  }: Asked) => {
    const answer = asked.answers.find(({ value }) => value === asked.chosen);
    return (
      <Question key={id} title={word(asked.label)} answer={instead || !answer ? '' : nameIn(language, answer, isFeminine)} color={instead ? undefined : color} isOpen={open === id} onToggle={() => setOpen(open === id ? null : id)}>
        {instead ?? (
          <>
            {faces(asked)}
            {after}
          </>
        )}
      </Question>
    );
  };

  /** The code in the sheet when it is one of the answers, or else the usual one. */
  const chosenIn = (answers: readonly Answer[], field: string, otherwise: string) => (answers.some(({ value }) => value === fields[field]) ? textOf(fields[field]) : otherwise);
  const followed = (value: string, label: Name): Answer[] => (isOfASheet ? [{ value, label }] : []);
  const shirt = clothingColorOf(fields.avatar_shirt_color, 'teal');
  const trousers = clothingColorOf(fields.avatar_trousers_color, 'plum');
  const hatColor = clothingColorOf(fields.avatar_hat_color, 'gold');
  /** The colour of an object: that of its making until it is given another. */
  const painted = (field: string, own?: string) => {
    const chosen = chosenIn(OBJECT_COLORS, field, 'default');
    return { chosen, own, color: colorIn(OBJECT_COLORS, chosen) ?? own };
  };
  const objectOf = (field: string) => {
    const object = textOf(fields[field]);
    return canBePainted(object) ? painted(`${field}_color`, isOfTheTop(object) ? CLOTHING_COLORS[shirt].color : makingColor(object)) : null;
  };
  const objectColors = (field: string, paint: ReturnType<typeof objectOf>, label: Name = WORDS.color) => paint && colors({
    field: `${field}_color`, label, swatches: OBJECT_COLORS, chosen: paint.chosen, own: paint.own,
  });

  const main = chosenIn(OBJECTS, 'avatar_weapon', 'none');
  const over = chosenIn(OVERS, 'avatar_over', 'none');
  const hat = chosenIn(HATS, 'avatar_hat_style', 'none');
  const beard = chosenIn(BEARDS, 'avatar_beard_style', isOfASheet ? 'default' : usual.beardStyle);
  const hairColor = chosenIn(HAIR_COLORS as readonly Answer[], 'avatar_hair_color', 'default');
  const skinColor = chosenIn(SKIN_COLORS as readonly Answer[], 'avatar_skin_color', 'default');
  const [mainPaint, secondPaint] = [objectOf('avatar_weapon'), objectOf('avatar_second_item')];
  const overPaint = over === 'none' ? null : painted('avatar_over_color', overColor(over));
  const hairColors = colors({
    field: 'avatar_hair_color', label: WORDS.color, swatches: HAIR_COLORS, chosen: hairColor, own: model.hair,
  });

  return (
    <div className="portrait-editor" ref={editor}>
      <div className="portrait-editor-parts">
        {head}
        <Segments
          label={word(WORDS.parts)}
          value={part}
          options={[...PARTS.map(({ value, label }) => ({ value: value as Part | 'more', label: word(label) })), ...(more ? [{ value: 'more' as const, label: more.label }] : [])]}
          onPick={turnTo}
        />
      </div>
      <div className="portrait-editor-body" key={part}>
        {onShuffle && part !== 'more' && <button type="button" className="framed" onClick={() => onShuffle(part)}>{word(SHUFFLE[part])}</button>}
        {part === 'face' && (
          <>
            {question({
              id: 'mood', field: 'avatar_mood', label: WORDS.mood, answers: [...followed('default', WORDS.usualMood), ...MOODS], chosen: chosenIn(MOODS, 'avatar_mood', 'default'), isBust: true, isFew: !isOfASheet,
            })}
            {question({
              id: 'race',
              field: 'avatar_race',
              label: WORDS.race,
              answers: [...followed('auto', WORDS.fromSpecies), ...RACES],
              chosen: isOfASheet ? chosenRace(fields.avatar_race) : race,
              isBust: true,
              color: colorIn(SKIN_COLORS, skinColor) ?? model.skin,
              after: (
                <>
                  <Segments label={word(WORDS.gender)} value={isFeminine ? 'female' : 'male'} options={GENDERS.map(({ value, label }) => ({ value, label: word(label) }))} onPick={(value) => pick('avatar_gender', value)} />
                  {colors({
                    field: 'avatar_skin_color', label: isScaly ? WORDS.scales : WORDS.skin, swatches: SKIN_COLORS, chosen: skinColor, own: model.skin,
                  })}
                </>
              ),
            })}
            {!isScaly && question({
              id: 'hair', field: 'avatar_hair_style', label: WORDS.hair, answers: [...followed('default', WORDS.fromSpecies), ...HAIRSTYLES], chosen: chosenIn(HAIRSTYLES, 'avatar_hair_style', isOfASheet ? 'default' : usual.hairStyle), isBust: true, color: colorIn(HAIR_COLORS, hairColor) ?? model.hair, after: hairColors,
            })}
            {/* The longest ones reach the belt. Scales grow no hair: only a beard has a colour of its own. */}
            {question({
              id: 'beard', field: 'avatar_beard_style', label: WORDS.beard, answers: [...followed('default', WORDS.fromSpecies), ...BEARDS], chosen: beard, after: isScaly && !['none', 'default'].includes(beard) && hairColors,
            })}
          </>
        )}
        {part === 'clothes' && (
          <>
            {question({
              id: 'top',
              field: 'avatar_shirt_style',
              label: WORDS.top,
              answers: TOPS,
              chosen: chosenIn(TOPS, 'avatar_shirt_style', 'tunic'),
              color: CLOTHING_COLORS[shirt].color,
              after: colors({
                field: 'avatar_shirt_color', label: WORDS.color, swatches: CLOTHES, chosen: shirt,
              }),
            })}
            {question({
              id: 'over', field: 'avatar_over', label: WORDS.over, answers: OVERS, chosen: over, color: overPaint?.color, after: objectColors('avatar_over', overPaint, over === 'pendant' ? WORDS.stone : WORDS.color),
            })}
            {question({
              id: 'bottom',
              field: 'avatar_trousers_style',
              label: WORDS.bottom,
              answers: BOTTOMS,
              chosen: chosenIn(BOTTOMS, 'avatar_trousers_style', 'straight'),
              color: CLOTHING_COLORS[trousers].trousers,
              after: colors({
                field: 'avatar_trousers_color', label: WORDS.color, swatches: CLOTHES, chosen: trousers,
              }),
            })}
          </>
        )}
        {part === 'items' && (
          <>
            {question({
              id: 'main', field: 'avatar_weapon', label: WORDS.main, answers: OBJECTS, chosen: main, color: mainPaint?.color, after: objectColors('avatar_weapon', mainPaint),
            })}
            {question({
              id: 'second',
              field: 'avatar_second_item',
              label: WORDS.second,
              answers: SECOND_OBJECTS,
              chosen: chosenIn(SECOND_OBJECTS, 'avatar_second_item', 'none'),
              color: secondPaint?.color,
              after: objectColors('avatar_second_item', secondPaint),
              instead: holdsBoth(main) ? <p className="hint">{word(WORDS.bothHands)}</p> : undefined,
            })}
            {question({
              id: 'hat',
              field: 'avatar_hat_style',
              label: WORDS.hat,
              answers: HATS,
              chosen: hat,
              isBust: true,
              color: hat === 'none' ? undefined : CLOTHING_COLORS[hatColor].color,
              after: hat !== 'none' && colors({
                field: 'avatar_hat_color', label: WORDS.color, swatches: CLOTHES, chosen: hatColor,
              }),
            })}
            {question({
              id: 'gaze', field: 'avatar_glasses', label: WORDS.gaze, answers: GAZES, chosen: chosenIn(GAZES, 'avatar_glasses', 'none'), isBust: true,
            })}
          </>
        )}
        {part === 'place' && (
          <>
            {question({
              id: 'place', field: 'avatar_scene', label: WORDS.place, answers: [...followed('auto', WORDS.fromClass), ...PLACES], chosen: chosenIn(PLACES, 'avatar_scene', isOfASheet ? 'auto' : sceneFor(fields)),
            })}
            {isOfASheet ? <p className="hint">{word(WORDS.frameFollows)}</p> : question({
              id: 'frame', field: 'niveau', label: WORDS.frame, answers: FRAMES, chosen: [...FRAMES].reverse().find(({ value }) => metalOf(Number(value)) === metalOf(Number.parseInt(textOf(fields.niveau), 10)))?.value ?? '1',
            })}
          </>
        )}
        {part === 'more' && more?.content}
      </div>
    </div>
  );
}
