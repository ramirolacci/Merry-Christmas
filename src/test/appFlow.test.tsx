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
    expect(screen.getByText('Fotos')).toBeInTheDocument();
    expect(screen.getByText('Decorar')).toBeInTheDocument();
    expect(screen.getByText('Esfera 3D')).toBeInTheDocument();
    expect(screen.getByText('Imprimir 3D')).toBeInTheDocument();

    const langBtn = screen.getByText('ES').closest('button')!;
    fireEvent.click(langBtn);

    expect(screen.getByText('Snap')).toBeInTheDocument();
    expect(screen.getByText('Decorate')).toBeInTheDocument();
    expect(screen.getByText('Snow globe')).toBeInTheDocument();
    expect(screen.getByText('Print in 3D')).toBeInTheDocument();
  });

  it('navigates between all 4 steps via header tabs', () => {
    render(<Header />);
    fireEvent.click(screen.getByText('Decorar'));
    expect(useBoothStore.getState().activeStep).toBe('decorate');

    fireEvent.click(screen.getByText('Esfera 3D'));
    expect(useBoothStore.getState().activeStep).toBe('snowglobe');

    fireEvent.click(screen.getByText('Imprimir 3D'));
    expect(useBoothStore.getState().activeStep).toBe('print3d');
  });

  it('ships complete festive datasets for backdrops, stickers, cutouts, and frames', () => {
    expect(BACKDROPS.length).toBeGreaterThanOrEqual(6);
    expect(FRAME_STYLES.length).toBeGreaterThanOrEqual(5);
    expect(STICKER_ASSETS.filter((s) => s.category === 'cutout').length).toBeGreaterThanOrEqual(6);
    expect(STICKER_ASSETS.filter((s) => s.category === 'sticker').length).toBeGreaterThanOrEqual(8);
  });
});
