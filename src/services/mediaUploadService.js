import { useAppStore } from '@/store/useAppStore';
import { useUploadStore } from '@/store/useUploadStore';
import {
  blobToDataUrl,
  compressAndResizeImage,
  computeBlobFingerprint,
  yieldToMainThread,
} from '@/utils/imageCompression';
import { profileService } from './profileService';

const AVATAR_UPLOAD_OPTIONS = {
  maxWidth: 400,
  maxHeight: 400,
  quality: 0.82,
  maxBytes: 90 * 1024,
  backgroundColor: '#140E33',
};

const FIREBASE_IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

// Completed content-addressed uploads: key = `${userId}:${slot}:${fingerprint}`
const uploadedAssetsCache = new Map();
// Concurrent in-flight uploads: key = `${userId}:${slot}:${fingerprint}`
const inFlightUploads = new Map();
// Active abort controllers per target slot ('avatar', 'cover', etc.)
const activeSlotControllers = new Map();

let nextUploadSequence = 1;
let customFirebaseStorageAdapter = null;

function createAbortError() {
  const err = new Error('Upload superseded by a newer selection');
  err.name = 'AbortError';
  return err;
}

function getExtensionForMime(mimeType) {
  if (mimeType === 'image/webp') return 'webp';
  if (mimeType === 'image/png') return 'png';
  return 'jpg';
}

function buildStoragePath({ userId, slot, fingerprint, mimeType }) {
  const safeUser = String(userId || 'guest').replace(/[^a-zA-Z0-9_-]/g, '');
  const shortHash = String(fingerprint || Date.now().toString(16)).slice(0, 16);
  const ext = getExtensionForMime(mimeType);
  return `users/${safeUser}/${slot}/${shortHash}.${ext}`;
}

/**
 * Registers an optional Firebase Storage upload adapter so real Firebase
 * `uploadBytesResumable` can be plugged in without touching any UI component.
 *
 * Adapter signature:
 *   async ({ blob, storagePath, metadata, onProgress, signal }) => ({ downloadUrl })
 */
export function registerFirebaseStorageAdapter(adapterFn) {
  customFirebaseStorageAdapter = typeof adapterFn === 'function' ? adapterFn : null;
}

/**
 * Helper factory for Firebase Web SDK v9+ Storage (`ref`, `uploadBytesResumable`,
 * `getDownloadURL`). Not invoked unless the app is explicitly connected to Firebase.
 */
export function createFirebaseStorageAdapter({
  storage,
  ref,
  uploadBytesResumable,
  getDownloadURL,
}) {
  return ({ blob, storagePath, metadata, onProgress, signal }) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(createAbortError());
        return;
      }

      const storageRef = ref(storage, storagePath);
      const uploadTask = uploadBytesResumable(storageRef, blob, metadata);

      const handleAbort = () => {
        try {
          uploadTask.cancel();
        } catch {
          // ignore
        }
        reject(createAbortError());
      };

      if (signal) {
        signal.addEventListener('abort', handleAbort, { once: true });
      }

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          if (signal?.aborted) return;
          const total = Math.max(1, snapshot.totalBytes || blob.size || 1);
          const pct = Math.min(99, Math.round((snapshot.bytesTransferred / total) * 100));
          onProgress?.(pct);
        },
        (error) => {
          signal?.removeEventListener('abort', handleAbort);
          if (error?.code === 'storage/canceled') {
            reject(createAbortError());
          } else {
            reject(error);
          }
        },
        async () => {
          signal?.removeEventListener('abort', handleAbort);
          if (signal?.aborted) {
            reject(createAbortError());
            return;
          }
          try {
            const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
            onProgress?.(100);
            resolve({ downloadUrl });
          } catch (err) {
            reject(err);
          }
        }
      );
    });
}

/**
 * Non-blocking frontend-only background uploader that mirrors Firebase
 * `uploadBytesResumable` progress and converts the already-compressed
 * WebP/JPEG blob into a compact persistent URL with minimal latency.
 */
async function uploadBlobLocallyWithProgress({ blob, onProgress, signal }) {
  if (signal?.aborted) throw createAbortError();

  onProgress?.(55);
  const downloadUrl = await blobToDataUrl(blob);
  if (signal?.aborted) throw createAbortError();

  onProgress?.(100);
  return { downloadUrl };
}

