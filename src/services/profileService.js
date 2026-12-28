import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';
import { getUserHubbedByNames, getUserHubbingNames } from '@/utils/hubCounts';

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
      notifications = [],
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
        hubCount: getUserHubbingNames(currentUser.name, state).length,
        hubbedCount: getUserHubbedByNames(currentUser.name, state).length,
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

      if (!matched && Array.isArray(notifications) && notifications.length > 0) {
        const notifSender = notifications.find(
          (n) =>
            (n?.senderId || '').toLowerCase() === lower ||
            (n?.userId || '').toLowerCase() === lower ||
            (n?.username || '').replace(/^@/, '').toLowerCase() === cleanLower ||
            (n?.displayName || '').toLowerCase() === lower
        );
        if (notifSender) {
          const senderName =
            notifSender.displayName || (notifSender.username || '').replace(/^@/, '') || decoded;
          matched = {
            id:
              notifSender.senderId ||
              notifSender.userId ||
              `usr_${senderName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
            name: senderName,
            handle:
              notifSender.username || `@${senderName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
            avatar: notifSender.avatar || '',
            isVerified: false,
            roleBadge: 'Hubber on Hi-Hubble',
            joinedDate: 'Joined Sep 2026',
          };
        }
      }
    }

    if (!matched) return null;

    const nameLower = (matched.name || '').toLowerCase();
    const handleClean = (matched.handle || '').replace(/^@/, '').toLowerCase();

    const matchedIdLower = (matched.id || '').toLowerCase();
    const userPosts = posts.filter((p) => {
      if (matchedIdLower && (p.authorId || '').toLowerCase() === matchedIdLower) {
        return true;
      }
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

    // Derive actual Hubbing & Hubbed user lists dynamically from relationship records
    const hubbingNames = getUserHubbingNames(matched.name, state);
    const hubbedNames = getUserHubbedByNames(matched.name, state);

    const resolveMember = (memberName) => {
      if (
        currentUser &&
        currentUser.name &&
        currentUser.name.toLowerCase() === memberName.toLowerCase()
      ) {
        return {
          id: currentUser.id,
          name: currentUser.name,
          handle: currentUser.handle,
          avatar: currentUser.avatarUrl,
          isVerified: Boolean(currentUser.isVerified),
          roleBadge: currentUser.roleBadge,
          joinedDate: currentUser.joinedDate,
          isCurrentUser: true,
          isFollowing: false,
        };
      }
      return resolveUserRecord(memberName, userDirectory, followedAuthors);
    };

    const hubbingUsers = hubbingNames.map(resolveMember);
    const hubbedUsers = hubbedNames.map(resolveMember);

    return {
      profile: {
        ...matched,
        hubCount: hubbingUsers.length,
        hubbedCount: hubbedUsers.length,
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
