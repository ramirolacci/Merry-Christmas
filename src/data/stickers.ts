export interface StickerAsset {
  id: string;
  labelEs: string;
  labelEn: string;
  category: 'sticker' | 'cutout';
  svg: string;
}

function encodeSvg(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export const STICKER_ASSETS: StickerAsset[] = [
  // Cut-outs (wearable props for portraits)
  {
    id: 'santa-hat',
    labelEs: 'Gorro Santa',
    labelEn: 'Santa Hat',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
      <path d="M22 92 C28 32, 85 10, 134 52 C110 42, 92 65, 118 92 Z" fill="#dc2626" stroke="#991b1b" stroke-width="3"/>
      <circle cx="136" cy="56" r="15" fill="#ffffff" stroke="#e2e8f0" stroke-width="3"/>
      <rect x="14" y="82" width="114" height="24" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="3"/>
    </svg>`),
  },
  {
    id: 'reindeer-antlers',
    labelEs: 'Cuernos Reno',
    labelEn: 'Reindeer Antlers',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 110">
      <path d="M40 96 Q44 50 22 18 M36 58 L14 44 M39 42 L56 26" stroke="#78350f" stroke-width="11" stroke-linecap="round" fill="none"/>
      <path d="M140 96 Q136 50 158 18 M144 58 L166 44 M141 42 L124 26" stroke="#78350f" stroke-width="11" stroke-linecap="round" fill="none"/>
      <path d="M38 96 Q90 80 142 96" stroke="#b91c1c" stroke-width="10" stroke-linecap="round" fill="none"/>
      <circle cx="90" cy="87" r="9" fill="#16a34a"/>
      <circle cx="84" cy="86" r="4" fill="#dc2626"/>
      <circle cx="96" cy="86" r="4" fill="#dc2626"/>
    </svg>`),
  },
  {
    id: 'holiday-glasses',
    labelEs: 'Lentes Festivos',
    labelEn: 'Holiday Glasses',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 80">
      <circle cx="48" cy="44" r="26" fill="rgba(250,204,21,0.28)" stroke="#dc2626" stroke-width="8"/>
      <circle cx="132" cy="44" r="26" fill="rgba(250,204,21,0.28)" stroke="#16a34a" stroke-width="8"/>
      <path d="M74 44 Q90 32 106 44" stroke="#facc15" stroke-width="7" fill="none"/>
      <polygon points="48,25 52,37 64,37 54,44 58,56 48,49 38,56 42,44 32,37 44,37" fill="#facc15" opacity="0.8"/>
      <polygon points="132,25 136,37 148,37 138,44 142,56 132,49 122,56 126,44 116,37 128,37" fill="#facc15" opacity="0.8"/>
    </svg>`),
  },
  {
    id: 'red-scarf',
    labelEs: 'Bufanda',
    labelEn: 'Cozy Scarf',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 100">
      <rect x="20" y="14" width="140" height="32" rx="14" fill="#dc2626" stroke="#991b1b" stroke-width="3"/>
      <rect x="108" y="34" width="32" height="58" rx="8" fill="#b91c1c" stroke="#7f1d1d" stroke-width="3"/>
      <line x1="28" y1="26" x2="152" y2="26" stroke="#facc15" stroke-width="5" stroke-dasharray="12 10"/>
      <line x1="112" y1="74" x2="136" y2="74" stroke="#facc15" stroke-width="5"/>
    </svg>`),
  },
  {
    id: 'elf-hat',
    labelEs: 'Gorro Duende',
    labelEn: 'Elf Hat',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
      <path d="M24 88 L74 16 L132 88 Z" fill="#16a34a" stroke="#14532d" stroke-width="3"/>
      <polygon points="20,88 38,68 56,88 74,68 92,88 110,68 128,88 140,88 140,102 20,102" fill="#dc2626"/>
      <circle cx="74" cy="14" r="10" fill="#facc15" stroke="#b45309" stroke-width="2"/>
    </svg>`),
  },
  {
    id: 'rudolph-nose',
    labelEs: 'Nariz Rodolfo',
    labelEn: 'Rudolph Nose',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <radialGradient id="rn" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stop-color="#fca5a5"/>
          <stop offset="50%" stop-color="#ef4444"/>
          <stop offset="100%" stop-color="#991b1b"/>
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="36" fill="url(#rn)"/>
      <ellipse cx="38" cy="36" rx="10" ry="6" fill="#ffffff" opacity="0.65" transform="rotate(-25 38 36)"/>
    </svg>`),
  },
  {
    id: 'santa-beard',
    labelEs: 'Barba Santa',
    labelEn: 'Santa Beard',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
      <path d="M20 34 C18 76, 48 108, 80 110 C112 108, 142 76, 140 34 C126 48, 106 42, 80 54 C54 42, 34 48, 20 34 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
      <path d="M40 34 Q60 18 80 34 Q100 18 120 34 Q100 50 80 42 Q60 50 40 34 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2.5"/>
    </svg>`),
  },
  {
    id: 'frost-crown',
    labelEs: 'Corona Hielo',
    labelEn: 'Frost Crown',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100">
      <polygon points="18,82 28,30 56,56 80,14 104,56 132,30 142,82" fill="#ecc44d" stroke="#b45309" stroke-width="3" stroke-linejoin="round"/>
      <rect x="16" y="76" width="128" height="14" rx="5" fill="#d97706"/>
      <circle cx="80" cy="48" r="7" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2"/>
      <circle cx="46" cy="64" r="5" fill="#ef4444"/>
      <circle cx="114" cy="64" r="5" fill="#ef4444"/>
    </svg>`),
  },
  {
    id: 'holly-headband',
    labelEs: 'Vincha Muérdago',
    labelEn: 'Holly Band',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 110">
      <path d="M24 96 C26 24, 154 24, 156 96" fill="none" stroke="#991b1b" stroke-width="11" stroke-linecap="round"/>
      <path d="M88 38 Q56 12 46 38 Q68 44 88 38 Z" fill="#16a34a" stroke="#14532d" stroke-width="2.5"/>
      <path d="M92 38 Q124 12 134 38 Q112 44 92 38 Z" fill="#15803d" stroke="#14532d" stroke-width="2.5"/>
      <circle cx="90" cy="36" r="8" fill="#ef4444"/>
      <circle cx="81" cy="43" r="7" fill="#dc2626"/>
      <circle cx="99" cy="43" r="7" fill="#dc2626"/>
    </svg>`),
  },
  {
    id: 'holiday-bowtie',
    labelEs: 'Moño Elegante',
    labelEn: 'Holiday Bowtie',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 90">
      <polygon points="75,45 18,16 18,74" fill="#991b1b" stroke="#ecc44d" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="75,45 132,16 132,74" fill="#991b1b" stroke="#ecc44d" stroke-width="3" stroke-linejoin="round"/>
      <rect x="63" y="30" width="24" height="30" rx="7" fill="#dc2626" stroke="#ecc44d" stroke-width="3"/>
    </svg>`),
  },
  {
    id: 'cozy-earmuffs',
    labelEs: 'Orejeras',
    labelEn: 'Earmuffs',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120">
      <path d="M30 74 C30 14, 150 14, 150 74" fill="none" stroke="#15803d" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="28" cy="82" rx="18" ry="24" fill="#dc2626" stroke="#f8fafc" stroke-width="5"/>
      <ellipse cx="152" cy="82" rx="18" ry="24" fill="#dc2626" stroke="#f8fafc" stroke-width="5"/>
    </svg>`),
  },
  {
    id: 'star-glasses',
    labelEs: 'Lentes Estrella',
    labelEn: 'Star Glasses',
    category: 'cutout',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 90">
      <polygon points="46,12 56,34 80,36 62,52 68,76 46,63 24,76 30,52 12,36 36,34" fill="rgba(236,196,77,0.35)" stroke="#ecc44d" stroke-width="6" stroke-linejoin="round"/>
      <polygon points="134,12 144,34 168,36 150,52 156,76 134,63 112,76 118,52 100,36 124,34" fill="rgba(236,196,77,0.35)" stroke="#ecc44d" stroke-width="6" stroke-linejoin="round"/>
      <line x1="74" y1="42" x2="106" y2="42" stroke="#ecc44d" stroke-width="6" stroke-linecap="round"/>
    </svg>`),
  },

  // Stickers
  {
    id: 'snowflake',
    labelEs: 'Copo de Nieve',
    labelEn: 'Snowflake',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <g stroke="#e0f2fe" stroke-width="7" stroke-linecap="round">
        <line x1="60" y1="10" x2="60" y2="110"/>
        <line x1="16" y1="35" x2="104" y2="85"/>
        <line x1="104" y1="35" x2="16" y2="85"/>
        <line x1="60" y1="24" x2="48" y2="16"/>
        <line x1="60" y1="24" x2="72" y2="16"/>
        <line x1="60" y1="96" x2="48" y2="104"/>
        <line x1="60" y1="96" x2="72" y2="104"/>
      </g>
      <circle cx="60" cy="60" r="10" fill="#ffffff"/>
    </svg>`),
  },
  {
    id: 'gold-star',
    labelEs: 'Estrella Dorada',
    labelEn: 'Gold Star',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <polygon points="60,8 75,42 112,45 83,69 92,106 60,86 28,106 37,69 8,45 45,42" fill="#facc15" stroke="#ca8a04" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="60,24 68,45 90,47 73,61 78,84 60,72 42,84 47,61 30,47 52,45" fill="#fef08a"/>
    </svg>`),
  },
  {
    id: 'holly',
    labelEs: 'Muérdago',
    labelEn: 'Holly Berry',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100">
      <path d="M58 55 Q20 20 10 55 Q35 60 58 55 Z" fill="#16a34a" stroke="#14532d" stroke-width="3"/>
      <path d="M62 55 Q100 20 110 55 Q85 60 62 55 Z" fill="#15803d" stroke="#14532d" stroke-width="3"/>
      <circle cx="60" cy="52" r="11" fill="#dc2626"/>
      <circle cx="48" cy="62" r="10" fill="#ef4444"/>
      <circle cx="72" cy="62" r="10" fill="#b91c1c"/>
    </svg>`),
  },
  {
    id: 'candy-cane',
    labelEs: 'Bastón',
    labelEn: 'Candy Cane',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120">
      <path d="M68 106 L68 42 C68 16, 30 16, 30 42" fill="none" stroke="#ffffff" stroke-width="18" stroke-linecap="round"/>
      <path d="M68 106 L68 42 C68 16, 30 16, 30 42" fill="none" stroke="#dc2626" stroke-width="18" stroke-dasharray="12 12" stroke-linecap="butt"/>
    </svg>`),
  },
  {
    id: 'pink-heart',
    labelEs: 'Corazón Brillo',
    labelEn: 'Glow Heart',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 110">
      <path d="M60 98 C20 72, 10 46, 24 26 C36 10, 54 18, 60 32 C66 18, 84 10, 96 26 C110 46, 100 72, 60 98 Z" fill="#f472b6" stroke="#fdf2f8" stroke-width="5"/>
      <ellipse cx="42" cy="36" rx="8" ry="5" fill="#ffffff" opacity="0.65" transform="rotate(-30 42 36)"/>
    </svg>`),
  },
  {
    id: 'gift-box',
    labelEs: 'Regalo',
    labelEn: 'Gift Box',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect x="20" y="42" width="80" height="64" rx="8" fill="#ef4444" stroke="#991b1b" stroke-width="3"/>
      <rect x="14" y="34" width="92" height="18" rx="5" fill="#dc2626" stroke="#991b1b" stroke-width="3"/>
      <rect x="52" y="34" width="16" height="72" fill="#facc15"/>
      <rect x="20" y="66" width="80" height="14" fill="#facc15"/>
      <circle cx="48" cy="24" r="12" fill="none" stroke="#facc15" stroke-width="7"/>
      <circle cx="72" cy="24" r="12" fill="none" stroke="#facc15" stroke-width="7"/>
    </svg>`),
  },
  {
    id: 'gingerbread',
    labelEs: 'Galleta',
    labelEn: 'Gingerbread',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="32" r="20" fill="#b45309"/>
      <rect x="40" y="50" width="40" height="40" rx="14" fill="#b45309"/>
      <line x1="22" y1="60" x2="98" y2="60" stroke="#b45309" stroke-width="16" stroke-linecap="round"/>
      <line x1="46" y1="86" x2="36" y2="108" stroke="#b45309" stroke-width="15" stroke-linecap="round"/>
      <line x1="74" y1="86" x2="84" y2="108" stroke="#b45309" stroke-width="15" stroke-linecap="round"/>
      <circle cx="53" cy="28" r="3" fill="#fff"/>
      <circle cx="67" cy="28" r="3" fill="#fff"/>
      <path d="M52 38 Q60 44 68 38" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="60" cy="64" r="4" fill="#dc2626"/>
      <circle cx="60" cy="76" r="4" fill="#22c55e"/>
    </svg>`),
  },
  {
    id: 'red-bow',
    labelEs: 'Moño Rojo',
    labelEn: 'Festive Bow',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 90">
      <path d="M65 44 C42 16, 12 20, 16 46 C20 68, 46 60, 65 44 Z" fill="#dc2626" stroke="#991b1b" stroke-width="3"/>
      <path d="M65 44 C88 16, 118 20, 114 46 C110 68, 84 60, 65 44 Z" fill="#dc2626" stroke="#991b1b" stroke-width="3"/>
      <path d="M58 50 L40 82 L54 76 L64 54 Z" fill="#b91c1c"/>
      <path d="M72 50 L90 82 L76 76 L66 54 Z" fill="#b91c1c"/>
      <circle cx="65" cy="44" r="10" fill="#ef4444" stroke="#facc15" stroke-width="3"/>
    </svg>`),
  },
  {
    id: 'christmas-tree',
    labelEs: 'Árbol Navidad',
    labelEn: 'Holiday Tree',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130">
      <rect x="50" y="96" width="20" height="24" rx="3" fill="#78350f"/>
      <polygon points="60,22 22,74 98,74" fill="#16a34a" stroke="#14532d" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="60,46 16,102 104,102" fill="#15803d" stroke="#14532d" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="60,8 65,20 78,20 68,28 72,40 60,32 48,40 52,28 42,20 55,20" fill="#ecc44d"/>
      <circle cx="48" cy="64" r="5" fill="#ef4444"/>
      <circle cx="72" cy="70" r="5" fill="#ecc44d"/>
      <circle cx="56" cy="88" r="5" fill="#38bdf8"/>
      <circle cx="78" cy="92" r="5" fill="#ef4444"/>
    </svg>`),
  },
  {
    id: 'ornament-ball',
    labelEs: 'Esfera Roja',
    labelEn: 'Ornament',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 130">
      <rect x="44" y="16" width="22" height="14" rx="3" fill="#ecc44d"/>
      <circle cx="55" cy="12" r="6" fill="none" stroke="#ecc44d" stroke-width="4"/>
      <circle cx="55" cy="72" r="42" fill="#dc2626" stroke="#991b1b" stroke-width="3"/>
      <path d="M18 68 Q55 86 92 68" fill="none" stroke="#ecc44d" stroke-width="6"/>
      <ellipse cx="40" cy="52" rx="10" ry="6" fill="#ffffff" opacity="0.45" transform="rotate(-30 40 52)"/>
    </svg>`),
  },
  {
    id: 'golden-bell',
    labelEs: 'Campana',
    labelEn: 'Jingle Bell',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <path d="M60 18 C36 18, 28 46, 20 84 L100 84 C92 46, 84 18, 60 18 Z" fill="#ecc44d" stroke="#b45309" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="60" cy="94" r="10" fill="#d97706"/>
      <path d="M36 74 L84 74" stroke="#fef08a" stroke-width="4" stroke-linecap="round"/>
      <circle cx="60" cy="18" r="7" fill="#dc2626"/>
    </svg>`),
  },
  {
    id: 'stocking',
    labelEs: 'Bota Navidad',
    labelEn: 'Stocking',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130">
      <path d="M44 26 L86 26 L86 84 C86 106, 60 116, 38 112 C22 109, 18 90, 32 80 L44 72 Z" fill="#dc2626" stroke="#991b1b" stroke-width="3"/>
      <rect x="38" y="14" width="54" height="22" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="3"/>
      <circle cx="65" cy="56" r="6" fill="#ecc44d"/>
    </svg>`),
  },
  {
    id: 'hot-cocoa',
    labelEs: 'Chocolate',
    labelEn: 'Hot Cocoa',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <path d="M84 56 C106 56, 106 86, 84 86" fill="none" stroke="#dc2626" stroke-width="9" stroke-linecap="round"/>
      <rect x="24" y="44" width="62" height="58" rx="12" fill="#dc2626" stroke="#991b1b" stroke-width="3"/>
      <ellipse cx="55" cy="44" rx="28" ry="8" fill="#78350f"/>
      <rect x="38" y="34" width="12" height="10" rx="3" fill="#ffffff"/>
      <rect x="54" y="36" width="12" height="10" rx="3" fill="#fef3c7"/>
      <path d="M42 22 Q46 14 42 8 M56 24 Q60 16 56 10 M70 22 Q74 14 70 8" fill="none" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>
    </svg>`),
  },
  {
    id: 'wreath',
    labelEs: 'Corona',
    labelEn: 'Wreath',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="36" fill="none" stroke="#15803d" stroke-width="20"/>
      <circle cx="60" cy="60" r="36" fill="none" stroke="#16a34a" stroke-width="10" stroke-dasharray="10 8"/>
      <circle cx="34" cy="44" r="4.5" fill="#ef4444"/>
      <circle cx="86" cy="44" r="4.5" fill="#ecc44d"/>
      <circle cx="32" cy="76" r="4.5" fill="#ecc44d"/>
      <circle cx="88" cy="76" r="4.5" fill="#ef4444"/>
      <circle cx="60" cy="24" r="8" fill="#dc2626" stroke="#ecc44d" stroke-width="2"/>
    </svg>`),
  },
  {
    id: 'cozy-mitten',
    labelEs: 'Guante',
    labelEn: 'Mitten',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <path d="M42 36 C42 14, 86 14, 86 38 L86 84 L42 84 Z" fill="#16a34a" stroke="#14532d" stroke-width="3"/>
      <path d="M42 56 C24 52, 18 70, 32 78 L44 80 Z" fill="#16a34a" stroke="#14532d" stroke-width="3"/>
      <rect x="38" y="82" width="52" height="20" rx="7" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
      <circle cx="64" cy="52" r="7" fill="#ecc44d"/>
    </svg>`),
  },
  {
    id: 'magic-sparkles',
    labelEs: 'Destellos',
    labelEn: 'Sparkles',
    category: 'sticker',
    svg: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <path d="M56 12 L64 46 L98 54 L64 62 L56 96 L48 62 L14 54 L48 46 Z" fill="#ecc44d" stroke="#fef08a" stroke-width="2"/>
      <path d="M92 72 L96 86 L110 90 L96 94 L92 108 L88 94 L74 90 L88 86 Z" fill="#fef08a"/>
      <path d="M26 16 L29 26 L39 29 L29 32 L26 42 L23 32 L13 29 L23 26 Z" fill="#ffffff"/>
    </svg>`),
  },
];

export function getStickerById(id: string): StickerAsset | undefined {
  return STICKER_ASSETS.find((s) => s.id === id);
}
