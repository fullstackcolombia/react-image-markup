/** Confirmation row of crop mode (IM-10). It sits under the stage so it never covers handles. */
import type { Crop } from '../hooks/useCrop';
import type { Labels } from '../labels';

export function CropBar({ crop, labels }: { crop: Crop; labels: Labels }) {
  return (
    <div className="rim-cropbar" role="group" aria-label={labels.crop}>
      <output className="rim-crop-size">
        {crop.frame.width} × {crop.frame.height}
      </output>
      <button type="button" className="rim-action" onClick={crop.reset}>
        {labels.reset}
      </button>
      <button type="button" className="rim-action" onClick={crop.cancel} title="Esc">
        {labels.cancel}
      </button>
      <button type="button" className="rim-action rim-primary" onClick={crop.apply} title="Enter">
        {labels.apply}
      </button>
    </div>
  );
}
