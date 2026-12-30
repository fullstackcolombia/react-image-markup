/** Repaints the canvas on the next animation frame whenever its inputs change (IM-05). */
import { type RefObject, useEffect } from 'react';
import { createCanvas } from '../../core/canvas';
import { drawDocument } from '../../core/render/draw-document';
import type { MarkupDocument, Size } from '../../core/types';
import type { ViewTransform } from '../../core/view';
import type { Placement } from '../interaction/zoom';

interface Scene {
  image: HTMLImageElement | null;
  doc: MarkupDocument;
  stage: Size;
  transform: ViewTransform;
  placement: Placement;
  ratio: number;
}

export function usePaint(canvasRef: RefObject<HTMLCanvasElement | null>, scene: Scene) {
  const { image, doc, stage, transform, ratio } = scene;
  const { x, y, zoom } = scene.placement;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;
      const width = Math.round(stage.width * ratio);
      const height = Math.round(stage.height * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (!image) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(
        x * ratio,
        y * ratio,
        transform.width * zoom * ratio,
        transform.height * zoom * ratio,
      );
      ctx.clip();
      const env = {
        image,
        width: image.naturalWidth,
        height: image.naturalHeight,
        createCanvas,
      };
      drawDocument(ctx, doc, env, zoom * ratio, { x: x * ratio, y: y * ratio });
      ctx.restore();
    });
    return () => cancelAnimationFrame(frame);
  }, [canvasRef, image, doc, stage, transform, ratio, x, y, zoom]);
}
