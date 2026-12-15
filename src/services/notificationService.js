import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

export const notificationService = {
  async getNotifications() {
    await simulateNetworkDelay(320, 480);
    return useAppStore.getState().notifications;
  },

  async markAllRead() {
    await simulateNetworkDelay(300, 420);
    useAppStore.getState().markAllNotificationsRead();
  },

  async markRead(id) {
    await simulateNetworkDelay(300, 380);
    useAppStore.getState().markNotificationRead(id);
  },
};