/**
 * Uploads an already-compressed blob through either the registered Firebase
 * Storage adapter or the built-in non-blocking local upload transport, with
 * content-hash deduplication and in-flight request coalescing.
 */
async function uploadCompressedBlob({
  blob,
  mimeType,
  fingerprint,
  width,
  height,
  userId,
  slot,
  onProgress,
  signal,
}) {
  const dedupeKey = `${userId}:${slot}:${fingerprint}`;

  // 1. Reuse completed upload if exact same image content was already uploaded
  const cached = uploadedAssetsCache.get(dedupeKey);
  if (cached) {
    onProgress?.(100);
    return { ...cached, deduplicated: true };
  }

  // 2. Check persisted currentUser hash so reloads also avoid re-uploading identical avatars
  const currentUser = useAppStore.getState().currentUser;
  if (
    slot === 'avatar' &&
    currentUser?.avatarFingerprint &&
    currentUser.avatarFingerprint === fingerprint &&
    currentUser.avatarUrl
  ) {
    const existing = {
      url: currentUser.avatarUrl,
      fingerprint,
      sizeBytes: blob.size,
      mimeType,
      deduplicated: true,
    };
    uploadedAssetsCache.set(dedupeKey, existing);
    onProgress?.(100);
    return existing;
  }

  // 3. Coalesce concurrent identical uploads
  if (inFlightUploads.has(dedupeKey)) {
    const sharedResult = await inFlightUploads.get(dedupeKey);
    onProgress?.(100);
    return { ...sharedResult, deduplicated: true };
  }

  const storagePath = buildStoragePath({ userId, slot, fingerprint, mimeType });
  const metadata = {
    contentType: mimeType || 'image/webp',
    cacheControl: FIREBASE_IMMUTABLE_CACHE_CONTROL,
    customMetadata: {
      sha256: fingerprint,
      width: String(width || 0),
      height: String(height || 0),
    },
  };

  const uploadPromise = (async () => {
    const transport = customFirebaseStorageAdapter || uploadBlobLocallyWithProgress;
    const { downloadUrl } = await transport({
      blob,
      storagePath,
      metadata,
      onProgress,
      signal,
    });

    const result = {
      url: downloadUrl,
      storagePath,
      fingerprint,
      sizeBytes: blob.size,
      mimeType: metadata.contentType,
      deduplicated: false,
    };

    uploadedAssetsCache.set(dedupeKey, result);
    return result;
  })();

  inFlightUploads.set(dedupeKey, uploadPromise);
  try {
    return await uploadPromise;
  } finally {
    inFlightUploads.delete(dedupeKey);
  }
}

