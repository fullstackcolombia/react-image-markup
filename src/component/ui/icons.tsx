/** Inline icon set drawn for this library: 24px grid, 1.8 stroke, round joins. */

const PATHS = {
  select: 'M5 3.5l14 7.2-6.2 1.8L10 18.8z',
  arrow: 'M5 19L19 5M10 5h9v9',
  line: 'M5 19L19 5',
  rect: 'M4 6h16v12H4z',
  ellipse: 'M12 5.5c4.7 0 8.5 2.9 8.5 6.5s-3.8 6.5-8.5 6.5S3.5 15.600 3.5 12 7.3 5.5 12 5.5z',
  pen: 'M4 20l1.200-4.500L16 4.700a2.300 2.300 0 013.300 3.300L8.500 18.800zM14 6.700L17.300 10',
  highlighter: 'M9 14.500L17.500 4l3 2.500L12.500 17zM9 14.500L8 18l4.500-1M3 21h10',
  fill: 'M12 3.500s6 6.600 6 10.500a6 6 0 01-12 0c0-3.900 6-10.500 6-10.500zM6.500 14h11',
  undo: 'M9 5L4 10l5 5M4 10h10a6 6 0 010 12h-2',
  redo: 'M15 5l5 5-5 5M20 10H10a6 6 0 000 12h2',
  clear: 'M9 20h11M5.500 16.500l9-12 5 4-8.500 11.500H8z M9.500 11l5 4',
  duplicate: 'M9 9h11v11H9zM5 15H4V4h11v1',
  bringToFront: 'M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5',
  text: 'M5 7V5h14v2M12 5v14M9 19h6',
  step: 'M12 3a9 9 0 100 18 9 9 0 000-18zM10 9.500l2.500-1.500v8',
  redact: 'M4 6h16v12H4zM4 12l6-6M4 18L16 6M10 18l10-10M16 18l4-4',
  pixelate: 'M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16',
  crop: 'M7 2v15h15M2 7h15v15',
  rotate: 'M20 11a8 8 0 10-2.300 5.700M20 4v7h-7',
  delete: 'M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5M14 11v5',
  zoomIn: 'M12 5v14M5 12h14',
  zoomOut: 'M5 12h14',
  zoomFit: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  save: 'M5 12.500l4.500 4.500L19 7',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="rim-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
