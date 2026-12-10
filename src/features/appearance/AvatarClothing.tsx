interface GarmentProps {
  style: string;
  color: string;
}

const OUTLINE = '#352b31';
const LIGHT = '#fff2cf';
const SHADOW = '#201923';
const GOLD = '#e7ba63';
const STEEL = '#aebdc4';

export function AvatarHat({ style, color }: GarmentProps) {
  switch (style) {
    case 'cap':
      return (
        <g aria-hidden="true">
          <path fill={OUTLINE} d="M18 3h12v2h4v3h3v5H13V8h2V5h3Z" />
          <path fill={color} d="M18 4h12v2h3v3H16V6h2ZM14 9h22v3H14Z" />
          <path fill={LIGHT} opacity=".4" d="M18 5h10v1H18ZM15 9h18v1H15Z" />
          <path fill={SHADOW} opacity=".38" d="M14 11h22v1H14ZM30 6h3v3h-3Z" />
        </g>
      );
    case 'hood':
      return (
        <g aria-hidden="true">
          <path fill={OUTLINE} d="M18 4h12v2h5v3h3v12h-2v4h-5v-5h1v-8h-3v-2H19v2h-3v8h1v5h-5v-4h-2V9h3V6h5Z" />
          <path fill={color} d="M18 5h12v2h4v3h3v10h-2v4h-3v-3h1V11h-3V9H18v2h-3v10h1v3h-3v-4h-2V10h3V7h4Z" />
          <path fill={LIGHT} opacity=".42" d="M18 6h10v1H18ZM14 8h4v1h-4ZM12 11h1v7h-1Z" />
          <path fill={SHADOW} opacity=".4" d="M35 11h2v9h-2ZM33 21h2v3h-2Z" />
        </g>
      );
    case 'wizard':
      return (
        <g aria-hidden="true">
          <path fill={OUTLINE} d="M25 1h8v3h-5v3h3v3h8v3H9v-3h7V8h3V5h3V3h3Z" />
          <path fill={color} d="M26 2h6v1h-5v5h3v2H17V9h3V6h3V4h3ZM10 11h28v1H10Z" />
          <path fill={LIGHT} opacity=".48" d="M23 5h2v2h-2ZM20 7h2v2h-2ZM13 11h19v1H13Z" />
          <path fill={SHADOW} opacity=".52" d="M17 9h13v1H17Z" />
          <rect x="23" y="8" width="3" height="2" fill={GOLD} />
        </g>
      );
    case 'crown':
      return (
        <g aria-hidden="true">
          <path fill={OUTLINE} d="M13 4h5v3h3V3h6v4h3V4h5v5h-1v4H14V9h-1Z" />
          <path fill={color} d="M14 5h3v3h5V4h4v4h5V5h3v4h-1v3H15V9h-1Z" />
          <path fill={LIGHT} opacity=".6" d="M14 5h3v1h-3ZM22 4h4v1h-4ZM31 5h3v1h-3ZM16 9h16v1H16Z" />
          <path fill={SHADOW} opacity=".4" d="M15 11h18v1H15Z" />
          <rect x="23" y="8" width="3" height="3" fill="#a9364c" />
          <rect x="23" y="8" width="1" height="1" fill="#f08a80" />
        </g>
      );
    case 'beret':
      return (
        <g aria-hidden="true">
          <path fill={OUTLINE} d="M19 3h5v2h8v2h4v5h-5v2H13v-2h-3V8h3V6h6Z" />
          <path fill={color} d="M20 4h3v2h9v2h3v3h-5v2H14v-2h-3V9h3V7h6Z" />
          <path fill={LIGHT} opacity=".48" d="M15 8h6V7h8v1h-7v1h-7Z" />
          <path fill={SHADOW} opacity=".5" d="M11 10h23v1h-4v2H14v-2h-3Z" />
        </g>
      );
    case 'helmet':
      return (
        <g aria-hidden="true">
          <path fill={OUTLINE} d="M17 4h14v2h4v3h2v12h-3v2h-3v-8h-5v5h-4v-5h-5v8h-3v-2h-3V9h2V6h4Z" />
          <path fill={color} d="M17 5h14v2h4v3h1v10h-3v2h-1v-8h-7v5h-2v-5h-7v8h-1v-2h-3V10h2V7h3Z" />
          <path fill={STEEL} d="M18 6h12v2h-5v4h10v2H25v5h-2v-5H13v-2h10V8h-5Z" />
          <path fill={LIGHT} opacity=".7" d="M18 6h11v1H18ZM14 11h7v1h-7ZM13 15h1v4h-1Z" />
        </g>
      );
    case 'circlet':
      return (
        <g aria-hidden="true">
          <path fill={OUTLINE} d="M13 10h7v1h2V9h4v2h2v-1h7v4h-8v2h-6v-2h-8Z" />
          <path fill={color} d="M14 11h6v1h3v-2h2v2h3v-1h6v2h-8v2h-4v-2h-8Z" />
          <path fill={LIGHT} opacity=".65" d="M14 11h6v1h-6ZM28 11h6v1h-6Z" />
          <rect x="23" y="12" width="2" height="2" fill="#eee1bc" />
        </g>
      );
    default:
      return null;
  }
}

