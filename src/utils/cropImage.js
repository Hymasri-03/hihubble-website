import {
  computeBlobFingerprint,
  encodeCanvasAdaptively,
  yieldToMainThread,
} from './imageCompression';

/**
 * Draws a cropped image with exact zoom, pan offset, rotation, and fit mode
 * onto a canvas context.
 */
function drawCroppedToCanvas({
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
  useOffscreen = false,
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

  const canvas =
    useOffscreen && typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(outputWidth, outputHeight)
      : Object.assign(document.createElement('canvas'), {
          width: outputWidth,
          height: outputHeight,
        });

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, outputWidth, outputHeight);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(outputWidth / 2 + offset.x * ratioX, outputHeight / 2 + offset.y * ratioY);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(zoom / 100, zoom / 100);
  ctx.drawImage(imageElement, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  return canvas;
}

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
  quality = 0.85,
}) {
  const canvas = drawCroppedToCanvas({
    imageElement,
    previewWidth,
    previewHeight,
    outputWidth,
    outputHeight,
    fitMode,
    zoom,
    rotation,
    offset,
    backgroundColor,
    useOffscreen: false,
  });
  if (!canvas) return null;
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Non-blocking cropped render that outputs a compact WebP/JPEG Blob, instant
 * object URL preview, and SHA-256 fingerprint for deduplicated background uploads.
 */
export async function renderCroppedImageAsync({
  imageElement,
  previewWidth,
  previewHeight,
  outputWidth = 400,
  outputHeight = 400,
  fitMode = 'fill',
  zoom = 100,
  rotation = 0,
  offset = { x: 0, y: 0 },
  backgroundColor = '#140E33',
  quality = 0.82,
  maxBytes = 90 * 1024,
}) {
  await yieldToMainThread();

  const canvas = drawCroppedToCanvas({
    imageElement,
    previewWidth,
    previewHeight,
    outputWidth,
    outputHeight,
    fitMode,
    zoom,
    rotation,
    offset,
    backgroundColor,
    useOffscreen: true,
  });
  if (!canvas) return null;

  const { blob, mimeType } = await encodeCanvasAdaptively(canvas, {
    initialQuality: quality,
    maxBytes,
  });
  const fingerprint = await computeBlobFingerprint(blob);
  const previewUrl = URL.createObjectURL(blob);

  return {
    blob,
    mimeType,
    previewUrl,
    fingerprint,
    width: outputWidth,
    height: outputHeight,
    sizeBytes: blob.size,
  };
}
