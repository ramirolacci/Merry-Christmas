import { describe, it, expect, beforeEach } from 'vitest';
import { useBoothStore } from '../store/useBoothStore';
import { computeCropRect } from '../utils/segmentation';

describe('useBoothStore', () => {
  beforeEach(() => {
    useBoothStore.setState({
      language: 'es',
      activeStep: 'snap',
      photos: [null, null, null, null],
      backdrops: ['winter-village', 'cozy-red', 'northern-lights', 'pine-bokeh'],
      selectedSlot: 0,
      frameId: 'candy',
      caption: 'Happy Holidays 2026',
      strokes: [],
      redoStrokes: [],
      stickers: [],
      selectedStickerId: null,
      activeBrush: 'glossy',
      brushColor: '#ef4444',
      brushSize: 16,
    });
  });

  it('manages photo slots and backdrop assignments cleanly', () => {
    const store = useBoothStore.getState();
    store.setPhoto(0, 'data:image/jpeg;base64,abc');
    store.setSlotBackdrop(1, 'candy-studio');
    expect(useBoothStore.getState().photos[0]).toBe('data:image/jpeg;base64,abc');
    expect(useBoothStore.getState().backdrops[1]).toBe('candy-studio');

    store.setAllBackdrops('northern-lights');
    expect(useBoothStore.getState().backdrops).toEqual([
      'northern-lights',
      'northern-lights',
      'northern-lights',
      'northern-lights',
    ]);
  });

  it('supports drawing stroke history with undo, redo, and clear', () => {
    const store = useBoothStore.getState();
    store.addStroke({
      id: 's1',
      brush: 'candy',
      color: '#ef4444',
      size: 18,
      points: [{ x: 0.1, y: 0.2 }, { x: 0.5, y: 0.6 }],
    });
    store.addStroke({
      id: 's2',
      brush: 'lights',
      color: '#facc15',
      size: 20,
      points: [{ x: 0.2, y: 0.3 }],
    });

    expect(useBoothStore.getState().strokes).toHaveLength(2);
    store.undoStroke();
    expect(useBoothStore.getState().strokes).toHaveLength(1);
    expect(useBoothStore.getState().redoStrokes).toHaveLength(1);

    store.redoStroke();
    expect(useBoothStore.getState().strokes).toHaveLength(2);
    expect(useBoothStore.getState().redoStrokes).toHaveLength(0);

    store.clearStrokes();
    expect(useBoothStore.getState().strokes).toHaveLength(0);
  });

  it('adds, updates, and removes stickers and toggles snow globe figurines', () => {
    const store = useBoothStore.getState();
    store.addSticker('santa-hat', 0.4, 0.2);
    const created = useBoothStore.getState().stickers[0];
    expect(created).toBeDefined();
    expect(created.assetId).toBe('santa-hat');

    store.updateSticker(created.id, { scale: 1.5, rotation: 25 });
    expect(useBoothStore.getState().stickers[0].scale).toBe(1.5);
    expect(useBoothStore.getState().stickers[0].rotation).toBe(25);

    store.removeSticker(created.id);
    expect(useBoothStore.getState().stickers).toHaveLength(0);

    const prevReindeer = useBoothStore.getState().globe.figurines.reindeer;
    store.toggleFigurine('reindeer');
    expect(useBoothStore.getState().globe.figurines.reindeer).toBe(!prevReindeer);

    const prevShake = useBoothStore.getState().globe.shakeCount;
    store.triggerShake();
    expect(useBoothStore.getState().globe.shakeCount).toBe(prevShake + 1);
  });

  it('enforces caption length limit and brush size bounds', () => {
    const store = useBoothStore.getState();
    store.setCaption('A very long holiday greeting that exceeds thirty two characters easily');
    expect(useBoothStore.getState().caption.length).toBeLessThanOrEqual(32);

    store.setBrushSize(200);
    expect(useBoothStore.getState().brushSize).toBe(48);
    store.setBrushSize(1);
    expect(useBoothStore.getState().brushSize).toBe(4);
  });

  it('computes Instagram-style portrait crop rectangles cleanly with pan and zoom', () => {
    // Tall 9:16 portrait photo (900x1600) cropped into 4:3 slot (640x480)
    const topCrop = computeCropRect(900, 1600, 640, 480, { x: 0.5, y: 0, zoom: 1 });
    expect(topCrop.sy).toBe(0);
    expect(topCrop.sw).toBe(900);
    expect(topCrop.sh).toBeCloseTo(675, 1);

    const zoomed = computeCropRect(900, 1600, 640, 480, { x: 0.5, y: 0.5, zoom: 2 });
    expect(zoomed.sw).toBeCloseTo(450, 1);
    expect(zoomed.sh).toBeCloseTo(337.5, 1);
  });

  it('keeps strip caption and 3D globe engraving independent and tracks figurine customization', () => {
    const store = useBoothStore.getState();
    store.setCaption('Tira Familiar');
    store.setGlobeCaption('Navidad 2026');
    expect(useBoothStore.getState().caption).toBe('Tira Familiar');
    expect(useBoothStore.getState().globeCaption).toBe('Navidad 2026');

    store.enableAllFigurines();
    const all = useBoothStore.getState().globe.figurines;
    expect(Object.values(all).every(Boolean)).toBe(true);
    expect(useBoothStore.getState().globe.hasCustomizedFigurines).toBe(true);

    store.toggleFigurine('reindeer');
    expect(useBoothStore.getState().globe.figurines.reindeer).toBe(false);
  });
});