export function AvatarTrousers({ style, color, skin }: GarmentProps & { skin: string }) {
  return (
    <g aria-hidden="true">
      {style !== 'leggings' && (
        <>
          <path fill={OUTLINE} d="M13 41h10v11H13ZM25 41h10v11H25Z" />
          <path fill={color} d="M14 41h8v10h-8ZM26 41h8v10h-8Z" />
          <path fill={LIGHT} opacity=".23" d="M15 42h2v8h-2ZM27 42h2v8h-2Z" />
          <path fill={SHADOW} opacity=".35" d="M20 43h2v8h-2ZM32 43h2v8h-2Z" />
        </>
      )}
      {style === 'puffy' && (
        <>
          <path fill={OUTLINE} d="M13 42h10v2h1v5h-2v2h-9v-2h-2v-5h2ZM26 42h9v2h2v5h-2v2h-9v-2h-2v-5h2Z" />
          <path fill={color} d="M14 42h8v3h1v3h-2v2h-7v-2h-2v-3h2ZM27 42h7v3h2v3h-2v2h-7v-2h-2v-3h2Z" />
          <path fill={LIGHT} opacity=".4" d="M14 44h2v4h-2ZM27 44h2v4h-2Z" />
          <path fill={SHADOW} opacity=".4" d="M18 47h3v2h-3ZM31 47h3v2h-3Z" />
        </>
      )}
      {style === 'leggings' && (
        <>
          <path fill={OUTLINE} d="M14 41h9v11h-9ZM25 41h9v11h-9Z" />
          <path fill={color} d="M16 41h6v10h-6ZM26 41h6v10h-6Z" />
          <path fill={LIGHT} opacity=".42" d="M16 42h1v8h-1ZM26 42h1v8h-1Z" />
          <path fill={OUTLINE} d="M13 46h3v5h-3ZM32 46h3v5h-3Z" />
          <path fill={color} d="M14 47h2v4h-2ZM32 47h2v4h-2Z" />
        </>
      )}
      {style === 'shorts' && (
        <>
          <path fill={skin} d="M15 47h6v4h-6ZM27 47h6v4h-6Z" />
          <path fill={SHADOW} opacity=".3" d="M19 48h2v3h-2ZM31 48h2v3h-2Z" />
          <path fill={color} d="M14 45h8v2h-8ZM26 45h8v2h-8Z" />
          <path fill={LIGHT} opacity=".55" d="M14 46h8v1h-8ZM26 46h8v1h-8Z" />
        </>
      )}
      {style === 'greaves' && (
        <>
          <path fill={OUTLINE} d="M15 44h7v2h1v4h-2v2h-6v-2h-2v-4h2ZM27 44h7v2h1v4h-2v2h-6v-2h-2v-4h2Z" />
          <path fill={STEEL} d="M15 45h7v4h-2v2h-4v-2h-2v-3h1ZM27 45h7v4h-2v2h-4v-2h-2v-3h1Z" />
          <path fill="#eef2df" d="M15 46h5v1h-5ZM17 47h1v3h-1ZM27 46h5v1h-5ZM29 47h1v3h-1Z" />
        </>
      )}
      {style === 'cargo' && (
        <>
          <path fill={OUTLINE} d="M11 43h8v7h-8ZM29 43h8v7h-8Z" />
          <path fill={color} d="M12 44h6v5h-6ZM30 44h6v5h-6Z" />
          <path fill={LIGHT} opacity=".5" d="M12 44h6v2h-6ZM30 44h6v2h-6Z" />
          <path fill={GOLD} d="M14 46h2v1h-2ZM32 46h2v1h-2Z" />
        </>
      )}
      {style === 'skirt' && (
        <>
          <path fill={OUTLINE} d="M15 41h18v3h3v4h2v3H10v-3h2v-4h3Z" />
          <path fill={color} d="M16 41h16v4h3v4h2v1H11v-1h2v-4h3Z" />
          <path fill={LIGHT} opacity=".45" d="M17 43h2v3h-1v3h-2v-3h1ZM24 43h2v6h-2Z" />
          <path fill={SHADOW} opacity=".35" d="M29 43h2v4h2v3h-4ZM11 49h26v1H11Z" />
        </>
      )}
      {style === 'kilt' && (
        <>
          <path fill={skin} d="M15 46h6v5h-6ZM27 46h6v5h-6Z" />
          <path fill={OUTLINE} d="M14 41h20v2h1v5H13v-5h1Z" />
          <path fill={color} d="M15 41h18v3h1v3H14v-3h1Z" />
          <path fill={SHADOW} opacity=".45" d="M17 42h2v5h-2ZM28 42h2v5h-2ZM14 45h20v2H14Z" />
          <path fill={LIGHT} opacity=".45" d="M15 43h18v1H15ZM21 42h1v5h-1ZM31 42h1v5h-1Z" />
          <path fill="#614139" d="M22 43h5v3h-1v1h-3v-1h-1Z" />
        </>
      )}
      {style === 'riding' && (
        <>
          <path fill={OUTLINE} d="M12 44h11v8H12ZM25 44h11v8H25Z" />
          <path fill="#755044" d="M13 45h9v7h-9ZM26 45h9v7h-9Z" />
          <path fill={color} d="M13 45h9v2h-9ZM26 45h9v2h-9Z" />
          <path fill="#aa7860" d="M14 48h2v4h-2ZM27 48h2v4h-2Z" />
          <path fill={GOLD} d="M19 46h2v2h-2ZM32 46h2v2h-2Z" />
        </>
      )}
      <path fill={OUTLINE} d="M13 51h10v1h1v2H12v-2h1ZM25 51h10v1h2v2H25Z" />
      <path fill="#755044" d="M14 51h8v1h1v1H13v-1h1ZM26 51h8v1h2v1H26Z" />
      <path fill="#aa7860" d="M14 51h4v1h-4ZM26 51h4v1h-4Z" />
    </g>
  );
}

