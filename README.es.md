# react-image-markup

Anota imágenes en React: flechas, texto, figuras, pasos numerados, ocultar datos y recortar.
**Licencia MIT, sin marca de agua y sin dependencias.**

[English](./README.md)

![El editor con una flecha, un recuadro, una nota y una cifra oculta](https://unpkg.com/@fullstackcolombia/react-image-markup@0.1.2/docs/preview.png)

## DEMO

Pruébalo en tu navegador: **[probar-plugins.vercel.app/react-image-markup](https://probar-plugins.vercel.app/react-image-markup)**

## Por qué usarlo

- **Lo que ves es lo que exportas.** La pantalla y la exportación usan el mismo motor de dibujo.
- **Las anotaciones siguen siendo editables.** Son JSON: guárdalas en tu base de datos y ábrelas después.
- **Ocultar datos de verdad.** En la imagen exportada, los píxeles se reemplazan por un bloque sólido y opaco.
- **Listo para usar.** Barra de herramientas, deshacer/rehacer, zoom, táctil, teclado, temas claro y oscuro, inglés y español.
- **Con tipos y compatible con SSR.** Escrito en TypeScript; funciona con React 18 y 19, Next.js y Vite.

## Instalación

```bash
npm install @fullstackcolombia/react-image-markup
```

## Inicio rápido

```tsx
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';
import '@fullstackcolombia/react-image-markup/styles.css';

export function Captura() {
  return (
    <ImageMarkup
      src="/captura.png"
      locale="es"
      onSave={async ({ blob, document }) => {
        const body = new FormData();
        body.append('imagen', blob, 'anotada.png');
        body.append('anotaciones', JSON.stringify(document));
        await fetch('/api/capturas', { method: 'POST', body });
      }}
    />
  );
}
```

El botón Guardar queda deshabilitado mientras la promesa de `onSave` está pendiente.

## Guardar y volver a editar

```tsx
import { useState } from 'react';
import { ImageMarkup, type MarkupDocument } from '@fullstackcolombia/react-image-markup';

export function Editor({ src, guardado }: { src: string; guardado: MarkupDocument }) {
  const [documento, setDocumento] = useState(guardado);
  return <ImageMarkup src={src} locale="es" value={documento} onChange={setDocumento} />;
}
```

`onChange` se llama una vez por acción terminada. Si no necesitas controlar el documento, usa
`defaultValue`.

## Exportar sin el editor

```ts
import { renderMarkup, type MarkupDocument } from '@fullstackcolombia/react-image-markup';

export const miniatura = (src: string, documento: MarkupDocument) =>
  renderMarkup(src, documento, { type: 'image/webp', maxWidth: 320 });
```

Se ejecuta en el navegador, porque necesita un canvas.

## Ocultar datos sensibles

Usa **Tachar**, no Pixelar. El pixelado es un efecto visual: a veces se pueden recuperar textos o
números cortos.

Tachar protege solo la **imagen exportada**. La imagen original y el documento conservan todo, así
que no los envíes a quien no deba ver esos datos.

## Imágenes de otro dominio

El servidor de la imagen debe enviar `Access-Control-Allow-Origin` y el componente necesita
`crossOrigin="anonymous"`. Sin eso, el navegador bloquea la exportación.

## Más información

Propiedades, atajos de teclado, estilos, Next.js y migración desde marker.js 2: consulta el
[README en inglés](./README.md#props).

## Licencia

[MIT](./LICENSE) © [FullStack Colombia](https://fullstackcolombia.com)
