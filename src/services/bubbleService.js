import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

export const bubbleService = {
  async getCommunities() {
    await simulateNetworkDelay(320, 500);
    return useAppStore.getState().bubbles;
  },

  async toggleJoin(communityName) {
    await simulateNetworkDelay(300, 450);
    useAppStore.getState().toggleJoinBubble(communityName);
    return Boolean(useAppStore.getState().joinedBubbles[communityName]);
  },

  async createCommunity(community) {
    await simulateNetworkDelay(350, 550);
    useAppStore.getState().addBubbleCommunity(community);
    return community;
  },
};
