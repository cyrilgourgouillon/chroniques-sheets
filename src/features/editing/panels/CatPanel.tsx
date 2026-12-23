import {
  CatPortrait, COATS, COLLAR_COLORS, COLLARS, PixelPicture, sitting,
} from '@/features/appearance';
import { changeCat, useCollection } from '@/features/collection';
import { t } from '@/shared/i18n';
import { Choice, Line, Section } from '../fields';

const COAT_KEYS = {
  grey: 'coatGrey', black: 'coatBlack', ginger: 'coatGinger', tabby: 'coatTabby', white: 'coatWhite', tortoiseshell: 'coatTortoiseshell',
} as const;
const COLLAR_KEYS = {
  none: 'collarNone', red: 'collarRed', gold: 'collarGold', green: 'collarGreen', blue: 'collarBlue', violet: 'collarViolet',
} as const;

/** It came by itself, and stayed. The least one can do is to give it a name. */
export default function CatPanel() {
  const { cat } = useCollection();
  return (
    <>
      <CatPortrait cat={cat} label={t(COAT_KEYS[cat.coat])} />
      <Section>
        <Line label={t('catName')}>
          <input className="plain" value={cat.name} maxLength={24} aria-label={t('catName')} placeholder={t('catNameHint')} autoComplete="off" onChange={(event) => changeCat({ name: event.target.value })} />
        </Line>
      </Section>
      <Section title={t('catCoat')}>
        <div className="cat-coats">
          <Choice
            label={t('catCoat')}
            value={cat.coat}
            options={COATS.map((coat) => ({ value: coat, label: t(COAT_KEYS[coat]), mark: <PixelPicture picture={sitting({ coat, collar: cat.collar })} /> }))}
            onPick={(value) => changeCat({ coat: COATS.find((coat) => coat === value) })}
          />
        </div>
      </Section>
      <Section title={t('catCollar')}>
        <Choice
          label={t('catCollar')}
          value={cat.collar}
          options={COLLARS.map((collar) => ({
            value: collar, label: t(COLLAR_KEYS[collar]), mark: collar === 'none' ? undefined : <i className="collar-swatch" style={{ background: COLLAR_COLORS[collar] }} />,
          }))}
          onPick={(value) => changeCat({ collar: COLLARS.find((collar) => collar === value) })}
        />
      </Section>
    </>
  );
}
