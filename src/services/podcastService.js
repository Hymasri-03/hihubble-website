import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';
import { PODCAST_CATEGORIES, PODCAST_COVER_PRESETS } from '@/mocks/podcasts';
import { chatService } from './chatService';

export const podcastService = {
  async getPodcasts(filters = {}) {
    await simulateNetworkDelay(280, 420);
    const { podcasts = [] } = useAppStore.getState();
    const { query = '', category = 'All' } = filters;
    const normalized = query.trim().toLowerCase();

    return podcasts.filter((pod) => {
      if (category !== 'All' && pod.category !== category) return false;
      if (!normalized) return true;
      return (
        pod.title.toLowerCase().includes(normalized) ||
        pod.host.toLowerCase().includes(normalized) ||
        pod.category.toLowerCase().includes(normalized) ||
        (pod.description || '').toLowerCase().includes(normalized)
      );
    });
  },

  async getCategories() {
    return {
      categories: PODCAST_CATEGORIES,
      coverPresets: PODCAST_COVER_PRESETS,
    };
  },

  async createPodcast({ title, category, description, coverUrl, audioUrl, duration, durationSec }) {
    await simulateNetworkDelay(320, 460);
    const state = useAppStore.getState();
    const currentUser = state.currentUser;

    const cleanTitle = title?.trim();
    if (!cleanTitle) {
      throw new Error('Podcast title is required.');
    }

    const newPodcast = {
      id: `pod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      host: currentUser?.name || 'Hubber Creator',
      hostHandle: currentUser?.handle || '@hubber',
      hostAvatar: currentUser?.avatarUrl || '',
      category: category || 'Creator Talks',
      coverUrl: coverUrl || PODCAST_COVER_PRESETS[0],
      audioUrl:
        audioUrl ||
        'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/98/f0/d6/98f0d67e-f8bf-762d-cac7-1c6b3b6b35dd/mzaf_4543283896248560946.plus.aac.p.m4a',
      duration: duration || '12:00',
      durationSec: durationSec || 720,
      publishedAt: 'Just now',
      description: description?.trim() || 'Fresh podcast episode uploaded on HiHubble Jam.',
      likesCount: 0,
      sharesCount: 0,
      playsCount: 1,
      isUserCreated: true,
    };

    state.addPodcast(newPodcast);
    return newPodcast;
  },

  async toggleLikePodcast(podcastId) {
    await simulateNetworkDelay(160, 260);
    return useAppStore.getState().toggleLikePodcast(podcastId);
  },

  async toggleSavePodcast(podcastId) {
    await simulateNetworkDelay(160, 260);
    return useAppStore.getState().toggleSavePodcast(podcastId);
  },

  async sharePodcastWithHubber({ podcast, recipientName, chatId }) {
    const state = useAppStore.getState();
    const currentUser = state.currentUser;
    const shareText = `🎙️ Listen to "${podcast.title}" by ${podcast.host} (${podcast.category} · ${podcast.duration}) on HiHubble Jam Podcasts!`;

    if (chatId) {
      await chatService.sendMessage(chatId, {
        id: `msg_pod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sender: 'user',
        senderName: currentUser?.name || 'You',
        text: shareText,
        mediaUri: podcast.coverUrl,
        isVideo: false,
        time: new Date()
          .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
          .toLowerCase(),
        read: true,
      });
    } else {
      await simulateNetworkDelay(240, 360);
    }

    state.incrementPodcastShare(podcast.id);
    return { sharedWith: recipientName, shareText };
  },
};
