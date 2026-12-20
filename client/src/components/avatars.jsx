// Built-in profile avatars, drawn as small SVG pictures (no image files needed).
// The keys must match server/utils/avatars.js
const SKIN = { a: '#F3D2B3', b: '#E8B892', c: '#D8A47F', d: '#C78E66', e: '#B97F5A', f: '#8D5A3B' };
const INK = '#1C1C1E';

export const PRESETS = [
  { key: 'sunny', label: 'Sunny', bg: '#F8C9B0', skin: SKIN.a, hair: 'short', hairColor: '#2B2018', shirt: '#E9703F' },
  { key: 'rose', label: 'Rose', bg: '#F5C6EE', skin: SKIN.b, hair: 'long', hairColor: '#4A2C1F', shirt: '#E26BD0' },
  { key: 'lilac', label: 'Lilac', bg: '#DCD3FA', skin: SKIN.d, hair: 'bun', hairColor: '#1F1A17', shirt: '#8F7BE0' },
  { key: 'mint', label: 'Mint', bg: '#CDEFD2', skin: SKIN.a, hair: 'wavy', hairColor: '#6B3F22', shirt: '#5CC46A' },
  { key: 'sky', label: 'Sky', bg: '#D3DEE8', skin: SKIN.e, hair: 'buzz', hairColor: '#1A1410', shirt: '#8FA4B8' },
  { key: 'sand', label: 'Sand', bg: '#EADFCB', skin: SKIN.b, hair: 'long', hairColor: '#8A5A2B', shirt: '#C9A56B' },
  { key: 'coder', label: 'Coder', bg: '#C4D1DD', skin: SKIN.c, hair: 'short', hairColor: '#1C1C1E', shirt: '#1C1C1E', glasses: true },
  { key: 'artist', label: 'Artist', bg: '#FBE6F7', skin: SKIN.a, hair: 'long', hairColor: '#2E1E16', shirt: '#C9BCF4', beret: '#E26BD0' },
  { key: 'reader', label: 'Reader', bg: '#EEE9FD', skin: SKIN.d, hair: 'bob', hairColor: '#2A1C14', shirt: '#6B4FC9', glasses: true },
  { key: 'hijabi', label: 'Hijab', bg: '#FBE6DC', skin: SKIN.b, hair: 'hijab', hairColor: '#E9703F', shirt: '#E9703F' },
  { key: 'curly', label: 'Curly', bg: '#E3F5E6', skin: SKIN.f, hair: 'curly', hairColor: '#1C1410', shirt: '#2E7D3B' },
  { key: 'cap', label: 'Cap', bg: '#DDD3C2', skin: SKIN.c, hair: 'cap', hairColor: '#2B2018', shirt: '#E9703F', cap: '#1C1C1E' },
  { key: 'fox', label: 'Fox', bg: '#F8C9B0', animal: 'fox' },
  { key: 'panda', label: 'Panda', bg: '#E3F5E6', animal: 'panda' },
  { key: 'owl', label: 'Owl', bg: '#DCD3FA', animal: 'owl' },
  { key: 'cat', label: 'Cat', bg: '#FBE6F7', animal: 'cat' },
];
export const presetByKey = Object.fromEntries(PRESETS.map((p) => [p.key, p]));

