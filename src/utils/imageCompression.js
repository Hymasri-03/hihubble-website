/**
 * Client-side asynchronous image compression, resizing, and content hashing.
 * Designed to run without freezing the UI thread by yielding before canvas work
 * and using createImageBitmap / OffscreenCanvas / canvas.toBlob when available.
 */

let cachedWebpSupport = null;

/**
 * Yields back to the browser event loop so pending paints and modal animations
 * complete before image decoding/encoding runs.
 */
export function yieldToMainThread() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => setTimeout(resolve, 0));
    } else {
      setTimeout(resolve, 0);
    }
  });
}

/**
 * Detects whether the current browser supports WebP canvas encoding.
 */
export function supportsWebpEncoding() {
  if (cachedWebpSupport !== null) return cachedWebpSupport;
  if (typeof document === 'undefined') {
    cachedWebpSupport = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    cachedWebpSupport = canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    cachedWebpSupport = false;
  }
  return cachedWebpSupport;
}

/**
 * Encodes a canvas (OffscreenCanvas or HTMLCanvasElement) asynchronously into a Blob.
 */
export async function canvasToBlobAsync(canvas, mimeType, quality) {
  if (typeof OffscreenCanvas !== 'undefined' && canvas instanceof OffscreenCanvas) {
    return canvas.convertToBlob({ type: mimeType, quality });
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to encode image blob'));
        }
      },
      mimeType,
      quality
    );
  });
}

/**
 * Computes a deterministic SHA-256 hex fingerprint for a Blob/File so duplicate
 * uploads of identical image content can be detected and skipped.
 */
export async function computeBlobFingerprint(blob) {
  if (!blob) return '';
  try {
    const buffer = await blob.arrayBuffer();
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Lightweight deterministic fallback if SubtleCrypto is unavailable
    const bytes = new Uint8Array(buffer);
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b1;
    const step = Math.max(1, Math.floor(bytes.length / 2048));
    for (let i = 0; i < bytes.length; i += step) {
      h1 = Math.imul(h1 ^ bytes[i], 0x01000193);
      h2 = Math.imul(h2 ^ bytes[i], 0x85ebca6b);
    }
    return `${blob.size.toString(16)}_${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}`;
  } catch {
    return `${blob.size || 0}_${blob.type || 'img'}_${Date.now().toString(16)}`;
  }
}

/**
 * Converts a Blob into a compact base64 Data URL asynchronously.
 */
export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not convert blob to data URL'));
      }
    };
    reader.onerror = () => reject(new Error('FileReader failed'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Loads an image source (File, Blob, URL string, or HTMLImageElement) into a
 * drawable bitmap/element along with natural dimensions and an optional cleanup hook.
 */
async function loadDrawableImage(source) {
  if (typeof HTMLImageElement !== 'undefined' && source instanceof HTMLImageElement) {
    if (!source.complete) {
      await new Promise((resolve, reject) => {
        source.addEventListener('load', resolve, { once: true });
        source.addEventListener('error', reject, { once: true });
      });
    }
    return {
      drawable: source,
      width: source.naturalWidth || source.width,
      height: source.naturalHeight || source.height,
      cleanup: () => {},
    };
  }

  let blob = source instanceof Blob ? source : null;

  if (!blob && typeof source === 'string') {
    // Try fetching data:/blob:/same-origin assets as a Blob first
    try {
      const response = await fetch(source);
      if (response.ok) {
        blob = await response.blob();
      }
    } catch {
      // Fall back to HTMLImageElement below
    }
  }

  // Fast off-main-thread decode path when createImageBitmap is available
  if (blob && typeof createImageBitmap === 'function' && blob.type !== 'image/svg+xml') {
    try {
      const bitmap = await createImageBitmap(blob);
      return {
        drawable: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => {
          if (typeof bitmap.close === 'function') bitmap.close();
        },
      };
    } catch {
      // Fall through to HTMLImageElement decode
    }
  }

  const objectUrl = blob ? URL.createObjectURL(blob) : null;
  const imgSrc = objectUrl || (typeof source === 'string' ? source : '');
  if (!imgSrc) {
    throw new Error('Unsupported image source');
  }

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.decoding = 'async';

  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = imgSrc;
  });

  if (typeof img.decode === 'function') {
    try {
      await img.decode();
    } catch {
      // Already loaded
    }
  }

  return {
    drawable: img,
    width: img.naturalWidth || img.width || 400,
    height: img.naturalHeight || img.height || 400,
    cleanup: () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    },
  };
}

