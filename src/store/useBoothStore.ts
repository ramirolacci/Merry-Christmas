import { create } from 'zustand';
import type { Language } from '../i18n/translations';

export type AppStep = 'snap' | 'decorate' | 'snowglobe' | 'print3d';

export type BrushType = 'glossy' | 'candy' | 'polka' | 'glitter' | 'lights' | 'eraser';

export interface StrokePoint {
  x: number; // normalized 0..1 relative to strip canvas width
  y: number; // normalized 0..1 relative to strip canvas height
}

export interface DrawStroke {
  id: string;
  brush: BrushType;
  color: string;
  size: number; // px in base 600px strip width
  points: StrokePoint[];
}

export interface PlacedSticker {
  id: string;
  assetId: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  scale: number; // 0.3 .. 2.5
  rotation: number; // degrees -180..180
}

export interface GlobeFigurines {
  trees: boolean;
  reindeer: boolean;
  house: boolean;
  penguin: boolean;
  snowman: boolean;
  candle: boolean;
  gifts: boolean;
  lantern: boolean;
}

export type DraggableFigurineId =
  | 'tree1'
  | 'tree2'
  | 'tree3'
  | 'reindeer'
  | 'house'
  | 'penguin'
  | 'snowman'
  | 'candle'
  | 'gifts'
  | 'giftsFront'
  | 'lantern';

export const DEFAULT_FIGURINE_POSITIONS: Record<DraggableFigurineId, [number, number]> = {
  tree1: [-1.22, -0.28],
  tree2: [-0.68, 0.45],
  tree3: [0.65, -0.95],
  reindeer: [-1.35, 0.72],
  house: [1.08, -0.22],
  penguin: [-1.12, -0.88],
  snowman: [1.46, 0.72],
  candle: [0.82, 1.08],
  gifts: [-0.12, -1.05],
  giftsFront: [0.08, 1.16],
  lantern: [-0.68, -0.68],
};

export const DEFAULT_FIGURINE_ROTATIONS: Record<DraggableFigurineId, number> = {
  tree1: 0,
  tree2: 0,
  tree3: 0,
  reindeer: -0.95,
  house: 0,
  penguin: -2.65,
  snowman: 0,
  candle: 0,
  gifts: 0,
  giftsFront: 0,
  lantern: 0,
};

export interface GlobeConfig {
  baseColorId: string;
  snowIntensity: number; // 0.3 .. 2.0
  autoRotate: boolean;
  shakeCount: number;
  showWatermark: boolean;
  figurines: GlobeFigurines;
  hasCustomizedFigurines: boolean;
  figurinePositions: Record<DraggableFigurineId, [number, number]>;
  figurineRotations: Record<DraggableFigurineId, number>;
}

export interface PhotoCrop {
  x: number; // 0..1 focal point horizontal (0.5 = center)
  y: number; // 0..1 focal point vertical (0.35 = upper-center ideal for portraits)
  zoom: number; // 1..2.4
}

export const DEFAULT_CROP: PhotoCrop = { x: 0.5, y: 0.35, zoom: 1 };

export interface BoothState {
  language: Language;
  activeStep: AppStep;

  // Snap step (4 photo slots)
  photos: (string | null)[]; // final framed (+ optional AI backdrop) 4:3 images used in Decorate & 3D
  rawPhotos: (string | null)[]; // full uncropped originals for drag-to-frame & backdrop re-application
  photoCrops: PhotoCrop[];
  backdrops: string[]; // 4 backdrop IDs
  selectedSlot: number; // 0..3
  aiSegmentationEnabled: boolean;
  mirrorCamera: boolean;

  // Decorate step
  frameId: string;
  caption: string; // Photo strip footer caption
  globeCaption: string; // Independent 3D snow globe pedestal gold engraving
  strokes: DrawStroke[];
  redoStrokes: DrawStroke[];
  stickers: PlacedSticker[];
  selectedStickerId: string | null;

  // Active brush tool settings
  activeBrush: BrushType;
  brushColor: string;
  brushSize: number;

  // Snow globe 3D config
  globe: GlobeConfig;

  // Actions
  setLanguage: (lang: Language) => void;
  setActiveStep: (step: AppStep) => void;
  setSelectedSlot: (index: number) => void;
  setPhoto: (index: number, dataUrl: string | null) => void;
  setRawPhoto: (index: number, dataUrl: string | null) => void;
  setPhotoCrop: (index: number, patch: Partial<PhotoCrop>) => void;
  setAllPhotos: (photos: (string | null)[]) => void;
  setSlotBackdrop: (index: number, backdropId: string) => void;
  setAllBackdrops: (backdropId: string) => void;
  setAiSegmentationEnabled: (enabled: boolean) => void;
  setMirrorCamera: (mirror: boolean) => void;

