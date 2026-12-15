import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

export const storyService = {
  async getStories() {
    await simulateNetworkDelay(300, 480);
    const now = Date.now();
    const groups = useAppStore.getState().storyGroups || [];
    return groups
      .map((g) => ({
        ...g,
        stories: (g?.stories || []).filter((s) => !s.expiresAt || s.expiresAt > now),
      }))
      .filter((g) => g.stories.length > 0);
  },

  async addStory(story) {
    await simulateNetworkDelay(350, 520);
    useAppStore.getState().addUserStory(story);
    return story;
  },

  async markViewed(storyId) {
    await simulateNetworkDelay(300, 380);
    useAppStore.getState().markStoryViewed(storyId);
  },
};
