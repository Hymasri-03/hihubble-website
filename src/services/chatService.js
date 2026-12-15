import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

export const chatService = {
  async getConversations() {
    await simulateNetworkDelay(320, 500);
    return useAppStore.getState().chats;
  },

  async sendMessage(chatId, message) {
    await simulateNetworkDelay(300, 450);
    useAppStore.getState().sendChatMessage(chatId, message);
    return message;
  },

  async markRead(chatId) {
    await simulateNetworkDelay(300, 380);
    useAppStore.getState().markChatRead(chatId);
  },
};