function Face({ y = 0 }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <circle cx="43" cy="46" r="2.2" fill={INK} />
      <circle cx="57" cy="46" r="2.2" fill={INK} />
      <circle cx="39" cy="52" r="3" fill="#E9703F" opacity=".22" />
      <circle cx="61" cy="52" r="3" fill="#E9703F" opacity=".22" />
      <path d="M45 53.5Q50 58 55 53.5" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Person({ p }) {
  const back = {
    long: <path d="M30 44C28 24 41 17 50 17C60 17 72 24 70 44L72 76C66 80 60 77 58 70H42C40 77 34 80 28 76Z" fill={p.hairColor} />,
    bob: <path d="M30 46C28 25 41 18 50 18C60 18 72 25 70 46L70 62C64 64 60 62 60 58H40C40 62 36 64 30 62Z" fill={p.hairColor} />,
    wavy: <path d="M31 44C29 25 41 18 50 18C59 18 71 25 69 44C72 52 68 58 70 64C64 68 60 64 59 60H41C40 64 36 68 30 64C32 58 28 52 31 44Z" fill={p.hairColor} />,
  }[p.hair];
  const front = {
    short: <path d="M32 44C30 26 42 20 52 21C63 22 70 30 68 44C66 36 60 31 50 31C42 31 36 36 32 44Z" fill={p.hairColor} />,
    long: <path d="M33 42C34 28 44 23 52 24C60 25 67 32 67 42C60 34 48 31 33 42Z" fill={p.hairColor} />,
    bob: <path d="M33 44C33 28 43 23 51 24C60 25 67 31 67 44C62 36 56 33 50 33C44 33 37 37 33 44Z" fill={p.hairColor} />,
    wavy: <path d="M33 42C33 28 43 23 51 24C60 25 67 31 67 42C63 37 57 32 52 35C47 31 39 34 33 42Z" fill={p.hairColor} />,
    bun: <><circle cx="50" cy="19" r="8" fill={p.hairColor} /><path d="M32 44C30 27 42 22 51 23C62 24 70 31 68 44C65 35 58 31 50 31C42 31 36 36 32 44Z" fill={p.hairColor} /></>,
    buzz: <path d="M33 40C33 28 42 24 50 24C59 24 67 28 67 40C62 33 56 31 50 31C44 31 38 33 33 40Z" fill={p.hairColor} />,
    curly: <g fill={p.hairColor}>{[[34, 36, 8], [40, 28, 8], [50, 24, 9], [60, 28, 8], [66, 36, 8], [31, 45, 6], [69, 45, 6]].map(([cx, cy, r]) => <circle key={cx + '-' + cy} cx={cx} cy={cy} r={r} />)}</g>,
    cap: <><path d="M32 44C31 34 36 30 40 30H60C64 30 69 34 68 44C64 38 58 36 50 36C42 36 36 38 32 44Z" fill={p.hairColor} />
      <path d="M32 37C32 24 41 19 50 19C60 19 68 24 68 37Z" fill={p.cap} /><path d="M50 34H79Q80 40 72 40H50Z" fill={p.cap} /></>,
  }[p.hair];

  if (p.hair === 'hijab') {
    return (
      <>
        <path d="M18 100C18 80 32 72 50 72C68 72 82 80 82 100Z" fill={p.shirt} />
        <path d="M50 19C31 19 26 37 27 51C28 66 34 74 26 100H74C66 74 72 66 73 51C74 37 69 19 50 19Z" fill={p.hairColor} />
        <path d="M50 26C40 26 36 34 36 46C36 57 42 63 50 63C58 63 64 57 64 46C64 34 60 26 50 26Z" fill={p.skin} />
        <path d="M36 40C40 30 60 30 64 40C61 33 39 33 36 40Z" fill="#fff" opacity=".35" />
        <Face y={1} />
      </>
    );
  }
  return (
    <>
      {back}
      <path d="M18 100C18 80 32 72 50 72C68 72 82 80 82 100Z" fill={p.shirt} />
      <rect x="44" y="58" width="12" height="16" rx="5" fill={p.skin} />
      <path d="M44 72Q50 78 56 72" stroke="#fff" strokeOpacity=".5" strokeWidth="2" fill="none" />
      <circle cx="33" cy="47" r="4.5" fill={p.skin} />
      <circle cx="67" cy="47" r="4.5" fill={p.skin} />
      <ellipse cx="50" cy="44" rx="17" ry="19" fill={p.skin} />
      {front}
      <Face />
      {p.glasses && <g stroke={INK} strokeWidth="1.8" fill="none"><circle cx="43" cy="46" r="5.5" /><circle cx="57" cy="46" r="5.5" /><path d="M48.5 46H51.5" /></g>}
      {p.beret && <ellipse cx="45" cy="24" rx="17" ry="7" fill={p.beret} transform="rotate(-12 45 24)" />}
    </>
  );
}

function Animal({ kind }) {
  if (kind === 'fox') return (
    <>
      <path d="M24 30L36 52H26Z M76 30L64 52H74Z" fill="#D9582A" />
      <path d="M50 84C34 84 22 70 24 50C26 38 36 32 50 32C64 32 74 38 76 50C78 70 66 84 50 84Z" fill="#E9703F" />
      <path d="M50 84C42 84 30 76 28 62C36 66 44 64 50 60C56 64 64 66 72 62C70 76 58 84 50 84Z" fill="#FFF4EC" />
      <circle cx="41" cy="54" r="3" fill={INK} /><circle cx="59" cy="54" r="3" fill={INK} />
      <ellipse cx="50" cy="66" rx="4" ry="3" fill={INK} />
    </>
  );
  if (kind === 'panda') return (
    <>
      <circle cx="30" cy="32" r="10" fill={INK} /><circle cx="70" cy="32" r="10" fill={INK} />
      <ellipse cx="50" cy="56" rx="30" ry="28" fill="#fff" />
      <ellipse cx="39" cy="52" rx="7" ry="9" fill={INK} transform="rotate(-20 39 52)" />
      <ellipse cx="61" cy="52" rx="7" ry="9" fill={INK} transform="rotate(20 61 52)" />
      <circle cx="40" cy="52" r="2.5" fill="#fff" /><circle cx="60" cy="52" r="2.5" fill="#fff" />
      <ellipse cx="50" cy="65" rx="4.5" ry="3" fill={INK} />
      <path d="M45 71Q50 75 55 71" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  );
  if (kind === 'owl') return (
    <>
      <path d="M26 28L36 38 M74 28L64 38" stroke="#6B4FC9" strokeWidth="6" strokeLinecap="round" />
      <path d="M50 90C30 90 24 72 24 56C24 38 36 30 50 30C64 30 76 38 76 56C76 72 70 90 50 90Z" fill="#8F7BE0" />
      <ellipse cx="50" cy="72" rx="16" ry="14" fill="#EEE9FD" />
      <circle cx="39" cy="50" r="10" fill="#fff" /><circle cx="61" cy="50" r="10" fill="#fff" />
      <circle cx="39" cy="50" r="4.5" fill={INK} /><circle cx="61" cy="50" r="4.5" fill={INK} />
      <path d="M46 58L50 64L54 58Z" fill="#E9703F" />
    </>
  );
  return ( // cat
    <>
      <path d="M26 26L40 40H28Z M74 26L60 40H72Z" fill="#8FA4B8" />
      <path d="M27 30L30 40H35Z M73 30L70 40H65Z" fill="#F5C6EE" />
      <ellipse cx="50" cy="58" rx="27" ry="25" fill="#A9BACB" />
      <ellipse cx="41" cy="55" rx="3" ry="4" fill={INK} /><ellipse cx="59" cy="55" rx="3" ry="4" fill={INK} />
      <path d="M47 64L50 67L53 64Z" fill="#E26BD0" />
      <path d="M50 67Q46 71 43 69 M50 67Q54 71 57 69" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M30 64H40 M30 68L40 66 M70 64H60 M70 68L60 66" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
    </>
  );
}

export function PresetAvatar({ k, title }) {
  const p = presetByKey[k] || PRESETS[0];
  const id = `clip-${p.key}`;
  return (
    <svg className="preset" viewBox="0 0 100 100" role="img" aria-label={title || `${p.label} avatar`}>
      <defs><clipPath id={id}><circle cx="50" cy="50" r="50" /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <rect width="100" height="100" fill={p.bg} />
        {p.animal ? <Animal kind={p.animal} /> : <Person p={p} />}
      </g>
    </svg>
  );
}
