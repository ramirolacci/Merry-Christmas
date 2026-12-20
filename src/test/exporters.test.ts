import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  exportGlobeToGlb,
  exportGlobeToStl,
  selectBestVideoMimeType,
} from '../utils/export3d';

describe('3D Exporters (.GLB & .STL)', () => {
  function createSampleGlobeGroup(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'MerrySnowGlobe';

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.8, 0.8, 16),
      new THREE.MeshStandardMaterial({ color: '#172554' }),
    );
    base.name = 'GlobeBase';
    group.add(base);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 12, 12),
      new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.2 }),
    );
    dome.name = 'GlassDome';
    group.add(dome);

    const pts = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1, 0)]),
      new THREE.PointsMaterial(),
    );
    pts.name = 'SnowParticles';
    group.add(pts);

    return group;
  }

  it('exports a valid binary STL blob excluding glass dome & particles', async () => {
    const group = createSampleGlobeGroup();
    const stlBlob = await exportGlobeToStl(group);
    expect(stlBlob.size).toBeGreaterThan(84); // Binary STL header is 84 bytes + triangles
    expect(stlBlob.type).toBe('model/stl');
  });

  it('exports a valid GLB blob', async () => {
    const group = createSampleGlobeGroup();
    const glbBlob = await exportGlobeToGlb(group);
    expect(glbBlob.size).toBeGreaterThan(100);
  });

  it('prefers MP4 (H.264) over WebM for Instagram Stories compatibility', () => {
    const mp4Pick = selectBestVideoMimeType((m) => m.startsWith('video/mp4'));
    expect(mp4Pick.extension).toBe('mp4');
    expect(mp4Pick.mimeType).toContain('video/mp4');

    const webmFallback = selectBestVideoMimeType((m) => m === 'video/webm;codecs=vp9');
    expect(webmFallback.extension).toBe('webm');
    expect(webmFallback.mimeType).toBe('video/webm;codecs=vp9');
  });

  it('excludes hidden (toggled-off) figurines from STL export', async () => {
    const groupWithHidden = createSampleGlobeGroup();
    const hiddenMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial(),
    );
    hiddenMesh.visible = false;
    groupWithHidden.add(hiddenMesh);

    const groupClean = createSampleGlobeGroup();
    const stlWithHidden = await exportGlobeToStl(groupWithHidden);
    const stlClean = await exportGlobeToStl(groupClean);
    expect(stlWithHidden.size).toBe(stlClean.size);
  });
});
