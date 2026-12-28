import { MOCK_MOODS, MOCK_SUGGESTED_USERS, MOCK_TRENDING_VIBES } from '@/mocks';
import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';
import { getDynamicHubberCount, getDynamicHubCount } from '@/utils/hubCounts';

const pendingFollowOps = new Set();

export const postService = {
  async getFeed(tab = 'for-you', moodId = 'trending') {
    await simulateNetworkDelay(320, 520);
    const { posts, followedAuthors } = useAppStore.getState();

    let filtered = [...posts];
    if (tab === 'following') {
      filtered = filtered.filter((p) => Boolean(followedAuthors[p.authorName]) || p.isUserCreated);
    } else if (tab === 'buzz') {
      filtered = filtered.filter((p) => p.isTrendingBuzz);
    }

    if (moodId && moodId !== 'trending') {
      const mood = MOCK_MOODS.find((m) => m.id === moodId);
      if (mood && mood.tags.length > 0) {
        const lowerTags = mood.tags.map((t) => t.toLowerCase());
        const byMood = filtered.filter((p) =>
          p.tags.some((tag) => lowerTags.includes(tag.toLowerCase()))
        );
        if (byMood.length > 0) {
          filtered = byMood;
        }
      }
    }

    return filtered;
  },

  async getMoods() {
    await simulateNetworkDelay(300, 400);
    return MOCK_MOODS;
  },

  async getSuggestedUsers() {
    await simulateNetworkDelay(300, 500);
    const state = useAppStore.getState();
    return MOCK_SUGGESTED_USERS.map((u) => {
      const hubbedCount = getDynamicHubberCount(u.name, state);
      const hubCount = getDynamicHubCount(u.name, state);
      return {
        ...u,
        hubCount,
        hubbedCount,
        followersText: `${hubbedCount} ${hubbedCount === 1 ? 'Hubber' : 'Hubbers'}`,
      };
    });
  },

  async getTrendingVibes() {
    await simulateNetworkDelay(300, 500);
    return MOCK_TRENDING_VIBES;
  },

  async createPost(post) {
    await simulateNetworkDelay(350, 550);
    useAppStore.getState().addPost(post);
    return post;
  },

  async toggleLike(postId) {
    useAppStore.getState().toggleLikePost(postId);
    return Boolean(useAppStore.getState().likedPosts[postId]);
  },

  async likePostOnce(postId) {
    const wasLiked = Boolean(useAppStore.getState().likedPosts[postId]);
    if (!wasLiked) {
      useAppStore.getState().likePostOnce(postId);
    }
    return !wasLiked;
  },

  async sharePost(postId, shareEventId = null) {
    useAppStore.getState().incrementSharePost(postId, shareEventId);
    const state = useAppStore.getState();
    const updated =
      (state.posts || []).find((p) => p.id === postId) ||
      (state.hubclips || []).find((c) => c.id === postId);
    return updated?.sharesCount ?? 0;
  },

  async toggleBuzz(postId) {
    useAppStore.getState().toggleBuzzPost(postId);
    return Boolean(useAppStore.getState().buzzedPosts[postId]);
  },

  async toggleBookmark(postId) {
    useAppStore.getState().toggleSavePost(postId);
    return Boolean(useAppStore.getState().savedPostIds[postId]);
  },

  async toggleFollow(authorName, userMeta = {}) {
    const cleanName = typeof authorName === 'string' ? authorName.trim() : '';
    if (!cleanName) return false;
    if (pendingFollowOps.has(cleanName)) {
      return Boolean(useAppStore.getState().followedAuthors?.[cleanName]);
    }
    pendingFollowOps.add(cleanName);
    try {
      useAppStore.getState().toggleFollowAuthor(cleanName, userMeta);
      return Boolean(useAppStore.getState().followedAuthors?.[cleanName]);
    } finally {
      pendingFollowOps.delete(cleanName);
    }
  },

  async addComment(postId, comment) {
    await simulateNetworkDelay(320, 480);
    useAppStore.getState().addPostComment(postId, comment);
    return comment;
  },
};
