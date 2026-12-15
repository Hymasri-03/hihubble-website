import { MOCK_MOODS, MOCK_SUGGESTED_USERS, MOCK_TRENDING_VIBES } from '@/mocks';
import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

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
    return MOCK_SUGGESTED_USERS;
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
    await simulateNetworkDelay(300, 420);
    useAppStore.getState().toggleLikePost(postId);
    return Boolean(useAppStore.getState().likedPosts[postId]);
  },

  async toggleBuzz(postId) {
    await simulateNetworkDelay(300, 420);
    useAppStore.getState().toggleBuzzPost(postId);
    return Boolean(useAppStore.getState().buzzedPosts[postId]);
  },

  async toggleBookmark(postId) {
    await simulateNetworkDelay(300, 420);
    useAppStore.getState().toggleSavePost(postId);
    return Boolean(useAppStore.getState().savedPostIds[postId]);
  },

  async toggleFollow(authorName) {
    await simulateNetworkDelay(300, 420);
    useAppStore.getState().toggleFollowAuthor(authorName);
    return Boolean(useAppStore.getState().followedAuthors[authorName]);
  },

  async addComment(postId, comment) {
    await simulateNetworkDelay(320, 480);
    useAppStore.getState().addPostComment(postId, comment);
    return comment;
  },
};
