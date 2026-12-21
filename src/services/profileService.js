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

  async getProfileById(userId) {
    await simulateNetworkDelay(160, 260);
    const decoded = decodeURIComponent(String(userId || '')).trim();
    if (!decoded) return null;

    const state = useAppStore.getState();
    const {
      currentUser,
      userDirectory = {},
      posts = [],
      followedAuthors = {},
      hubbedByUsers = [],
    } = state;

    const lower = decoded.toLowerCase();
    const cleanLower = lower.replace(/^@/, '');

    let matched = null;
    let isCurrentUser = false;

    if (
      currentUser &&
      ((currentUser.id || '').toLowerCase() === lower ||
        (currentUser.handle || '').replace(/^@/, '').toLowerCase() === cleanLower)
    ) {
      isCurrentUser = true;
      matched = {
        id: currentUser.id,
        name: currentUser.name,
        handle: currentUser.handle,
        avatar: currentUser.avatarUrl,
        coverUrl: currentUser.coverUrl,
        bio: currentUser.bio,
        isVerified: Boolean(currentUser.isVerified),
        roleBadge: currentUser.roleBadge,
        joinedDate: currentUser.joinedDate,
        hubCount: Object.values(followedAuthors).filter(Boolean).length,
        hubbedCount: Array.from(new Set(hubbedByUsers)).length,
      };
    } else {
      const directoryList = Object.values(userDirectory);
      matched =
        directoryList.find((u) => (u?.id || '').toLowerCase() === lower) ||
        directoryList.find(
          (u) => (u?.handle || '').replace(/^@/, '').toLowerCase() === cleanLower
        ) ||
        directoryList.find((u) => (u?.name || '').toLowerCase() === lower) ||
        null;
    }

    if (!matched) return null;

    const nameLower = (matched.name || '').toLowerCase();
    const handleClean = (matched.handle || '').replace(/^@/, '').toLowerCase();

    const userPosts = posts.filter((p) => {
      if (isCurrentUser) {
        return (
          Boolean(p.isUserCreated) ||
          (p.authorName || '').toLowerCase() === nameLower ||
          (p.handle || '').replace(/^@/, '').toLowerCase() === handleClean
        );
      }
      return (
        (p.authorName || '').toLowerCase() === nameLower ||
        (p.handle || '').replace(/^@/, '').toLowerCase() === handleClean
      );
    });

    const buzzPosts = userPosts.filter((p) => Boolean(p.isTrendingBuzz));

    // Build deterministic Hubbing & Hubbed user lists from existing userDirectory records
    const allOtherUsers = Object.values(userDirectory).filter(
      (u) => u?.id && u.id !== matched.id && u.name !== matched.name
    );

    const hubbingUsers = isCurrentUser
      ? Object.keys(followedAuthors)
          .filter((name) => Boolean(followedAuthors[name]))
          .map((name) => resolveUserRecord(name, userDirectory, followedAuthors))
      : allOtherUsers.slice(0, Math.min(allOtherUsers.length, 4)).map((u) => ({
          ...u,
          isFollowing: Boolean(followedAuthors[u.name]),
        }));

    const hubbedUsers = isCurrentUser
      ? Array.from(new Set(hubbedByUsers)).map((name) =>
          resolveUserRecord(name, userDirectory, followedAuthors)
        )
      : allOtherUsers.slice(0, Math.min(allOtherUsers.length, 6)).map((u) => ({
          ...u,
          isFollowing: Boolean(followedAuthors[u.name]),
        }));

    return {
      profile: {
        ...matched,
        isCurrentUser,
        isFollowing: Boolean(followedAuthors[matched.name]),
      },
      posts: userPosts,
      buzzPosts,
      hubbingUsers,
      hubbedUsers,
    };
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
