# react-image-markup

[![npm version](https://img.shields.io/npm/v/@fullstackcolombia/react-image-markup)](https://www.npmjs.com/package/@fullstackcolombia/react-image-markup)
[![license](https://img.shields.io/npm/l/@fullstackcolombia/react-image-markup)](./LICENSE)
![types included](https://img.shields.io/badge/types-included-blue)
![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)

Annotate images in React: arrows, text, shapes, numbered steps, redaction and cropping.
**MIT licensed, no watermark, zero dependencies.**

[Español](https://github.com/fullstackcolombia/react-image-markup/blob/main/README.es.md)

![The editor with an arrow, a box, a note and a redacted figure](https://raw.githubusercontent.com/fullstackcolombia/react-image-markup/main/docs/preview.png)

## Why

- **What you see is what you export.** Screen and export share the same renderer.
- **Annotations stay editable.** They are plain JSON: store them in your database and open them again later.
- **Redaction you can trust.** The exported pixels are replaced by a solid, opaque block.
- **Ready to use.** Toolbar, undo/redo, zoom, touch, keyboard, light and dark themes, English and Spanish.
- **Typed and SSR safe.** Written in TypeScript; works with React 18 and 19, Next.js and Vite.

## Install

```bash
npm install @fullstackcolombia/react-image-markup
```

## Quick start

```tsx
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';
import '@fullstackcolombia/react-image-markup/styles.css';

export function Screenshot() {
  return (
    <ImageMarkup
      src="/screenshot.png"
      onSave={async ({ blob, document }) => {
        const body = new FormData();
        body.append('image', blob, 'annotated.png');
        body.append('markup', JSON.stringify(document));
        await fetch('/api/screenshots', { method: 'POST', body });
      }}
    />
  );
}
```

The Save button is disabled while the promise returned by `onSave` is pending.

## Examples

### Let the user pick an image

```tsx
import { useState } from 'react';
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';

export function Picker() {
  const [file, setFile] = useState<File | null>(null);
  return file ? (
    <ImageMarkup src={file} />
  ) : (
    <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
  );
}
```

### Save and edit again later

```tsx
import { useState } from 'react';
import { ImageMarkup, type MarkupDocument } from '@fullstackcolombia/react-image-markup';

export function Editor({ src, saved }: { src: string; saved: MarkupDocument }) {
  const [markup, setMarkup] = useState(saved);
  return <ImageMarkup src={src} value={markup} onChange={setMarkup} />;
}
```

`onChange` fires once per finished action, not on every pointer move. Use `defaultValue` instead of
`value` if you do not need to control it.

### Only the tools you need

```tsx
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';

export const Redactor = () => (
  <ImageMarkup src="/invoice.png" tools={['select', 'redact', 'crop']} defaultTool="redact" />
);
```

### Export from your own button

```tsx
import { useRef } from 'react';
import { ImageMarkup, type ImageMarkupHandle } from '@fullstackcolombia/react-image-markup';

export function WithRef() {
  const editor = useRef<ImageMarkupHandle>(null);
  const download = async () => {
    const url = await editor.current?.toDataURL({ type: 'image/jpeg', quality: 0.9, maxWidth: 1600 });
    if (url) Object.assign(document.createElement('a'), { href: url, download: 'image.jpg' }).click();
  };
  return (
    <>
      <ImageMarkup ref={editor} src="/photo.jpg" />
      <button onClick={download}>Download</button>
    </>
  );
}
```

### Export without the editor

```ts
import { renderMarkup, type MarkupDocument } from '@fullstackcolombia/react-image-markup';

export const thumbnail = (src: string, markup: MarkupDocument) =>
  renderMarkup(src, markup, { type: 'image/webp', maxWidth: 320 });
```

It runs in the browser, since it needs a canvas.

### Next.js (App Router)

Import the stylesheet in `app/layout.tsx` and use the editor from a client component:

```tsx
'use client';
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';

export default function Page() {
  return <ImageMarkup src="/screenshot.png" onSave={({ blob }) => console.log(blob.size)} />;
}
```

## Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `src` | `string \| Blob` | required | URL, data URL, `File` or `Blob` |
| `value` | `MarkupDocument` | | Controlled document. A value other than the last one emitted restarts the undo history |
| `defaultValue` | `MarkupDocument` | empty | Initial document when uncontrolled |
| `onChange` | `(doc) => void` | | Once per finished action |
| `onSave` | `({ blob, document }) => void \| Promise<void>` | | Shows the Save button |
| `onError` | `(error: Error) => void` | | Loading and export failures |
| `tools` | `ToolId[]` | all | Order and subset of the toolbar. `crop` also brings the Rotate button |
| `defaultTool` | `ToolId` | `'arrow'` | Tool selected at start |
| `colors` | `string[]` | 8 colors | Palette |
| `exportOptions` | `ExportOptions` | PNG | `type`, `quality` and `maxWidth` used by Save |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | |
| `locale` | `'en' \| 'es'` | `'en'` | |
| `labels` | `Partial<Labels>` | | Override any text or add a language |
| `readOnly` | `boolean` | `false` | View and zoom only |
| `crossOrigin` | `'anonymous' \| 'use-credentials'` | | Needed to export images from another origin |
| `className`, `style` | | | Applied to the root element |

`ToolId`: `select`, `arrow`, `line`, `rect`, `ellipse`, `pen`, `highlighter`, `text`, `step`,
`redact`, `pixelate`, `crop`.

### Ref

`toBlob(options?)`, `toDataURL(options?)`, `getDocument()`, `undo()`, `redo()`, `clear()`.

### Document

```ts
interface MarkupDocument {
  version: 1;
  shapes: Shape[];
  crop: { x: number; y: number; width: number; height: number } | null;
  rotation: 0 | 90 | 180 | 270;
}
```

Coordinates are pixels of the original image, so a document does not depend on screen size or zoom.
Create an empty one with `createDocument()`.

## Hiding sensitive data

Use **Redact**, not Pixelate. Pixelation is a visual effect: short texts and numbers can sometimes be
recovered from it.

Redaction protects the **exported image** only. The original image and the document still contain
everything, so do not send them to people who should not see the hidden data.

## Images from another origin

Browsers block exporting images from other origins unless the server allows it. Send
`Access-Control-Allow-Origin` from the image server and set `crossOrigin="anonymous"`. Otherwise the
export fails with an `ImageMarkupError`:

```ts
import { ImageMarkupError } from '@fullstackcolombia/react-image-markup';

export function explain(error: Error) {
  if (error instanceof ImageMarkupError && error.code === 'tainted-canvas') {
    return 'This image server does not allow exporting.';
  }
  return error.message;
}
```

Codes: `load-failed`, `tainted-canvas`, `export-failed`, `unsupported-environment`.

## Styling

The editor is 560px tall by default. Change it with `style`, `className` or these variables:

```css
.my-editor {
  height: 80vh;
  --rim-accent: #7c3aed;
  --rim-radius: 0;
}
```

Also available: `--rim-bg`, `--rim-surface`, `--rim-stage`, `--rim-fg`, `--rim-muted`,
`--rim-border`, `--rim-hover`, `--rim-accent-fg`, `--rim-danger`.

## Keyboard

Shortcuts work only while the focus is inside the editor.

| Key | Action | Key | Action |
|---|---|---|---|
| `V` | Select | `T` | Text |
| `A` | Arrow | `N` | Numbered step |
| `L` | Line | `B` | Redact |
| `R` | Rectangle | `X` | Pixelate |
| `O` | Ellipse | `C` | Crop |
| `P` | Pen | `H` | Highlighter |

`J` / `K` select the next or previous shape · `Enter` edit the selected text or apply the crop ·
`Ctrl/Cmd+Enter` confirm the text · `Ctrl/Cmd+Z` undo · `Ctrl/Cmd+Shift+Z` or `Ctrl+Y` redo ·
`Ctrl/Cmd+D` duplicate · `Delete` remove · arrows move (`Shift` for 10px) · `Shift` while drawing
keeps proportions or 45° angles · `Ctrl/Cmd+wheel` zoom · `Space`+drag pan · `Esc` cancel.

## Migrating from marker.js 2

| marker.js 2 | react-image-markup |
|---|---|
| `new MarkerArea(img)` and `show()` | `<ImageMarkup src={url} />` |
| `addEventListener('render', e => e.dataUrl)` | `onSave={({ blob }) => …}` or `ref.toDataURL()` |
| `e.state` | `document` in `onSave`, or `onChange` |
| `restoreState(state)` | `value` or `defaultValue` |

Saved marker.js states use a different format and are not converted automatically.

## Contributing

```bash
npm install
npm test
npm run build
```

Bugs and ideas: [GitHub issues](https://github.com/fullstackcolombia/react-image-markup/issues).

## License

[MIT](./LICENSE) © [FullStack Colombia](https://fullstackcolombia.com)