/**
 * Encodes a rendered canvas with adaptive quality so avatar payloads stay tiny
 * and fast to upload (typically 15KB - 75KB).
 */
export async function encodeCanvasAdaptively(
  canvas,
  {
    preferredMimeType = supportsWebpEncoding() ? 'image/webp' : 'image/jpeg',
    initialQuality = 0.82,
    minQuality = 0.58,
    maxBytes = 90 * 1024,
  } = {}
) {
  let mimeType = preferredMimeType;
  let quality = initialQuality;
  let blob = null;

  try {
    blob = await canvasToBlobAsync(canvas, mimeType, quality);
  } catch {
    mimeType = 'image/jpeg';
    blob = await canvasToBlobAsync(canvas, mimeType, quality);
  }

  // Some browsers silently fall back to PNG if WebP isn't supported in OffscreenCanvas
  if (mimeType === 'image/webp' && blob.type && blob.type !== 'image/webp') {
    mimeType = 'image/jpeg';
    blob = await canvasToBlobAsync(canvas, mimeType, quality);
  }

  while (blob.size > maxBytes && quality > minQuality) {
    quality = Math.max(minQuality, Number((quality - 0.1).toFixed(2)));
    await yieldToMainThread();
    blob = await canvasToBlobAsync(canvas, mimeType, quality);
  }

  return { blob, mimeType: blob.type || mimeType, quality };
}

/**
 * Automatically resizes and compresses an avatar/mask image asynchronously.
 *
 * @param {File|Blob|HTMLImageElement|string} source
 * @param {object} [options]
 * @param {number} [options.maxWidth=400]
 * @param {number} [options.maxHeight=400]
 * @param {number} [options.quality=0.82]
 * @param {number} [options.maxBytes=92160]
 * @param {string} [options.backgroundColor='#140E33']
 */
export async function compressAndResizeImage(
  source,
  {
    maxWidth = 400,
    maxHeight = 400,
    quality = 0.82,
    maxBytes = 90 * 1024,
    backgroundColor = '#140E33',
  } = {}
) {
  await yieldToMainThread();

  const originalSizeBytes = source instanceof Blob ? source.size : 0;
  const { drawable, width: srcW, height: srcH, cleanup } = await loadDrawableImage(source);

  try {
    const safeW = Math.max(1, srcW);
    const safeH = Math.max(1, srcH);
    const scale = Math.min(1, maxWidth / safeW, maxHeight / safeH);
    const targetW = Math.max(1, Math.round(safeW * scale));
    const targetH = Math.max(1, Math.round(safeH * scale));

    const canvas =
      typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(targetW, targetH)
        : Object.assign(document.createElement('canvas'), { width: targetW, height: targetH });

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
    }

    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(drawable, 0, 0, targetW, targetH);

    const encoded = await encodeCanvasAdaptively(canvas, {
      initialQuality: quality,
      maxBytes,
    });

    const fingerprint = await computeBlobFingerprint(encoded.blob);

    return {
      blob: encoded.blob,
      mimeType: encoded.mimeType,
      width: targetW,
      height: targetH,
      sizeBytes: encoded.blob.size,
      originalSizeBytes: originalSizeBytes || encoded.blob.size,
      fingerprint,
    };
  } finally {
    cleanup();
  }
}
