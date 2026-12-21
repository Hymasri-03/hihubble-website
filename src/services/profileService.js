import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

function resolveUserRecord(name, userDirectory, followedAuthors) {
  const existing = userDirectory?.[name];
  if (existing) {
    return {
      ...existing,
      isFollowing: Boolean(followedAuthors?.[name]),
    };
  }
  return {
    id: `usr_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    name,
    handle: `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
    avatar: '',
    isVerified: false,
    roleBadge: 'Hubber on Hi-Hubble',
    joinedDate: 'Joined Sep 2026',
    hubbedCount: 0,
    hubCount: 0,
    isFollowing: Boolean(followedAuthors?.[name]),
  };
}

export const profileService = {
  async getProfile() {
    await simulateNetworkDelay(300, 480);
    return useAppStore.getState().currentUser;
  },

  async updateProfile(patch, options = {}) {
    if (!options?.skipDelay) {
      await simulateNetworkDelay(350, 520);
    }
    useAppStore.getState().updateProfile(patch);
    return useAppStore.getState().currentUser;
  },

  async getHubbers() {
    const { hubbedByUsers = [], userDirectory = {}, followedAuthors = {} } = useAppStore.getState();
    return Array.from(new Set(hubbedByUsers)).map((name) =>
      resolveUserRecord(name, userDirectory, followedAuthors)
    );
  },

  async getHubbies() {
    const { followedAuthors = {}, userDirectory = {} } = useAppStore.getState();
    return Object.keys(followedAuthors)
      .filter((name) => Boolean(followedAuthors[name]))
      .map((name) => resolveUserRecord(name, userDirectory, followedAuthors));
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
