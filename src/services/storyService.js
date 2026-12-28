import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';
import { filterStoryViewers } from '@/utils/storyViewers';

export const storyService = {
  async getStories() {
    await simulateNetworkDelay(300, 480);
    const now = Date.now();
    const { storyGroups = [], currentUser } = useAppStore.getState();
    return storyGroups
      .map((g) => ({
        ...g,
        stories: (g?.stories || [])
          .filter((s) => !s.expiresAt || s.expiresAt > now)
          .map((s) => ({
            ...s,
            viewers: filterStoryViewers(s.viewers, currentUser, Boolean(g?.isCurrentUser)),
          })),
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

  getStoryViewers(storyId) {
    const { storyGroups = [], currentUser } = useAppStore.getState();
    for (const group of storyGroups) {
      const story = (group?.stories || []).find((s) => s.id === storyId);
      if (story) {
        return filterStoryViewers(story.viewers, currentUser, Boolean(group?.isCurrentUser));
      }
    }
    return [];
  },
};
