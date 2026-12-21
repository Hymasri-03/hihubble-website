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
    useAppStore.getState().likeClipOnce(clipId);
    return true;
  },

  async toggleSave(clipId) {
    useAppStore.getState().toggleSaveClip(clipId);
    return Boolean(useAppStore.getState().savedClipIds?.[clipId]);
  },

  async addComment(clipId, comment) {
    useAppStore.getState().addClipComment(clipId, comment);
    return comment;
  },

  async shareClip(clipId) {
    useAppStore.getState().incrementClipShare(clipId);
  },
};
