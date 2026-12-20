<div align="center">
  <img src="public/logo-merry-globe.png" alt="Merry Globe Logo" width="88" height="88" />
  <h1>Merry Globe</h1>
  <p><strong>Cabina de Fotos Navideña &amp; Esfera de Nieve 3D Interactiva</strong></p>
  <p>
    Sácate 4 fotos con fondos navideños con IA en el navegador, decóralas con pinceles procedurales y stickers, y transforma tu tira fotográfica en una esfera de nieve 3D lista para compartir en Instagram Stories o imprimir en 3D.
  </p>

  <p>
    <img src="https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB" alt="React 18" />
    <img src="https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/threedotjs-%23000000.svg?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/MediaPipe-Vision_AI-143c2a?style=flat-square&logo=google&logoColor=ecc44d" alt="MediaPipe" />
    <img src="https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/netlify-%23000000.svg?style=for-the-badge&logo=netlify&logoColor=#00C7B7" alt="Netlify Ready" />
  </p>
</div>

---

## Galería

<table>
  <tr>
    <td width="50%" align="center">
      <img src="public/Screenshots/Screenshot_1.png" alt="01 Cabina de Fotos con Fondos IA" />
      <br />
      <sub><strong>01 · Cabina de Fotos</strong> — Cámara en vivo, subida, recorte IA y encuadre táctil</sub>
    </td>
    <td width="50%" align="center">
      <img src="public/Screenshots/Screenshot_2.png" alt="02 Estudio Creativo de Decoración" />
      <br />
      <sub><strong>02 · Decorar</strong> — 6 pinceles festivos, 28 stickers/accesorios y marcos</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="public/Screenshots/Screenshot_3.png" alt="03 Esfera Navideña 3D Interactiva" />
      <br />
      <sub><strong>03 · Esfera 3D</strong> — Escena WebGL 360°, 8 figuras animadas y vista previa Stories</sub>
    </td>
    <td width="50%" align="center">
      <img src="public/Screenshots/Screenshot_4.png" alt="04 Exportación 3D GLB y STL" />
      <br />
      <sub><strong>04 · Exportar 3D</strong> — Descarga directa en .GLB (3D/AR) y .STL para impresión 3D</sub>
    </td>
  </tr>
</table>

---

## Funcionalidades principales

- **01 · Cabina de Fotos (`Fotos / Snap`):**
  - Captura en vivo por WebRTC (compatible con escritorio, Android e iOS Safari) con cuenta regresiva `3-2-1`, disparo de 4 fotos o toma individual.
  - Segmentación de fondo en tiempo real con **MediaPipe Tasks Vision** (100% en el navegador, opcional) sobre cámara y fotos subidas, con 6 escenarios navideños ilustrados.
  - Encuadre interactivo estilo Instagram Layout (arrastrar + zoom individual por foto) sin recortar rostros.
- **02 · Estudio de Decoración (`Decorar / Decorate`):**
  - Motor Canvas 2D HD con **6 pinceles procedurales**: *Brillante, Caramelo, Lunares, Glitter, Luces navideñas* y *Borrador*, más `Deshacer / Rehacer` y atajos de teclado (`Ctrl+Z`, `Ctrl+Y`, `Supr`).
  - **16 stickers** y **12 accesorios navideños** vectoriales arrastrables con controles de tamaño, rotación y eliminación.
  - 5 estilos de marco (incluyendo rayado de caramelo continuo), texto de tira independiente y descarga en PNG HD (`1200×3600`).
- **03 · Esfera Navideña 3D (`Esfera 3D / Snow globe`):**
  - Escena WebGL interactiva 360° en **Three.js + React Three Fiber** con cúpula de vidrio, nieve animada en GPU (sin congelamientos), efecto *Agitar*, *Vista limpia* a pantalla completa y grabado dorado independiente en la base.
  - **8 figuras 3D estilizadas** con animación pop elástica (*Árboles, Reno, Casita iluminada, Pingüino, Muñeco de nieve, Vela, Regalos* y *Farolito cálido*).
  - **Modal de Vista Previa 9:16** para Instagram Stories / TikTok (Foto y Video 360° de 10s en MP4/WebM) con 4 switches individuales para personalizar textos y marco, más Web Share API nativa.
- **04 · Exportar 3D (`Exportar 3D / Export 3D`):**
  - Exportación directa a **`.GLB`** (modelo completo con materiales y textura de la tira) y **`.STL`** (malla sólida escalada a ~100 mm lista para impresión 3D, excluyendo automáticamente figuras ocultas y cúpula).
- **Experiencia Nativa Mobile + PWA + Bilingüe (ES / EN):**
  - Navegación inferior fija tipo app nativa iOS/Android, Bottom Sheet curvo, controles flotantes circulares, `manifest.webmanifest` instalable y soporte completo Español / Inglés.
  - **100% client-side:** sin backend ni almacenamiento de fotos en servidores externos.

---

## Stack tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Core** | React 18, TypeScript 5.6, Vite 6, Zustand |
| **Estilos & UI** | Tailwind CSS 3.4, Lucide Icons, diseño 60/30/10 |
| **3D & WebGL** | Three.js, `@react-three/fiber`, `@react-three/drei`, `GLTFExporter`, `STLExporter` |
| **IA en navegador** | `@mediapipe/tasks-vision` (Selfie Segmenter WASM/WebGL) |
| **Testing** | Vitest, Testing Library, jsdom |
| **Deploy** | Netlify (`netlify.toml` con HTTPS, SPA redirects y caché inmutable) |

---

## Instalación y desarrollo local

> Requisitos: **Node.js 22+** y **pnpm**

```bash
# Instalar dependencias
pnpm install

# Levantar entorno de desarrollo
pnpm dev

# Ejecutar tests automatizados
pnpm test

# Compilar build de producción
pnpm build

# Previsualizar build de producción
pnpm preview
```

---

## Despliegue en Netlify

El proyecto incluye [netlify.toml](netlify.toml) listo para producción:

1. Conecta este repositorio en [Netlify](https://app.netlify.com) (**Add new site → Import an existing project**).
2. Netlify ejecutará automáticamente `pnpm build` y publicará `dist/` con HTTPS, redirecciones SPA (`/* → /index.html`) y `Permissions-Policy` habilitado para cámara WebRTC.
3. También puedes publicar manualmente arrastrando la carpeta `dist/` en [Netlify Drop](https://app.netlify.com/drop).

---

<div align="center">
  <sub>Desarrollada por <a href="https://waveframe.com.ar/"><strong>WaveFrame Studio</strong></a> · Merry Globe v1.0</sub>
</div>
