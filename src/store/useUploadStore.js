import { create } from 'zustand';

const INITIAL_UPLOAD_STATE = {
  status: 'idle', // 'idle' | 'optimizing' | 'uploading' | 'done' | 'error'
  progress: 0,
  previewUrl: null,
  error: null,
  deduplicated: false,
  uploadId: 0,
};

/**
 * Lightweight, non-persisted store for background media upload state & progress.
 * Keeping progress out of the persisted Zustand store avoids localStorage
 * serialization overhead on every progress tick.
 */
export const useUploadStore = create((set, get) => ({
  avatarUpload: { ...INITIAL_UPLOAD_STATE },

  startAvatarUpload: ({ uploadId, previewUrl, status = 'optimizing', progress = 8 }) => {
    const prevPreview = get().avatarUpload.previewUrl;
    if (prevPreview && prevPreview !== previewUrl && prevPreview.startsWith('blob:')) {
      URL.revokeObjectURL(prevPreview);
    }
    set({
      avatarUpload: {
        status,
        progress,
        previewUrl: previewUrl || null,
        error: null,
        deduplicated: false,
        uploadId,
      },
    });
  },

  updateAvatarProgress: (uploadId, { status, progress }) =>
    set((state) => {
      if (state.avatarUpload.uploadId !== uploadId) return state;
      return {
        avatarUpload: {
          ...state.avatarUpload,
          ...(status ? { status } : {}),
          ...(typeof progress === 'number'
            ? { progress: Math.max(0, Math.min(100, Math.round(progress))) }
            : {}),
        },
      };
    }),

  finishAvatarUpload: (uploadId, { deduplicated = false } = {}) => {
    const current = get().avatarUpload;
    if (current.uploadId !== uploadId) return;
    const oldPreview = current.previewUrl;

    set({
      avatarUpload: {
        ...current,
        status: 'done',
        progress: 100,
        previewUrl: null,
        error: null,
        deduplicated,
      },
    });

    // Revoke temporary blob preview after the committed avatar URL paints
    if (oldPreview && oldPreview.startsWith('blob:')) {
      setTimeout(() => {
        try {
          URL.revokeObjectURL(oldPreview);
        } catch {
          // ignore
        }
      }, 1500);
    }

    // Clear the completed badge cleanly after a short moment
    setTimeout(() => {
      if (get().avatarUpload.uploadId === uploadId && get().avatarUpload.status === 'done') {
        set({ avatarUpload: { ...INITIAL_UPLOAD_STATE, uploadId } });
      }
    }, 1100);
  },

  failAvatarUpload: (uploadId, message) => {
    const current = get().avatarUpload;
    if (current.uploadId !== uploadId) return;
    if (current.previewUrl && current.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(current.previewUrl);
    }
    set({
      avatarUpload: {
        ...INITIAL_UPLOAD_STATE,
        status: 'error',
        error: message || 'Upload failed',
        uploadId,
      },
    });
  },

  resetAvatarUpload: () => {
    const current = get().avatarUpload;
    if (current.previewUrl && current.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(current.previewUrl);
    }
    set({ avatarUpload: { ...INITIAL_UPLOAD_STATE } });
  },
}));
