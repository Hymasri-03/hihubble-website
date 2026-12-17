/**
 * Renders an image with exact zoom, pan offset, rotation, and fit mode
 * onto an offscreen canvas and returns a persistent JPEG data URL.
 *
 * Coordinate system matches a centered <img> inside a preview container of
 * size (previewWidth x previewHeight) with:
 *   object-fit: cover (fill) | contain (fit)
 *   transform: translate(offset.x, offset.y) scale(zoom / 100) rotate(rotation deg)
 */
export function renderCroppedImageToDataUrl({
  imageElement,
  previewWidth,
  previewHeight,
  outputWidth,
  outputHeight,
  fitMode = 'fill',
  zoom = 100,
  rotation = 0,
  offset = { x: 0, y: 0 },
  backgroundColor = '#140E33',
  quality = 0.9,
}) {
  const natW = imageElement?.naturalWidth || imageElement?.width || 0;
  const natH = imageElement?.naturalHeight || imageElement?.height || 0;
  if (!natW || !natH) {
    return null;
  }

  const pW = Math.max(1, previewWidth || outputWidth);
  const pH = Math.max(1, previewHeight || outputHeight);
  const ratioX = outputWidth / pW;
  const ratioY = outputHeight / pH;

  // Compute exact displayed dimensions inside preview box before CSS transform
  const previewBaseScale =
    fitMode === 'fill'
      ? Math.max(pW / natW, pH / natH)
      : Math.min(pW / natW, pH / natH);

  const drawW = natW * previewBaseScale * ratioX;
  const drawH = natH * previewBaseScale * ratioY;

  const canvas = document.createElement('canvas');
  canvas.width = outputWidth;
  canvas.height = outputHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, outputWidth, outputHeight);

  ctx.save();
  ctx.translate(outputWidth / 2 + offset.x * ratioX, outputHeight / 2 + offset.y * ratioY);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(zoom / 100, zoom / 100);
  ctx.drawImage(imageElement, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', quality);
}