  setFrameId: (frameId: string) => void;
  setCaption: (caption: string) => void;
  setGlobeCaption: (globeCaption: string) => void;
  setActiveBrush: (brush: BrushType) => void;
  setBrushColor: (color: string) => void;
  setBrushSize: (size: number) => void;

  addStroke: (stroke: DrawStroke) => void;
  undoStroke: () => void;
  redoStroke: () => void;
  clearStrokes: () => void;

  addSticker: (assetId: string, x?: number, y?: number) => void;
  updateSticker: (id: string, patch: Partial<Omit<PlacedSticker, 'id'>>) => void;
  removeSticker: (id: string) => void;
  clearStickers: () => void;
  setSelectedStickerId: (id: string | null) => void;

  updateGlobe: (patch: Partial<GlobeConfig>) => void;
  toggleFigurine: (key: keyof GlobeFigurines) => void;
  enableAllFigurines: () => void;
  setFigurinePosition: (id: DraggableFigurineId, pos: [number, number]) => void;
  setFigurineRotation: (id: DraggableFigurineId, rad: number) => void;
  rotateFigurine: (id: DraggableFigurineId, deltaRad: number) => void;
  resetFigurinePositions: () => void;
  triggerShake: () => void;
}

const detectDefaultLanguage = (): Language => {
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('en')) {
    return 'en';
  }
  return 'es';
};

const isMobileViewport = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? !window.matchMedia('(min-width: 768px)').matches
    : false;

const createInitialFigurines = (allEnabled: boolean): GlobeFigurines => ({
  trees: allEnabled,
  reindeer: allEnabled,
  house: allEnabled,
  penguin: allEnabled,
  snowman: allEnabled,
  candle: allEnabled,
  gifts: allEnabled,
  lantern: allEnabled,
});

