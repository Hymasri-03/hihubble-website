import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

export const chatService = {
  async getConversations() {
    await simulateNetworkDelay(320, 500);
    return useAppStore.getState().chats;
  },

  async sendMessage(chatId, message) {
    useAppStore.getState().sendChatMessage(chatId, message);
    return message;
  },

  async markRead(chatId) {
    useAppStore.getState().markChatRead(chatId);
  },

  async createGroup(groupChat) {
    await simulateNetworkDelay(200, 320);
    useAppStore.getState().createGroupChat(groupChat);
    return groupChat;
  },

  ensureDirectChat(person) {
    return useAppStore.getState().ensureDirectChat(person);
  },
};
