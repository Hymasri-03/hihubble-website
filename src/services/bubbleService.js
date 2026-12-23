import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

export const bubbleService = {
  async getCommunities() {
    await simulateNetworkDelay(160, 260);
    return useAppStore.getState().bubbles;
  },

  async getPosts() {
    await simulateNetworkDelay(140, 220);
    return useAppStore.getState().bubblePosts;
  },

  async toggleJoin(communityName) {
    await simulateNetworkDelay(180, 280);
    useAppStore.getState().toggleJoinBubble(communityName);
    return Boolean(useAppStore.getState().joinedBubbles[communityName]);
  },

  async createCommunity(community) {
    await simulateNetworkDelay(220, 340);
    useAppStore.getState().addBubbleCommunity(community);
    return community;
  },

  async createPost(post) {
    await simulateNetworkDelay(160, 260);
    useAppStore.getState().addBubblePost(post);
    return post;
  },

  async voteBubble(bubbleId, side) {
    useAppStore.getState().voteBubbleCommunity(bubbleId, side);
  },

  async votePost(postId, direction) {
    useAppStore.getState().voteBubblePost(postId, direction);
  },

  async voteDebate(postId, side) {
    useAppStore.getState().voteBubbleDebate(postId, side);
  },

  async addComment(postId, comment) {
    useAppStore.getState().addBubblePostComment(postId, comment);
  },

  async createGroupChat(groupChat) {
    await simulateNetworkDelay(160, 260);
    return useAppStore.getState().createBubbleGroupChat(groupChat);
  },

  async sendGroupMessage(groupId, message) {
    useAppStore.getState().sendBubbleGroupMessage(groupId, message);
  },

  async markGroupRead(groupId) {
    useAppStore.getState().markBubbleGroupRead(groupId);
  },

  async addGroupMember(groupId, member) {
    useAppStore.getState().addBubbleGroupMember(groupId, member);
  },

  async removeGroupMember(groupId, memberId) {
    useAppStore.getState().removeBubbleGroupMember(groupId, memberId);
  },
};