export function AvatarTop({ style, color, skin }: GarmentProps & { skin: string }) {
  return (
    <g aria-hidden="true">
      <path fill={OUTLINE} d="M15 26h18v2h5v2h3v11h-5v2H12v-2H7V30h3v-2h5Z" />
      <path fill={color} d="M15 27h18v2h4v2h3v8h-5v3H13v-3H8v-8h3v-2h4Z" />
      <path fill={LIGHT} opacity=".35" d="M11 29h7v2h-7ZM9 31h2v6H9ZM14 32h2v7h-2Z" />
      <path fill={SHADOW} opacity=".38" d="M32 30h3v12h-3ZM38 32h2v7h-2ZM13 41h22v1H13Z" />
      <path fill={OUTLINE} d="M19 27h10v2h-2v2h-6v-2h-2Z" />
      <path fill={skin} d="M21 27h6v2h-6ZM8 38h4v3H8ZM36 38h4v3h-4Z" />
      {style === 'tunic' && (
        <>
          <path fill={LIGHT} opacity=".62" d="M18 28h2v2h2v2h4v-2h2v-2h2v2h-2v2h-2v2h-4v-2h-2v-2h-2Z" />
          <path fill="#593a36" d="M13 37h22v3H13Z" />
          <path fill="#9c6d53" d="M13 37h22v1H13Z" />
          <path fill={GOLD} fillRule="evenodd" d="M21 36h6v5h-6ZM23 37v3h2v-3Z" />
        </>
      )}
      {style === 'doublet' && (
        <>
          <path fill={SHADOW} opacity=".48" d="M18 29h12v2h2v10H16V31h2Z" />
          <path fill={LIGHT} opacity=".55" d="M17 30h3v2h2v2h-3v-2h-2ZM28 30h3v2h-2v2h-3v-2h2Z" />
          <path fill={OUTLINE} d="M23 31h2v11h-2Z" />
          <path fill={GOLD} d="M23 33h2v1h-2ZM23 36h2v1h-2ZM23 39h2v1h-2Z" />
          <path fill={LIGHT} opacity=".48" d="M8 36h4v1H8ZM36 36h4v1h-4Z" />
        </>
      )}
      {style === 'robe' && (
        <>
          <path fill={OUTLINE} d="M13 38h22v4h2v7H27v-2h-6v2H11v-7h2Z" />
          <path fill={color} d="M14 38h20v5h2v5h-8v-2h-8v2h-8v-5h2Z" />
          <path fill={SHADOW} opacity=".35" d="M30 39h3v7h2v2h-5ZM18 42h2v4h-2Z" />
          <path fill={GOLD} d="M18 28h2v3h2v2h4v-2h2v-3h2v4h-2v2h-2v11h-2V34h-3v-2h-3ZM13 46h5v1h-5ZM30 46h5v1h-5Z" />
        </>
      )}
      {style === 'armor' && (
        <>
          <path fill={OUTLINE} d="M10 28h8v7h-3v2H8v-7h2ZM30 28h8v2h2v7h-7v-2h-3Z" />
          <path fill={STEEL} d="M11 29h6v4h-2v2H9v-4h2ZM31 29h6v2h2v4h-6v-2h-2Z" />
          <path fill="#eef2df" d="M11 29h5v1h-5ZM31 29h5v1h-5Z" />
          <path fill={OUTLINE} d="M17 31h14v8h-2v2H19v-2h-2Z" />
          <path fill={color} d="M18 32h12v6h-2v2h-8v-2h-2Z" />
          <path fill={STEEL} d="M18 35h12v2H18ZM20 38h8v1h-8Z" />
          <rect x="23" y="33" width="2" height="2" fill={GOLD} />
        </>
      )}
      {style === 'cape' && (
        <>
          <path fill={OUTLINE} d="M14 28h7v6h-3v13h-2v3H6v-6h2V33h3v-3h3ZM27 28h7v2h3v3h3v11h2v6H32v-3h-2V34h-3Z" />
          <path fill={color} d="M14 29h6v4h-3v13h-2v3H7v-4h2V34h3v-3h2ZM28 29h6v2h2v3h3v11h2v4h-8v-3h-2V33h-3Z" />
          <path fill={LIGHT} opacity=".45" d="M14 30h5v1h-5ZM11 34h2v10h-2ZM9 44h2v4H9Z" />
          <path fill={SHADOW} opacity=".43" d="M35 35h3v10h2v3h-5ZM14 37h2v9h-2Z" />
          <path fill={GOLD} d="M17 32h3v1h8v-1h3v3h-3v-1h-8v1h-3Z" />
          <path fill={skin} d="M8 38h4v3H8ZM36 38h4v3h-4Z" />
        </>
      )}
      {style === 'tabard' && (
        <>
          <path fill={OUTLINE} d="M16 29h16v15h-3v2H19v-2h-3Z" />
          <path fill="#e4cf9f" d="M17 30h14v13h-3v2h-8v-2h-3Z" />
          <path fill="#c6a16d" d="M29 31h2v12h-3v2h-2v-2h3Z" />
          <path fill={color} d="M22 32h4v3h3v3h-3v4h-4v-4h-3v-3h3Z" />
        </>
      )}
      {style === 'coat' && (
        <>
          <path fill={OUTLINE} d="M13 36h22v7h2v5h-9v-2h-8v2h-9v-5h2Z" />
          <path fill={color} d="M14 36h20v8h2v3h-7v-2H19v2h-7v-3h2Z" />
          <path fill={SHADOW} opacity=".52" d="M22 30h4v15h-4ZM31 36h3v8h2v3h-5Z" />
          <path fill={LIGHT} opacity=".55" d="M16 28h4v3h2v3h-3v-2h-3ZM28 28h4v4h-3v2h-3v-3h2Z" />
          <path fill={GOLD} d="M18 36h2v1h-2ZM18 40h2v1h-2ZM28 36h2v1h-2ZM28 40h2v1h-2Z" />
        </>
      )}
      {style === 'vest' && (
        <>
          <path fill="#d9c5a3" d="M11 29h6v4h-2v5h-3v-1H8v-6h3ZM31 29h6v2h3v6h-4v1h-3v-5h-2Z" />
          <path fill={LIGHT} opacity=".65" d="M9 32h4v1H9ZM35 32h4v1h-4Z" />
          <path fill={OUTLINE} d="M19 29h2v2h2v2h2v-2h2v-2h2v3h-2v2h-2v8h-2v-8h-2v-2h-2Z" />
          <path fill={GOLD} d="M24 35h1v1h-1ZM24 38h1v1h-1Z" />
          <path fill={SHADOW} opacity=".42" d="M15 36h5v1h-5ZM28 36h5v1h-5Z" />
        </>
      )}
      {style === 'mail' && (
        <>
          <path fill={STEEL} d="M9 31h4v6H9ZM35 31h4v6h-4ZM15 30h5v2h8v-2h5v9H15Z" />
          <path fill="#586a76" d="M10 32h2v1h-2ZM36 32h2v1h-2ZM16 32h3v1h-3ZM21 33h3v1h-3ZM26 32h3v1h-3ZM29 34h3v1h-3ZM17 35h3v1h-3ZM23 36h3v1h-3ZM28 37h3v1h-3Z" />
          <path fill={LIGHT} opacity=".75" d="M16 31h2v1h-2ZM20 34h2v1h-2ZM25 34h2v1h-2ZM27 35h2v1h-2ZM18 37h2v1h-2Z" />
          <path fill={color} d="M13 38h22v3H13Z" />
          <rect x="22" y="38" width="4" height="3" fill={GOLD} />
        </>
      )}
    </g>
  );
}