export const useBoothStore = create<BoothState>((set) => ({
  language: detectDefaultLanguage(),
  activeStep: 'snap',

  photos: [null, null, null, null],
  rawPhotos: [null, null, null, null],
  photoCrops: [
    { ...DEFAULT_CROP },
    { ...DEFAULT_CROP },
    { ...DEFAULT_CROP },
    { ...DEFAULT_CROP },
  ],
  backdrops: ['winter-village', 'cozy-red', 'northern-lights', 'pine-bokeh'],
  selectedSlot: 0,
  aiSegmentationEnabled: false,
  mirrorCamera: true,

  frameId: 'candy',
  caption: 'Happy Holidays 2026',
  globeCaption: 'Happy Holidays 2026',
  strokes: [],
  redoStrokes: [],
  stickers: [],
  selectedStickerId: null,

  activeBrush: 'glossy',
  brushColor: '#ef4444',
  brushSize: 16,

  globe: {
    baseColorId: 'crimson',
    snowIntensity: 1.0,
    autoRotate: true,
    shakeCount: 0,
    showWatermark: true,
    figurines: createInitialFigurines(isMobileViewport()),
    hasCustomizedFigurines: false,
    figurinePositions: { ...DEFAULT_FIGURINE_POSITIONS },
    figurineRotations: { ...DEFAULT_FIGURINE_ROTATIONS },
  },

  setLanguage: (language) => set({ language }),
  setActiveStep: (activeStep) => set({ activeStep }),
  setSelectedSlot: (selectedSlot) => set({ selectedSlot: Math.max(0, Math.min(3, selectedSlot)) }),

  setPhoto: (index, dataUrl) =>
    set((state) => {
      const next = [...state.photos];
      next[index] = dataUrl;
      return { photos: next };
    }),

  setRawPhoto: (index, dataUrl) =>
    set((state) => {
      const next = [...state.rawPhotos];
      next[index] = dataUrl;
      const crops = [...state.photoCrops];
      if (!dataUrl) crops[index] = { ...DEFAULT_CROP };
      return { rawPhotos: next, photoCrops: crops };
    }),

  setPhotoCrop: (index, patch) =>
    set((state) => {
      const crops = [...state.photoCrops];
      const cur = crops[index] ?? DEFAULT_CROP;
      crops[index] = {
        x: Math.max(0, Math.min(1, patch.x ?? cur.x)),
        y: Math.max(0, Math.min(1, patch.y ?? cur.y)),
        zoom: Math.max(1, Math.min(2.4, patch.zoom ?? cur.zoom)),
      };
      return { photoCrops: crops };
    }),

  setAllPhotos: (photos) =>
    set({
      photos: photos.slice(0, 4),
      rawPhotos: photos.slice(0, 4),
      photoCrops: [
        { ...DEFAULT_CROP },
        { ...DEFAULT_CROP },
        { ...DEFAULT_CROP },
        { ...DEFAULT_CROP },
      ],
    }),

  setSlotBackdrop: (index, backdropId) =>
    set((state) => {
      const next = [...state.backdrops];
      next[index] = backdropId;
      return { backdrops: next };
    }),

  setAllBackdrops: (backdropId) =>
    set({ backdrops: [backdropId, backdropId, backdropId, backdropId] }),

  setAiSegmentationEnabled: (aiSegmentationEnabled) => set({ aiSegmentationEnabled }),
  setMirrorCamera: (mirrorCamera) => set({ mirrorCamera }),

  setFrameId: (frameId) => set({ frameId }),
  setCaption: (caption) => set({ caption: caption.slice(0, 32) }),
  setGlobeCaption: (globeCaption) => set({ globeCaption: globeCaption.slice(0, 32) }),
  setActiveBrush: (activeBrush) => set({ activeBrush }),
  setBrushColor: (brushColor) => set({ brushColor }),
  setBrushSize: (brushSize) => set({ brushSize: Math.max(4, Math.min(48, brushSize)) }),

  addStroke: (stroke) =>
    set((state) => ({
      strokes: [...state.strokes, stroke],
      redoStrokes: [],
    })),

  undoStroke: () =>
    set((state) => {
      if (state.strokes.length === 0) return state;
      const last = state.strokes[state.strokes.length - 1];
      return {
        strokes: state.strokes.slice(0, -1),
        redoStrokes: [last, ...state.redoStrokes],
      };
    }),

  redoStroke: () =>
    set((state) => {
      if (state.redoStrokes.length === 0) return state;
      const [first, ...rest] = state.redoStrokes;
      return {
        strokes: [...state.strokes, first],
        redoStrokes: rest,
      };
    }),

  clearStrokes: () => set({ strokes: [], redoStrokes: [] }),

  addSticker: (assetId, x = 0.5, y = 0.25) =>
    set((state) => {
      const id = `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      // Offset slightly if multiple stickers are added consecutively
      const jitter = (state.stickers.length % 4) * 0.14;
      const clampedY = Math.min(0.84, Math.max(0.12, y + jitter));
      const sticker: PlacedSticker = {
        id,
        assetId,
        x,
        y: clampedY,
        scale: 1,
        rotation: 0,
      };
      return {
        stickers: [...state.stickers, sticker],
        selectedStickerId: id,
      };
    }),

  updateSticker: (id, patch) =>
    set((state) => ({
      stickers: state.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    })),

  removeSticker: (id) =>
    set((state) => ({
      stickers: state.stickers.filter((s) => s.id !== id),
      selectedStickerId: state.selectedStickerId === id ? null : state.selectedStickerId,
    })),

  clearStickers: () => set({ stickers: [], selectedStickerId: null }),
  setSelectedStickerId: (selectedStickerId) => set({ selectedStickerId }),

  updateGlobe: (patch) =>
    set((state) => ({
      globe: { ...state.globe, ...patch },
    })),

  toggleFigurine: (key) =>
    set((state) => ({
      globe: {
        ...state.globe,
        hasCustomizedFigurines: true,
        figurines: {
          ...state.globe.figurines,
          [key]: !state.globe.figurines[key],
        },
      },
    })),

  enableAllFigurines: () =>
    set((state) => ({
      globe: {
        ...state.globe,
        hasCustomizedFigurines: true,
        figurines: createInitialFigurines(true),
      },
    })),

  setFigurinePosition: (id, pos) =>
    set((state) => ({
      globe: {
        ...state.globe,
        figurinePositions: {
          ...state.globe.figurinePositions,
          [id]: pos,
        },
      },
    })),

  setFigurineRotation: (id, rad) =>
    set((state) => ({
      globe: {
        ...state.globe,
        figurineRotations: {
          ...state.globe.figurineRotations,
          [id]: rad,
        },
      },
    })),

  rotateFigurine: (id, deltaRad) =>
    set((state) => ({
      globe: {
        ...state.globe,
        figurineRotations: {
          ...state.globe.figurineRotations,
          [id]: (state.globe.figurineRotations[id] ?? 0) + deltaRad,
        },
      },
    })),

  resetFigurinePositions: () =>
    set((state) => ({
      globe: {
        ...state.globe,
        figurinePositions: { ...DEFAULT_FIGURINE_POSITIONS },
        figurineRotations: { ...DEFAULT_FIGURINE_ROTATIONS },
      },
    })),

  triggerShake: () =>
    set((state) => ({
      globe: { ...state.globe, shakeCount: state.globe.shakeCount + 1 },
    })),
}));
