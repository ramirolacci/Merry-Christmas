import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Header } from '../components/layout/Header';
import { useBoothStore } from '../store/useBoothStore';
import { BACKDROPS } from '../data/backdrops';
import { STICKER_ASSETS } from '../data/stickers';
import { FRAME_STYLES } from '../data/frames';

describe('UI Header, Navigation & i18n', () => {
  beforeEach(() => {
    useBoothStore.setState({
      language: 'es',
      activeStep: 'snap',
      photos: [null, null, null, null],
    });
  });

  it('switches language between Spanish and English', () => {
    render(<Header />);
    expect(screen.getAllByText('Fotos').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Decorar').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Esfera 3D').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Imprimir 3D').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByText('EN'));

    expect(screen.getAllByText('Snap').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Decorate').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Snow globe').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Print in 3D').length).toBeGreaterThan(0);
  });

  it('navigates between all 4 steps via header tabs', () => {
    render(<Header />);
    fireEvent.click(screen.getAllByText('Decorar')[0]);
    expect(useBoothStore.getState().activeStep).toBe('decorate');

    fireEvent.click(screen.getAllByText('Esfera 3D')[0]);
    expect(useBoothStore.getState().activeStep).toBe('snowglobe');

    fireEvent.click(screen.getAllByText('Imprimir 3D')[0]);
    expect(useBoothStore.getState().activeStep).toBe('print3d');
  });

  it('ships complete festive datasets for backdrops, stickers, cutouts, and frames', () => {
    expect(BACKDROPS.length).toBeGreaterThanOrEqual(6);
    expect(FRAME_STYLES.length).toBeGreaterThanOrEqual(5);
    expect(STICKER_ASSETS.filter((s) => s.category === 'cutout').length).toBeGreaterThanOrEqual(6);
    expect(STICKER_ASSETS.filter((s) => s.category === 'sticker').length).toBeGreaterThanOrEqual(8);
  });
});
