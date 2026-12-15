import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

export const hubclipService = {
  async getHubClips() {
    await simulateNetworkDelay(350, 550);
    return useAppStore.getState().hubclips;
  },
};
