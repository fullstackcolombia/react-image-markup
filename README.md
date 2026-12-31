# react-image-markup 🖍️

**A complete image annotation editor for React.** Add arrows, text, shapes and numbered steps, hide
sensitive data, crop and rotate, then export the result or save it as JSON to edit it again later.

[![npm version](https://img.shields.io/npm/v/@fullstackcolombia/react-image-markup)](https://www.npmjs.com/package/@fullstackcolombia/react-image-markup)
[![license](https://img.shields.io/npm/l/@fullstackcolombia/react-image-markup)](https://www.npmjs.com/package/@fullstackcolombia/react-image-markup)
![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue)
![React](https://img.shields.io/badge/React-18%20%7C%2019-61dafb)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)

![Editor with an arrow, a box, a note, numbered steps and a redacted figure](https://unpkg.com/@fullstackcolombia/react-image-markup@0.1.2/docs/preview.png)

MIT licensed. No watermark, no account, no runtime dependencies.
Documentación en español: [README.es.md](https://github.com/fullstackcolombia/react-image-markup/blob/main/README.es.md)

## 🎮 DEMO

Try it in your browser: **[probar-plugins.vercel.app/react-image-markup](https://probar-plugins.vercel.app/react-image-markup)**

## 📚 Contents

- [DEMO](#-demo)
- [Features](#-features)
- [Installation](#-installation)
- [Quick start](#-quick-start)
- [Tools](#-tools)
- [Usage examples](#-usage-examples)
- [Next.js](#-nextjs-app-router)
- [API reference](#-api-reference)
- [The markup document](#-the-markup-document)
- [Hiding sensitive data](#-hiding-sensitive-data)
- [Images from another origin](#-images-from-another-origin)
- [Theming](#-theming)
- [Languages](#-languages)
- [Keyboard shortcuts](#-keyboard-shortcuts)
- [Troubleshooting](#-troubleshooting)
- [Migrating from marker.js 2](#-migrating-from-markerjs-2)

## ✨ Features

- 🏹 **11 tools plus rotation**: arrow, line, rectangle, ellipse, pen, highlighter, text, numbered steps, redact, pixelate and crop
- 🖼️ **What you see is what you export**: the screen and the exported file share the same renderer
- 💾 **Editable annotations**: plain JSON that you can store in any database and open again
- 🔒 **Real redaction**: the exported pixels are replaced by a solid, opaque block
- ↩️ **Undo and redo**, zoom, pan and pinch
- ⌨️ **Keyboard support**: a shortcut for every tool and screen reader announcements
- 🌗 **Light, dark and automatic themes**, customizable with CSS variables
- 🌍 **English and Spanish** included; every text can be replaced
- 🎯 **Written in TypeScript**, with ESM, CommonJS and type definitions
- ⚡ **SSR safe**: works with Next.js, Vite and any React 18 or 19 setup

**Common uses:** bug reports and support tickets, design reviews, inspection photos, step-by-step
guides, and hiding personal data before sharing a screenshot.

## 📦 Installation

```bash
npm install @fullstackcolombia/react-image-markup
```

```bash
yarn add @fullstackcolombia/react-image-markup
```

```bash
pnpm add @fullstackcolombia/react-image-markup
```

Then import the stylesheet **once** in your app, for example in `main.tsx` or `app/layout.tsx`:

```tsx
import '@fullstackcolombia/react-image-markup/styles.css';
```

You do not need Tailwind or any other CSS framework.

## 🚀 Quick start

```tsx
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';
import '@fullstackcolombia/react-image-markup/styles.css';

export function Screenshot() {
  return (
    <ImageMarkup
      src="/screenshot.png"
      onSave={({ blob, document }) => {
        console.log(blob); // the annotated image, ready to upload
        console.log(document); // the annotations, ready to store as JSON
      }}
    />
  );
}
```

That is a full editor: toolbar, colors, undo/redo, zoom and a Save button.

## 🧰 Tools

| Tool | `ToolId` | Key | What it does |
|---|---|---|---|
| Select | `select` | `V` | Move, resize, restyle, duplicate or delete shapes |
| Arrow | `arrow` | `A` | Points at something |
| Line | `line` | `L` | Straight line |
| Rectangle | `rect` | `R` | Outlined or filled box |
| Ellipse | `ellipse` | `O` | Outlined or filled ellipse |
| Pen | `pen` | `P` | Freehand drawing |
| Highlighter | `highlighter` | `H` | Translucent marker |
| Text | `text` | `T` | Multi-line notes, with an optional background |
| Numbered step | `step` | `N` | Numbered circles for step-by-step guides |
| Redact | `redact` | `B` | Solid block that hides data in the exported image |
| Pixelate | `pixelate` | `X` | Visual effect only, [not for sensitive data](#-hiding-sensitive-data) |
| Crop | `crop` | `C` | Crops the image; also adds the Rotate 90° button |

## 📖 Usage examples

Every example assumes that the stylesheet is already imported.

### 1. Upload the annotated image

Return a promise from `onSave` and the Save button stays disabled until it finishes. If it rejects,
the editor shows an error message and calls `onError`.

```tsx
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';

export function UploadExample() {
  return (
    <ImageMarkup
      src="/screenshot.png"
      exportOptions={{ type: 'image/webp', quality: 0.9, maxWidth: 1600 }}
      onSave={async ({ blob, document }) => {
        const body = new FormData();
        body.append('image', blob, 'annotated.webp');
        body.append('markup', JSON.stringify(document));

        const response = await fetch('/api/screenshots', { method: 'POST', body });
        if (!response.ok) throw new Error('Upload failed');
      }}
      onError={(error) => console.error(error)}
    />
  );
}
```

### 2. Let people pick an image

`src` accepts a URL, a data URL, a `File` or a `Blob`.

```tsx
import { useState } from 'react';
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';

export function FilePickerExample() {
  const [file, setFile] = useState<File | null>(null);

  if (!file) {
    return (
      <input
        type="file"
        accept="image/*"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
    );
  }

  return <ImageMarkup src={file} />;
}
```

### 3. Paste a screenshot from the clipboard

```tsx
import { useEffect, useState } from 'react';
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';

export function PasteExample() {
  const [image, setImage] = useState<File | null>(null);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const file = event.clipboardData?.files[0];
      if (file?.type.startsWith('image/')) setImage(file);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  return image ? <ImageMarkup src={image} /> : <p>Press Ctrl+V to paste a screenshot</p>;
}
```

### 4. Save the annotations and edit them later

Keep the original image and the document. When you load them again, every shape is still editable.

```tsx
import { useState } from 'react';
import { ImageMarkup, type MarkupDocument } from '@fullstackcolombia/react-image-markup';

interface Props {
  src: string;
  saved: MarkupDocument;
  onAutosave: (markup: MarkupDocument) => void;
}

export function EditLaterExample({ src, saved, onAutosave }: Props) {
  const [markup, setMarkup] = useState(saved);

  return (
    <ImageMarkup
      src={src}
      value={markup}
      onChange={(next) => {
        setMarkup(next);
        onAutosave(next);
      }}
    />
  );
}
```

`onChange` fires once per finished action, not on every pointer move. If you only need a starting
point, use `defaultValue` instead of `value`.

### 5. Show only some tools

The toolbar follows the order of your list. This one is made to hide data:

```tsx
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';

export function RedactionExample() {
  return (
    <ImageMarkup
      src="/invoice.png"
      tools={['select', 'redact', 'crop']}
      defaultTool="redact"
    />
  );
}
```

### 6. Use your brand colors

```tsx
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';

export function BrandExample() {
  return (
    <ImageMarkup
      src="/mockup.png"
      colors={['#7c3aed', '#db2777', '#0891b2', '#111111']}
      theme="dark"
      style={{ height: '80vh' }}
    />
  );
}
```

![The editor with the dark theme](https://unpkg.com/@fullstackcolombia/react-image-markup@0.1.2/docs/dark.png)

### 7. Control the editor from your own buttons

```tsx
import { useRef } from 'react';
import { ImageMarkup, type ImageMarkupHandle } from '@fullstackcolombia/react-image-markup';

export function RefExample() {
  const editor = useRef<ImageMarkupHandle>(null);

  const download = async () => {
    const url = await editor.current?.toDataURL({ type: 'image/jpeg', quality: 0.9 });
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = 'annotated.jpg';
    link.click();
  };

  return (
    <>
      <ImageMarkup ref={editor} src="/photo.jpg" />
      <button onClick={() => editor.current?.undo()}>Undo</button>
      <button onClick={() => editor.current?.clear()}>Clear</button>
      <button onClick={download}>Download</button>
    </>
  );
}
```

### 8. Show annotations without editing

```tsx
import { ImageMarkup, type MarkupDocument } from '@fullstackcolombia/react-image-markup';

export function ViewerExample({ src, markup }: { src: string; markup: MarkupDocument }) {
  return <ImageMarkup src={src} value={markup} readOnly />;
}
```

### 9. Create an image without showing the editor

`renderMarkup` applies a saved document to an image. It is useful for thumbnails and downloads.

```ts
import { renderMarkup, type MarkupDocument } from '@fullstackcolombia/react-image-markup';

export function createThumbnail(src: string, markup: MarkupDocument): Promise<Blob> {
  return renderMarkup(src, markup, { type: 'image/webp', quality: 0.8, maxWidth: 320 });
}
```

It runs in the browser because it needs a canvas; it does not run in Node.js.

### 10. Add annotations from code

```tsx
import { ImageMarkup, createDocument, type MarkupDocument } from '@fullstackcolombia/react-image-markup';

const initial: MarkupDocument = {
  ...createDocument(),
  shapes: [
    {
      id: 'total',
      type: 'rect',
      x: 40,
      y: 60,
      width: 220,
      height: 80,
      fill: null,
      stroke: '#e5484d',
      strokeWidth: 4,
      opacity: 1,
    },
  ],
};

export function PrefilledExample() {
  return <ImageMarkup src="/invoice.png" defaultValue={initial} />;
}
```

## ▲ Next.js (App Router)

Import the stylesheet in the root layout:

```tsx
// app/layout.tsx
import type { ReactNode } from 'react';
import '@fullstackcolombia/react-image-markup/styles.css';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

Then use the editor from a client component, because `onSave` is a function:

```tsx
// app/editor/page.tsx
'use client';

import { ImageMarkup } from '@fullstackcolombia/react-image-markup';

export default function EditorPage() {
  return <ImageMarkup src="/screenshot.png" onSave={({ blob }) => console.log(blob.size)} />;
}
```

You do not need `dynamic(..., { ssr: false })`.

## 📋 API reference

### `<ImageMarkup>` props

| Prop | Type | Default | Description |
|---|---|---|---|
| `src` | `string \| Blob` | **Required** | URL, data URL, `File` or `Blob` |
| `value` | `MarkupDocument` | – | Controlled document. A value other than the last one emitted restarts the undo history |
| `defaultValue` | `MarkupDocument` | empty | Initial document when uncontrolled |
| `onChange` | `(doc: MarkupDocument) => void` | – | Called once per finished action |
| `onSave` | `({ blob, document }) => void \| Promise<void>` | – | Called by the Save button. Without it, the button is not shown |
| `onError` | `(error: Error) => void` | – | Called when loading, exporting or saving fails |
| `tools` | `ToolId[]` | all | Tools to show, in order |
| `defaultTool` | `ToolId` | `'arrow'` | Tool selected at start |
| `colors` | `string[]` | 8 colors | Color palette |
| `exportOptions` | `ExportOptions` | PNG, full size | Format used by the Save button |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | `auto` follows the operating system |
| `locale` | `'en' \| 'es'` | `'en'` | Interface language |
| `labels` | `Partial<Labels>` | – | Replaces any interface text |
| `readOnly` | `boolean` | `false` | View and zoom only |
| `crossOrigin` | `'anonymous' \| 'use-credentials'` | – | Needed to export images from another origin |
| `className` | `string` | – | Added to the root element |
| `style` | `CSSProperties` | – | Applied to the root element |

### Ref methods

| Method | Returns | Description |
|---|---|---|
| `toBlob(options?)` | `Promise<Blob>` | Annotated image as a file |
| `toDataURL(options?)` | `Promise<string>` | Annotated image as a data URL |
| `getDocument()` | `MarkupDocument` | Current document |
| `undo()` / `redo()` | `void` | Move through the history |
| `clear()` | `void` | Removes every shape, as one undoable step |

### `ExportOptions`

| Option | Type | Description |
|---|---|---|
| `type` | `'image/png' \| 'image/jpeg' \| 'image/webp'` | Output format |
| `quality` | `number` | From 0 to 1, for JPEG and WebP |
| `maxWidth` | `number` | Scales the result down to this width, in pixels |

The ref methods start from the `exportOptions` prop; the options you pass to them take priority.

### Functions

| Function | Description |
|---|---|
| `renderMarkup(src, document, options?)` | Returns a `Promise<Blob>` without showing the editor |
| `createDocument()` | Returns an empty document |

### Types

```ts
import type {
  ExportOptions,
  ImageMarkupHandle,
  ImageMarkupProps,
  Labels,
  MarkupDocument,
  Shape,
  ToolId,
} from '@fullstackcolombia/react-image-markup';
```

## 💾 The markup document

```ts
interface MarkupDocument {
  version: 1;
  shapes: Shape[];
  crop: { x: number; y: number; width: number; height: number } | null;
  rotation: 0 | 90 | 180 | 270;
}
```

- It is plain JSON: store it in a `jsonb` column, a file or `localStorage`.
- Coordinates are pixels of the **original image**, so the document does not depend on the screen size or zoom.
- The original image is never modified. Cropping and rotating can be undone or changed later.

## 🔒 Hiding sensitive data

Use **Redact**, not Pixelate. Short texts and numbers can sometimes be recovered from a pixelated
image.

> **Important:** redaction protects the **exported image** only. The original image and the JSON
> document do not hide anything, so do not send them to people who should not see that data.

## 🌐 Images from another origin

Browsers block exporting an image from another domain unless its server allows it:

1. The image server must send the `Access-Control-Allow-Origin` header.
2. Set `crossOrigin="anonymous"` on the editor.

Failures are reported as an `ImageMarkupError` with a `code`:

```tsx
import { ImageMarkup, ImageMarkupError } from '@fullstackcolombia/react-image-markup';

export function CrossOriginExample() {
  return (
    <ImageMarkup
      src="https://cdn.example.com/photo.jpg"
      crossOrigin="anonymous"
      onSave={({ blob }) => console.log(blob.size)}
      onError={(error) => {
        if (error instanceof ImageMarkupError && error.code === 'tainted-canvas') {
          alert('The image server does not allow exporting this image.');
        }
      }}
    />
  );
}
```

| Code | Meaning |
|---|---|
| `load-failed` | The image could not be loaded |
| `tainted-canvas` | The image server does not allow exporting |
| `export-failed` | The browser could not create the file |
| `unsupported-environment` | There is no canvas, for example in Node.js |

## 🎨 Theming

The editor is 560px tall by default. Change its size and look with `style`, `className` or CSS
variables:

```css
.my-editor {
  height: 80vh;
  --rim-accent: #7c3aed;
  --rim-radius: 0;
}
```

| Variable | Used for | Light value |
|---|---|---|
| `--rim-accent` | Active tool and main buttons | `#2563eb` |
| `--rim-accent-fg` | Text and icons over the accent | `#ffffff` |
| `--rim-bg` | Main background | `#ffffff` |
| `--rim-surface` | Toolbar | `#f6f8fa` |
| `--rim-stage` | Area around the image | `#eceef1` |
| `--rim-fg` | Text and icons | `#1f2328` |
| `--rim-muted` | Secondary text | `#59636e` |
| `--rim-border` | Borders | `#d8dee4` |
| `--rim-hover` | Buttons under the pointer | `#eaeef2` |
| `--rim-danger` | Errors and delete | `#c62a2f` |
| `--rim-radius` | Rounded corners | `10px` |

## 🌍 Languages

Use `locale="es"` for Spanish. For any other language, or to change a single text, use `labels`:

```tsx
import { ImageMarkup } from '@fullstackcolombia/react-image-markup';

export function PortugueseExample() {
  return (
    <ImageMarkup
      src="/screenshot.png"
      labels={{ arrow: 'Seta', text: 'Texto', crop: 'Cortar', save: 'Salvar' }}
    />
  );
}
```

Texts that you do not replace stay in the language set by `locale`. The `Labels` type lists them all.

## ⌨ Keyboard shortcuts

They work only while the focus is inside the editor. The key of each tool is in the [tools table](#-tools).

| Keys | Action |
|---|---|
| `Ctrl/Cmd` + `Z` | Undo |
| `Ctrl/Cmd` + `Shift` + `Z`, or `Ctrl` + `Y` | Redo |
| `J` / `K` | Select the next or previous shape |
| Arrow keys | Move the selected shape (`Shift` moves it 10px) |
| `Ctrl/Cmd` + `D` | Duplicate |
| `Delete` | Delete the selected shape |
| `Enter` | Edit the selected text, or apply the crop |
| `Ctrl/Cmd` + `Enter` | Confirm the text |
| `Shift` while drawing | Keep proportions, or 45° angles |
| `Ctrl/Cmd` + wheel | Zoom |
| `Space` + drag | Move around the image |
| `Esc` | Cancel |

## 🛠 Troubleshooting

**The editor has no styles.** Import `@fullstackcolombia/react-image-markup/styles.css` once in your app.

**Saving fails with an image from another domain.** See [Images from another origin](#-images-from-another-origin).

**There is no Save button.** It appears only when you pass `onSave`.

**Undo stops working in controlled mode.** Pass back the document exactly as `onChange` gave it to
you. If its content changes, it counts as a new document and restarts the history.

**The editor is too tall or too short.** Set a height, for example `style={{ height: '70vh' }}`.

## 🔁 Migrating from marker.js 2

| marker.js 2 | react-image-markup |
|---|---|
| `new MarkerArea(img)` and `show()` | `<ImageMarkup src={url} />` |
| `addEventListener('render', e => e.dataUrl)` | `onSave={({ blob }) => …}` or `ref.toDataURL()` |
| `e.state` | `document` in `onSave`, or `onChange` |
| `restoreState(state)` | `value` or `defaultValue` |

Saved marker.js states use a different format and are not converted automatically.

## 🤝 Contributing

Report bugs and suggest ideas in [GitHub issues](https://github.com/fullstackcolombia/react-image-markup/issues).
To work on the code:

```bash
npm install
npm test
npm run build
```

## 📄 License

MIT © [FullStack Colombia](https://fullstackcolombia.com)

---

<div align="center">
  <p>Made with ❤️ by <a href="https://fullstackcolombia.com">FullStack Colombia</a></p>
  <p>Also by us: <a href="https://www.npmjs.com/package/@fullstackcolombia/react-mentions-input">react-mentions-input</a>, @mentions and #tags in text boxes · <a href="https://www.npmjs.com/package/@fullstackcolombia/roseselect">RoseSelector</a>, an azimuth and compass selector for React</p>
</div>
