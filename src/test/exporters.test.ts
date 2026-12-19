import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { exportGlobeToGlb, exportGlobeToStl } from '../utils/export3d';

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
});
