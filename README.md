# ❄️ Merry Globe — Cabina Navideña & Esfera de Nieve 3D

Aplicación web interactiva para Navidad 100% del lado del cliente: saca 4 fotos con fondos navideños en tiempo real (recorte IA en el navegador), decóralas con pinceles festivos y stickers, y transforma tu tira fotográfica en una esfera de nieve 3D interactiva lista para compartir en redes o imprimir en 3D.

## Funcionalidades principales

- **1. Cabina de Fotos (`Fotos / Snap`):** Cámara en vivo con marco de luces navideñas, cuenta regresiva `3-2-1`, segmentación de fondo en tiempo real con MediaPipe Tasks Vision, 6 escenarios navideños, subida de fotos desde galería y modo demo instantáneo.
- **2. Estudio de Decoración (`Decorar / Decorate`):** 6 pinceles procedurales (*Brillante, Caramelo, Lunares, Glitter, Luces navideñas y Borrador*), Deshacer/Rehacer, stickers y accesorios navideños arrastrables/rotables/escalables, 5 marcos, texto editable y descarga en PNG HD (`1200x3600`).
- **3. Esfera Navideña 3D (`Esfera 3D / Snow globe`):** Escena WebGL interactiva con Three.js y React Three Fiber, rotación 360°, botón de agitar tormenta de nieve, 6 figuras 3D navideñas personalizables, base con texto curvo dorado, foto HD, video 360° (WebM) y tarjeta 9:16 para Instagram Stories / TikTok.
- **4. Imprimir y Exportar en 3D (`Imprimir 3D / Print in 3D`):** Exportación directa de `.GLB` (modelo 3D con texturas) y `.STL` (malla sólida escalada a ~100 mm lista para slicers de impresión 3D).
- **Bilingüe ES / EN:** Selector de idioma instantáneo en el encabezado.

## Desarrollo local

```bash
pnpm install
pnpm dev
```

## Tests y Build de Producción

```bash
pnpm test
pnpm build
```

## Despliegue en Vercel

1. Sube este repositorio a GitHub/GitLab/Bitbucket (o usa `vercel` CLI).
2. Importa el proyecto en [Vercel](https://vercel.com) — detectará Vite automáticamente con `vercel.json` incluido.
3. Obtendrás HTTPS automático (necesario para acceso a cámara WebRTC en navegadores modernos).