export const mediaUploadService = {
  /**
   * Starts an instant-preview, compressed, deduplicated background avatar/mask
   * upload. Returns immediately with `{ uploadId, previewUrl, promise }` so
   * callers can close modals and keep the UI 100% responsive while uploading.
   *
   * @param {object} params
   * @param {File|Blob|string} [params.source] - Raw image file, blob, or asset URL
   * @param {object} [params.precompressed] - Output from renderCroppedImageAsync
   * @param {string|null|undefined} [params.maskId] - Optional selected mask ID
   * @param {function} [params.onComplete] - Called when background upload commits
   * @param {function} [params.onError] - Called if upload fails (not on supersede)
   */
  uploadAvatarInBackground({ source, precompressed, maskId, onComplete, onError }) {
    const uploadStore = useUploadStore.getState();
    const { currentUser } = useAppStore.getState();
    const userId = currentUser?.id || 'usr_default';
    const slot = 'avatar';

    // Cancel any previous in-flight avatar upload to prevent races & wasted bandwidth
    const prevSlot = activeSlotControllers.get(slot);
    if (prevSlot) {
      prevSlot.controller.abort();
    }

    const controller = new AbortController();
    const uploadId = nextUploadSequence++;
    activeSlotControllers.set(slot, { uploadId, controller });

    // Create an instant local preview immediately (0ms visual feedback)
    let previewUrl = precompressed?.previewUrl || null;
    if (!previewUrl) {
      if (source instanceof Blob) {
        previewUrl = URL.createObjectURL(source);
      } else if (typeof source === 'string') {
        previewUrl = source;
      }
    }

    uploadStore.startAvatarUpload({
      uploadId,
      previewUrl,
      status: precompressed ? 'uploading' : 'optimizing',
      progress: precompressed ? 22 : 10,
    });

    const promise = (async () => {
      try {
        let compressed = precompressed;

        if (!compressed) {
          // Fast path for tiny inline SVG mascot masks: skip canvas re-encoding
          if (typeof source === 'string' && source.startsWith('data:image/svg+xml')) {
            const svgBlob = new Blob([source], { type: 'image/svg+xml' });
            const svgFingerprint = await computeBlobFingerprint(svgBlob);
            if (controller.signal.aborted) throw createAbortError();

            const dedupeKey = `${userId}:${slot}:${svgFingerprint}`;
            const alreadyApplied =
              uploadedAssetsCache.has(dedupeKey) ||
              (currentUser?.avatarFingerprint === svgFingerprint &&
                currentUser?.avatarUrl === source);

            const patch = {
              avatarUrl: source,
              avatarFingerprint: svgFingerprint,
              ...(maskId !== undefined ? { selectedMaskId: maskId } : {}),
            };
            await profileService.updateProfile(patch, { skipDelay: true });

            const fastResult = {
              url: source,
              fingerprint: svgFingerprint,
              sizeBytes: svgBlob.size,
              mimeType: 'image/svg+xml',
              deduplicated: alreadyApplied,
            };
            uploadedAssetsCache.set(dedupeKey, fastResult);
            useUploadStore.getState().finishAvatarUpload(uploadId, {
              deduplicated: alreadyApplied,
            });
            onComplete?.(fastResult);
            return fastResult;
          }

          await yieldToMainThread();
          if (controller.signal.aborted) throw createAbortError();

          compressed = await compressAndResizeImage(source, AVATAR_UPLOAD_OPTIONS);
          if (controller.signal.aborted) throw createAbortError();

          useUploadStore.getState().updateAvatarProgress(uploadId, {
            status: 'uploading',
            progress: 40,
          });
        } else if (!compressed.fingerprint) {
          compressed = {
            ...compressed,
            fingerprint: await computeBlobFingerprint(compressed.blob),
          };
        }

        const result = await uploadCompressedBlob({
          blob: compressed.blob,
          mimeType: compressed.mimeType,
          fingerprint: compressed.fingerprint,
          width: compressed.width,
          height: compressed.height,
          userId,
          slot,
          signal: controller.signal,
          onProgress: (pct) => {
            if (controller.signal.aborted) return;
            // Scale transport progress (0-100) into UI range (24-96)
            const scaled = Math.max(24, Math.min(96, Math.round(24 + pct * 0.72)));
            useUploadStore.getState().updateAvatarProgress(uploadId, {
              status: 'uploading',
              progress: scaled,
            });
          },
        });

        if (controller.signal.aborted) throw createAbortError();

        const patch = {
          avatarUrl: result.url,
          avatarFingerprint: result.fingerprint,
        };
        if (maskId !== undefined) {
          patch.selectedMaskId = maskId;
        }

        await profileService.updateProfile(patch, { skipDelay: true });

        if (controller.signal.aborted) throw createAbortError();

        useUploadStore.getState().finishAvatarUpload(uploadId, {
          deduplicated: result.deduplicated,
        });

        onComplete?.(result);
        return result;
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) {
          return { aborted: true };
        }
        useUploadStore.getState().failAvatarUpload(
          uploadId,
          err?.message || 'Could not upload avatar'
        );
        onError?.(err);
        return { error: err };
      } finally {
        if (activeSlotControllers.get(slot)?.uploadId === uploadId) {
          activeSlotControllers.delete(slot);
        }
      }
    })();

    return { uploadId, previewUrl, promise };
  },

  /**
   * Cancels any active avatar upload if needed.
   */
  cancelActiveAvatarUpload() {
    const prev = activeSlotControllers.get('avatar');
    if (prev) {
      prev.controller.abort();
      activeSlotControllers.delete('avatar');
    }
    useUploadStore.getState().resetAvatarUpload();
  },

  /**
   * Clears the in-memory upload dedupe cache (useful on logout/account switch).
   */
  clearCache() {
    uploadedAssetsCache.clear();
  },
};
