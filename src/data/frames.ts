export interface FrameStyle {
  id: string;
  nameEs: string;
  nameEn: string;
  type: 'solid' | 'candy';
  background: string;
  accent: string;
  textColor: string;
  previewClass: string;
}

export const FRAME_STYLES: FrameStyle[] = [
  {
    id: 'candy',
    nameEs: 'Caramelo',
    nameEn: 'Candy Cane',
    type: 'candy',
    background: '#ffffff',
    accent: '#dc2626',
    textColor: '#991b1b',
    previewClass: 'bg-candy-stripe border-red-200',
  },
  {
    id: 'pine',
    nameEs: 'Verde Pino',
    nameEn: 'Pine Green',
    type: 'solid',
    background: '#164e34',
    accent: '#facc15',
    textColor: '#fefce8',
    previewClass: 'bg-[#164e34] border-emerald-400/50',
  },
  {
    id: 'navy',
    nameEs: 'Azul Noche',
    nameEn: 'Midnight Navy',
    type: 'solid',
    background: '#1e3a8a',
    accent: '#facc15',
    textColor: '#fefce8',
    previewClass: 'bg-[#1e3a8a] border-blue-300/50',
  },
  {
    id: 'crimson',
    nameEs: 'Rojo Festivo',
    nameEn: 'Festive Red',
    type: 'solid',
    background: '#dc2626',
    accent: '#fef08a',
    textColor: '#fefce8',
    previewClass: 'bg-[#dc2626] border-red-300/60',
  },
  {
    id: 'cream',
    nameEs: 'Crema Dorado',
    nameEn: 'Warm Cream',
    type: 'solid',
    background: '#fef9c3',
    accent: '#b45309',
    textColor: '#78350f',
    previewClass: 'bg-[#fef9c3] border-amber-400/70',
  },
];

export const GLOBE_BASE_COLORS = [
  { id: 'navy', nameEs: 'Azul Noche', nameEn: 'Midnight Navy', hex: '#172554', rim: '#eab308' },
  { id: 'crimson', nameEs: 'Rojo Navidad', nameEn: 'Holiday Red', hex: '#991b1b', rim: '#facc15' },
  { id: 'emerald', nameEs: 'Verde Pino', nameEn: 'Pine Green', hex: '#14532d', rim: '#facc15' },
  { id: 'espresso', nameEs: 'Madera Oscura', nameEn: 'Dark Walnut', hex: '#451a03', rim: '#fbbf24' },
  { id: 'pearl', nameEs: 'Blanco Perla', nameEn: 'Snow Pearl', hex: '#e2e8f0', rim: '#d97706' },
];
