type FaceShape = 'human' | 'elf' | 'dwarf' | 'gnome' | 'halfling' | 'orc' | 'tiefling';

interface AvatarFaceProps {
  feature: FaceShape;
  skin: string;
  hair: string;
  gender: string;
}

const INK = '#35282e';
const LIGHT = '#fff0ce';

const HAIRLINES: Record<FaceShape, string> = {
  human: 'M13 10h2V8h4V7h11v1h4v2h1v8h-2v-4h-3v-2h-4v-1h-5v2h-4v4h-3v-3h-1Z',
  elf: 'M13 11h2V9h3V7h12v1h4v2h1v7h-2v-4h-4v-2h-6v1h-4v2h-3v3h-2v-4h-1Z',
  dwarf: 'M13 10h2V8h4V7h10v1h4v2h2v9h-3v-5h-3v-2H19v2h-3v5h-3Z',
  gnome: 'M12 11h2V9h3V7h4V6h5v1h5v1h4v3h1v6h-3v-4h-6v-2h-4v2h-5v2h-3v3h-2v-4h-1Z',
  halfling: 'M12 11h2V9h3V7h5v1h4V7h5v2h4v2h2v5h-3v3h-3v-5h-4v-1h-4v1h-5v2h-2v3h-3v-4h-1Z',
  orc: 'M13 12h2V9h4V8h3V7h7v1h4v2h2v4h-2v-2h-4v-1h-6v1h-5v2h-3v3h-2Z',
  tiefling: 'M13 11h2V9h3V8h4V7h8v1h4v3h1v7h-2v-4h-4v-2h-3v-1h-3v2h-4v1h-3v3h-3Z',
};

export default function AvatarFace({
  feature, skin, hair, gender,
}: AvatarFaceProps) {
  const pointedEars = feature === 'elf' || feature === 'tiefling';
  const orcish = feature === 'orc';
  const longHair = gender === 'female';
  const beard = !longHair && (feature === 'dwarf' || feature === 'gnome');
  const shade = orcish ? '#34452e' : '#713e43';

  return (
    <g aria-hidden="true">
      {pointedEars ? (
        <>
          <path fill={INK} d="M7 12h4v1h3v2h3v7h-4v-2h-3v-2H8v-3H7ZM37 12h4v3h-1v3h-2v2h-3v2h-4v-7h3v-2h3Z" />
          <path fill={skin} d="M8 13h3v1h3v2h3v5h-3v-2h-3v-2H9v-2H8ZM37 13h3v2h-1v2h-2v2h-3v2h-3v-5h3v-2h3Z" />
          <path fill={shade} opacity=".46" d="M10 15h3v1h2v3h-2v-2h-2v-1h-1ZM35 15h3v2h-2v2h-3v-3h2Z" />
        </>
      ) : (
        <>
          <path fill={INK} d="M11 14h5v7h-4v-2h-1ZM32 14h5v5h-1v2h-4Z" />
          <path fill={skin} d="M12 15h4v5h-3v-2h-1ZM32 15h4v3h-1v2h-3Z" />
          <path fill={shade} opacity=".48" d="M13 16h2v3h-1v-2h-1ZM33 16h2v1h-1v2h-1Z" />
        </>
      )}

      {/* Face, jaw and neck share the same upper-left light as the clothes. */}
      <path fill={INK} d="M16 8h16v2h3v12h-2v2h-3v2h-3v2h-6v-2h-3v-2h-3v-2h-2V10h3Z" />
      <path fill={skin} d="M16 9h16v2h2v11h-2v2h-3v1h-3v2h-4v-2h-3v-1h-3v-2h-2V11h2Z" />
      <path fill={shade} opacity=".32" d="M32 13h2v9h-2v2h-3v1h-3v2h-4v-2h-3v-1h10v-2h3Z" />
      <path fill={LIGHT} opacity=".34" d="M16 13h5v1h-5ZM15 17h2v4h-2ZM18 19h3v1h-3Z" />

      {feature === 'tiefling' && (
        <>
          <path fill={INK} d="M10 2h3v2h2v2h3v2h2v3h-6V9h-2V7h-2ZM35 2h3v5h-2v2h-2v2h-6V8h2V6h3V4h2Z" />
          <path fill="#a86f63" d="M11 3h1v2h2v2h3v2h-3V8h-1V6h-2ZM36 3h1v3h-2v2h-1v1h-3V7h3V5h2Z" />
          <path fill="#dfab87" d="M11 3h1v2h-1ZM36 3h1v2h-1ZM14 7h2v1h-2ZM32 7h2v1h-2Z" />
        </>
      )}
      {longHair && (
        <path fill={hair} d="M13 13h4v7h1v3h2v3h-5v-2h-2v-3h-1v-5h1ZM31 13h4v3h1v6h-1v3h-2v2h-4v-3h2Z" />
      )}
      <path fill={hair} d={HAIRLINES[feature]} />
      <path fill={LIGHT} opacity=".23" d="M17 9h3V8h8v1h-7v1h-4ZM15 11h2v2h-2Z" />
      {longHair && <path fill={LIGHT} opacity=".24" d="M14 16h1v6h-1ZM32 19h1v5h-1Z" />}

      {/* Eyebrows, eyes and nose stay readable at the sheet's smallest size. */}
      <path
        fill={hair}
        d={orcish
          ? 'M17 14h4v1h1v1h-4v-1h-1ZM27 15h1v-1h4v1h-1v1h-4Z'
          : 'M18 14h3v1h-3ZM27 14h3v1h-3Z'}
      />
      <path fill={INK} d="M18 16h3v3h-3ZM27 16h3v3h-3Z" />
      <path fill={feature === 'tiefling' ? '#f3ba69' : LIGHT} d="M18 16h1v1h-1ZM27 16h1v1h-1Z" />
      <path fill={shade} opacity=".58" d="M23 18h2v2h-2Z" />
      <path fill={LIGHT} opacity=".55" d="M23 18h1v1h-1Z" />

      {beard ? (
        <>
          <path
            fill={hair}
            d={feature === 'dwarf'
              ? 'M15 18h2v3h3v-1h8v1h3v-3h2v5h-2v2h-3v2h-8v-2h-3v-2h-2Z'
              : 'M17 20h4v-1h2v1h2v-1h2v1h4v3h-2v2h-3v2h-4v-2h-3v-2h-2Z'}
          />
          <path fill={INK} opacity=".7" d="M22 21h4v1h-4Z" />
          <path fill={LIGHT} opacity=".26" d="M19 22h2v1h-2ZM21 24h2v1h-2ZM25 23h2v2h-2Z" />
        </>
      ) : (
        <path fill={shade} d={orcish ? 'M21 22h6v1h-6Z' : 'M21 21h1v1h4v-1h1v1h-1v1h-4v-1h-1Z'} />
      )}
      {orcish && (
        <path fill={LIGHT} d="M18 20h1v1h1v3h-2ZM29 20h1v4h-2v-3h1Z" />
      )}
      {feature === 'halfling' && (
        <path fill="#a95d4d" opacity=".72" d="M17 19h1v1h-1ZM19 20h1v1h-1ZM28 20h1v1h-1ZM30 19h1v1h-1Z" />
      )}
    </g>
  );
}
