import { MOCK_HUBBERS, MOCK_HUBBIES } from '@/mocks';
import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

export const profileService = {
  async getProfile() {
    await simulateNetworkDelay(300, 480);
    return useAppStore.getState().currentUser;
  },

  async updateProfile(patch) {
    await simulateNetworkDelay(350, 520);
    useAppStore.getState().updateProfile(patch);
    return useAppStore.getState().currentUser;
  },

  async getHubbers() {
    await simulateNetworkDelay(300, 480);
    return MOCK_HUBBERS;
  },

  async getHubbies() {
    await simulateNetworkDelay(300, 480);
    return MOCK_HUBBIES;
  },

  async getLiveHistory() {
    await simulateNetworkDelay(320, 500);
    return useAppStore.getState().liveHistory;
  },

  async getArchivedItems() {
    await simulateNetworkDelay(320, 500);
    return useAppStore.getState().archivedItems;
  },

  async updateSettings(patch) {
    await simulateNetworkDelay(300, 450);
    useAppStore.getState().updateSettings(patch);
    return useAppStore.getState().settings;
  },
};
