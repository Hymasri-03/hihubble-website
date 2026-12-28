import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

export const hubclipService = {
  async getHubClips() {
    await simulateNetworkDelay(200, 320);
    return useAppStore.getState().hubclips;
  },

  async toggleLike(clipId) {
    useAppStore.getState().toggleLikeClip(clipId);
    return Boolean(useAppStore.getState().likedClips?.[clipId]);
  },

  async likeOnce(clipId) {
    const wasLiked = Boolean(useAppStore.getState().likedClips?.[clipId]);
    if (!wasLiked) {
      useAppStore.getState().likeClipOnce(clipId);
    }
    return !wasLiked;
  },

  async toggleSave(clipId) {
    useAppStore.getState().toggleSaveClip(clipId);
    return Boolean(useAppStore.getState().savedClipIds?.[clipId]);
  },

  async addComment(clipId, comment) {
    useAppStore.getState().addClipComment(clipId, comment);
    return comment;
  },

  async deleteComment(clipId, commentId) {
    useAppStore.getState().deleteClipComment(clipId, commentId);
    return true;
  },

  async shareClip(clipId, shareEventId = null) {
    useAppStore.getState().incrementClipShare(clipId, shareEventId);
    const updated = (useAppStore.getState().hubclips || []).find((c) => c.id === clipId);
    return updated?.sharesCount ?? 0;
  },
};
