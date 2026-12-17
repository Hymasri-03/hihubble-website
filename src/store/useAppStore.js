import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_USER_PROFILE,
  MOCK_ACTIVITY_HISTORY,
  MOCK_ARCHIVED_ITEMS,
  MOCK_BUBBLES,
  MOCK_BUBBLE_POSTS,
  MOCK_CHATS,
  MOCK_HUBBERS,
  MOCK_HUBBIES,
  MOCK_HUBCLIPS,
  MOCK_LIVE_HISTORY,
  MOCK_NOTIFICATIONS,
  MOCK_POSTS,
  MOCK_SONGS,
  MOCK_STORY_GROUPS,
  MOCK_SUGGESTED_USERS,
  createDefaultScreenTimeData,
} from '@/mocks';

const DEFAULT_TAGGED_PEOPLE = [
  {
    id: 'tag_1',
    name: 'Alex Rivers',
    handle: '@alexrivers',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop',
    taggedInTitle: 'Stargazing into the cosmos',
    taggedDate: '2 days ago',
  },
  {
    id: 'tag_2',
    name: 'Jamie Sun',
    handle: '@jamiesun',
    avatar:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop',
    taggedInTitle: 'Pastel nebula skies',
    taggedDate: '4 days ago',
  },
  {
    id: 'tag_3',
    name: 'Sarah Chen',
    handle: '@sarahchen',
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
    taggedInTitle: 'Cosmic dusk portraits',
    taggedDate: '1 week ago',
  },
];

const DEFAULT_BLOCKED_USERS = ['@spambot_galaxy', '@troll_orbit'];
const DEFAULT_RESTRICTED_USERS = ['@shadow_watcher'];

const initialJoinedBubbles = {};
MOCK_BUBBLES.forEach((b) => {
  initialJoinedBubbles[b.name] = b.joinedByDefault;
});

function parseCompactFollowersText(text, fallback = 120) {
  if (typeof text === 'number' && Number.isFinite(text)) return Math.max(0, Math.floor(text));
  if (typeof text !== 'string') return fallback;
  const match = text.match(/([\d.]+)\s*([KkMm])?/);
  if (!match) return fallback;
  const num = parseFloat(match[1]);
  if (!Number.isFinite(num)) return fallback;
  const suffix = (match[2] || '').toUpperCase();
  if (suffix === 'M') return Math.round(num * 1_000_000);
  if (suffix === 'K') return Math.round(num * 1_000);
  return Math.round(num);
}

function buildDefaultUserDirectory() {
  const dir = {};

  const upsert = (entry) => {
    if (!entry?.name) return;
    const key = entry.name.trim();
    if (!key) return;
    const prev = dir[key] || {};
    dir[key] = {
      id: prev.id || entry.id || `usr_${key.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      name: key,
      handle: prev.handle || entry.handle || `@${key.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
      avatar: prev.avatar || entry.avatar || entry.authorAvatar || '',
      isVerified: Boolean(prev.isVerified || entry.isVerified),
      roleBadge: prev.roleBadge || entry.roleBadge || 'Hubber on Hi-Hubble',
      joinedDate: prev.joinedDate || entry.joinedDate || 'Joined Sep 2026',
      hubbedCount:
        typeof prev.hubbedCount === 'number'
          ? prev.hubbedCount
          : typeof entry.hubbedCount === 'number'
            ? entry.hubbedCount
            : parseCompactFollowersText(entry.followersText, 240),
      hubCount: typeof prev.hubCount === 'number' ? prev.hubCount : entry.hubCount ?? 42,
    };
  };

  MOCK_SUGGESTED_USERS.forEach((u) => upsert(u));
  MOCK_HUBBERS.forEach((u, idx) => upsert({ ...u, hubbedCount: 420 + idx * 85 }));
  MOCK_HUBBIES.forEach((u, idx) => upsert({ ...u, hubbedCount: 380 + idx * 60 }));
  MOCK_POSTS.forEach((p) =>
    upsert({
      id: `post_author_${p.authorName}`,
      name: p.authorName,
      handle: p.handle,
      avatar: p.authorAvatar,
    })
  );
  MOCK_HUBCLIPS.forEach((c) =>
    upsert({
      id: `clip_author_${c.author}`,
      name: c.author,
      handle: c.handle,
      avatar: c.avatar,
      isVerified: c.isVerified,
    })
  );

  return dir;
}

const DEFAULT_USER_DIRECTORY = buildDefaultUserDirectory();
const DEFAULT_HUBBED_BY_USERS = Array.from(
  new Set(MOCK_HUBBERS.map((u) => u.name).filter(Boolean))
);

function normalizeFollowedMap(raw) {
  const clean = {};
  if (!raw || typeof raw !== 'object') return clean;
  Object.entries(raw).forEach(([name, value]) => {
    if (Boolean(value) && typeof name === 'string' && name.trim()) {
      clean[name.trim()] = true;
    }
  });
  return clean;
}

function mergeUserDirectory(persistedDir) {
  const merged = { ...DEFAULT_USER_DIRECTORY };
  if (persistedDir && typeof persistedDir === 'object') {
    Object.entries(persistedDir).forEach(([name, record]) => {
      if (!name || !record || typeof record !== 'object') return;
      merged[name] = {
        ...(merged[name] || {}),
        ...record,
        name,
        hubbedCount: Math.max(
          0,
          Number.isFinite(record.hubbedCount)
            ? record.hubbedCount
            : merged[name]?.hubbedCount ?? 0
        ),
        hubCount: Math.max(
          0,
          Number.isFinite(record.hubCount) ? record.hubCount : merged[name]?.hubCount ?? 0
        ),
      };
    });
  }
  return merged;
}

function mergePersistedState(persistedState, currentState) {
  if (!persistedState || typeof persistedState !== 'object') {
    return currentState;
  }

  return {
    ...currentState,
    ...persistedState,
    themeMode: persistedState.themeMode === 'dark' ? 'dark' : 'light',
    currentUser: {
      ...DEFAULT_USER_PROFILE,
      ...(persistedState.currentUser && typeof persistedState.currentUser === 'object'
        ? persistedState.currentUser
        : {}),
    },
    settings: {
      ...DEFAULT_APP_SETTINGS,
      ...(persistedState.settings && typeof persistedState.settings === 'object'
        ? persistedState.settings
        : {}),
    },
    posts:
      Array.isArray(persistedState.posts) && persistedState.posts.length > 0
        ? persistedState.posts
        : currentState.posts,
    storyGroups:
      Array.isArray(persistedState.storyGroups) && persistedState.storyGroups.length > 0
        ? persistedState.storyGroups
        : currentState.storyGroups,
    chats: Array.isArray(persistedState.chats) ? persistedState.chats : currentState.chats,
    bubbles:
      Array.isArray(persistedState.bubbles) && persistedState.bubbles.length > 0
        ? persistedState.bubbles
        : currentState.bubbles,
    bubblePosts:
      Array.isArray(persistedState.bubblePosts) && persistedState.bubblePosts.length > 0
        ? persistedState.bubblePosts
        : currentState.bubblePosts,
    bubblePostVotes:
      persistedState.bubblePostVotes && typeof persistedState.bubblePostVotes === 'object'
        ? persistedState.bubblePostVotes
        : currentState.bubblePostVotes,
    bubbleDebateVotes:
      persistedState.bubbleDebateVotes && typeof persistedState.bubbleDebateVotes === 'object'
        ? persistedState.bubbleDebateVotes
        : currentState.bubbleDebateVotes,
    notifications: Array.isArray(persistedState.notifications)
      ? persistedState.notifications
      : currentState.notifications,
    taggedPeople: Array.isArray(persistedState.taggedPeople)
      ? persistedState.taggedPeople
      : DEFAULT_TAGGED_PEOPLE,
    archivedItems: Array.isArray(persistedState.archivedItems)
      ? persistedState.archivedItems
      : currentState.archivedItems,
    activityHistory: Array.isArray(persistedState.activityHistory)
      ? persistedState.activityHistory
      : currentState.activityHistory,
    screenTime:
      persistedState.screenTime && typeof persistedState.screenTime === 'object'
        ? persistedState.screenTime
        : currentState.screenTime,
    songs: currentState.songs,
    hubclips: currentState.hubclips,
    liveHistory: Array.isArray(persistedState.liveHistory)
      ? persistedState.liveHistory
      : currentState.liveHistory,
    viewedStoryIds:
      persistedState.viewedStoryIds && typeof persistedState.viewedStoryIds === 'object'
        ? persistedState.viewedStoryIds
        : {},
    likedPosts:
      persistedState.likedPosts && typeof persistedState.likedPosts === 'object'
        ? persistedState.likedPosts
        : {},
    buzzedPosts:
      persistedState.buzzedPosts && typeof persistedState.buzzedPosts === 'object'
        ? persistedState.buzzedPosts
        : {},
    savedPostIds:
      persistedState.savedPostIds && typeof persistedState.savedPostIds === 'object'
        ? persistedState.savedPostIds
        : currentState.savedPostIds,
    followedAuthors:
      persistedState.followedAuthors && typeof persistedState.followedAuthors === 'object'
        ? normalizeFollowedMap(persistedState.followedAuthors)
        : currentState.followedAuthors,
    userDirectory: mergeUserDirectory(persistedState.userDirectory),
    hubbedByUsers: Array.isArray(persistedState.hubbedByUsers)
      ? Array.from(new Set(persistedState.hubbedByUsers.filter(Boolean)))
      : currentState.hubbedByUsers,
    joinedBubbles:
      persistedState.joinedBubbles && typeof persistedState.joinedBubbles === 'object'
        ? persistedState.joinedBubbles
        : currentState.joinedBubbles,
    blockedUsers: Array.isArray(persistedState.blockedUsers)
      ? persistedState.blockedUsers
      : DEFAULT_BLOCKED_USERS,
    restrictedUsers: Array.isArray(persistedState.restrictedUsers)
      ? persistedState.restrictedUsers
      : DEFAULT_RESTRICTED_USERS,
  };
}

export const useAppStore = create(
  persist(
    (set) => ({
      themeMode: 'light',
      session: {
        accessToken: 'mock_token_hymasri',
        userId: DEFAULT_USER_PROFILE.id,
        email: DEFAULT_USER_PROFILE.email,
        fullName: DEFAULT_USER_PROFILE.name,
        username: DEFAULT_USER_PROFILE.handle,
        faceVerified: true,
        isGuest: false,
      },
      currentUser: {
        ...DEFAULT_USER_PROFILE,
        coverGradient: 'linear-gradient(135deg, #ECE6FF 0%, #E5DEFF 55%, #F0EAFF 100%)',
      },
      settings: DEFAULT_APP_SETTINGS,
      posts: MOCK_POSTS,
      storyGroups: MOCK_STORY_GROUPS,
      viewedStoryIds: {},
      hubclips: MOCK_HUBCLIPS,
      chats: MOCK_CHATS,
      bubbles: MOCK_BUBBLES,
      bubblePosts: MOCK_BUBBLE_POSTS,
      bubblePostVotes: {},
      bubbleDebateVotes: {},
      joinedBubbles: initialJoinedBubbles,
      notifications: MOCK_NOTIFICATIONS,
      taggedPeople: DEFAULT_TAGGED_PEOPLE,
      songs: MOCK_SONGS,
      liveHistory: MOCK_LIVE_HISTORY,
      archivedItems: MOCK_ARCHIVED_ITEMS,
      activityHistory: MOCK_ACTIVITY_HISTORY,
      screenTime: createDefaultScreenTimeData(),
      likedPosts: {},
      buzzedPosts: {},
      savedPostIds: { 'post-1': true },
      followedAuthors: {
        'Alex Rivers': true,
        'Maya Patel': true,
        'Elena Rostova': true,
      },
      userDirectory: DEFAULT_USER_DIRECTORY,
      hubbedByUsers: DEFAULT_HUBBED_BY_USERS,
      blockedUsers: DEFAULT_BLOCKED_USERS,
      restrictedUsers: DEFAULT_RESTRICTED_USERS,

      toggleTheme: () =>
        set((state) => ({
          themeMode: state.themeMode === 'light' ? 'dark' : 'light',
        })),

      setThemeMode: (mode) => set({ themeMode: mode }),

      updateSettings: (patch) =>
        set((state) => ({
          settings: { ...state.settings, ...patch },
        })),

      setSession: (session) => set({ session }),

      updateProfile: (patch) =>
        set((state) => ({
          currentUser: { ...state.currentUser, ...patch },
        })),

      addPost: (post) =>
        set((state) => ({
          posts: [post, ...(state.posts || [])],
        })),

      toggleLikePost: (postId) =>
        set((state) => {
          const isLiked = Boolean(state.likedPosts?.[postId]);
          return {
            likedPosts: { ...(state.likedPosts || {}), [postId]: !isLiked },
            posts: (state.posts || []).map((p) =>
              p.id === postId
                ? { ...p, likesCount: Math.max(0, (p.likesCount || 0) + (isLiked ? -1 : 1)) }
                : p
            ),
          };
        }),

      likePostOnce: (postId) =>
        set((state) => {
          if (state.likedPosts?.[postId]) return state;
          return {
            likedPosts: { ...(state.likedPosts || {}), [postId]: true },
            posts: (state.posts || []).map((p) =>
              p.id === postId ? { ...p, likesCount: (p.likesCount || 0) + 1 } : p
            ),
          };
        }),

      incrementSharePost: (postId) =>
        set((state) => ({
          posts: (state.posts || []).map((p) =>
            p.id === postId ? { ...p, sharesCount: (p.sharesCount || 0) + 1 } : p
          ),
        })),

      toggleBuzzPost: (postId) =>
        set((state) => {
          const isBuzzed = Boolean(state.buzzedPosts?.[postId]);
          return {
            buzzedPosts: { ...(state.buzzedPosts || {}), [postId]: !isBuzzed },
            posts: (state.posts || []).map((p) =>
              p.id === postId
                ? { ...p, buzzesCount: Math.max(0, (p.buzzesCount || 0) + (isBuzzed ? -1 : 1)) }
                : p
            ),
          };
        }),

      toggleSavePost: (postId) =>
        set((state) => {
          const isSaved = Boolean(state.savedPostIds?.[postId]);
          return {
            savedPostIds: { ...(state.savedPostIds || {}), [postId]: !isSaved },
            posts: (state.posts || []).map((p) =>
              p.id === postId
                ? {
                    ...p,
                    bookmarksCount: Math.max(0, (p.bookmarksCount || 0) + (isSaved ? -1 : 1)),
                  }
                : p
            ),
          };
        }),

      hubUser: (authorName, userMeta = {}) =>
        set((state) => {
          const cleanName = typeof authorName === 'string' ? authorName.trim() : '';
          if (!cleanName || cleanName === state.currentUser?.name) return state;
          if (state.followedAuthors?.[cleanName]) return state;

          const existing = state.userDirectory?.[cleanName] || {
            id: userMeta.id || `usr_${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
            name: cleanName,
            handle:
              userMeta.handle || `@${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
            avatar: userMeta.avatar || '',
            isVerified: Boolean(userMeta.isVerified),
            roleBadge: userMeta.roleBadge || 'Hubber on Hi-Hubble',
            joinedDate: userMeta.joinedDate || 'Joined Sep 2026',
            hubbedCount: 0,
            hubCount: 0,
          };

          return {
            followedAuthors: {
              ...(state.followedAuthors || {}),
              [cleanName]: true,
            },
            userDirectory: {
              ...(state.userDirectory || {}),
              [cleanName]: {
                ...existing,
                handle: existing.handle || userMeta.handle || existing.handle,
                avatar: existing.avatar || userMeta.avatar || existing.avatar,
                hubbedCount: Math.max(0, (existing.hubbedCount || 0) + 1),
              },
            },
          };
        }),

      unhubUser: (authorName) =>
        set((state) => {
          const cleanName = typeof authorName === 'string' ? authorName.trim() : '';
          if (!cleanName || !state.followedAuthors?.[cleanName]) return state;

          const nextFollowed = { ...(state.followedAuthors || {}) };
          delete nextFollowed[cleanName];

          const existing = state.userDirectory?.[cleanName];
          const nextDirectory = existing
            ? {
                ...(state.userDirectory || {}),
                [cleanName]: {
                  ...existing,
                  hubbedCount: Math.max(0, (existing.hubbedCount || 0) - 1),
                },
              }
            : state.userDirectory || {};

          return {
            followedAuthors: nextFollowed,
            userDirectory: nextDirectory,
          };
        }),

      toggleFollowAuthor: (authorName, userMeta = {}) =>
        set((state) => {
          const cleanName = typeof authorName === 'string' ? authorName.trim() : '';
          if (!cleanName || cleanName === state.currentUser?.name) return state;

          const wasFollowed = Boolean(state.followedAuthors?.[cleanName]);
          const nextFollowed = { ...(state.followedAuthors || {}) };
          if (wasFollowed) {
            delete nextFollowed[cleanName];
          } else {
            nextFollowed[cleanName] = true;
          }

          const existing = state.userDirectory?.[cleanName] || {
            id: userMeta.id || `usr_${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
            name: cleanName,
            handle:
              userMeta.handle || `@${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
            avatar: userMeta.avatar || '',
            isVerified: Boolean(userMeta.isVerified),
            roleBadge: userMeta.roleBadge || 'Hubber on Hi-Hubble',
            joinedDate: userMeta.joinedDate || 'Joined Sep 2026',
            hubbedCount: 0,
            hubCount: 0,
          };

          return {
            followedAuthors: nextFollowed,
            userDirectory: {
              ...(state.userDirectory || {}),
              [cleanName]: {
                ...existing,
                handle: existing.handle || userMeta.handle || existing.handle,
                avatar: existing.avatar || userMeta.avatar || existing.avatar,
                hubbedCount: Math.max(0, (existing.hubbedCount || 0) + (wasFollowed ? -1 : 1)),
              },
            },
          };
        }),

      addPostComment: (postId, comment) =>
        set((state) => ({
          posts: (state.posts || []).map((p) =>
            p.id === postId
              ? {
                  ...p,
                  commentsCount: (p.commentsCount || 0) + 1,
                  comments: [comment, ...(p.comments || [])],
                }
              : p
          ),
        })),

      addUserStory: (story) =>
        set((state) => {
          const groups = Array.isArray(state.storyGroups) ? state.storyGroups : [];
          const existingIdx = groups.findIndex((g) => g.isCurrentUser);
          if (existingIdx >= 0) {
            const updated = [...groups];
            updated[existingIdx] = {
              ...updated[existingIdx],
              stories: [story, ...(updated[existingIdx].stories || [])],
            };
            return { storyGroups: updated };
          }
          return {
            storyGroups: [
              {
                id: 'you',
                name: 'Your Story',
                avatar: state.currentUser?.avatarUrl || DEFAULT_USER_PROFILE.avatarUrl,
                isCurrentUser: true,
                stories: [story],
              },
              ...groups,
            ],
          };
        }),

      markStoryViewed: (storyId) =>
        set((state) => ({
          viewedStoryIds: { ...(state.viewedStoryIds || {}), [storyId]: true },
        })),

      sendChatMessage: (chatId, message) =>
        set((state) => ({
          chats: (state.chats || []).map((chat) =>
            chat.id === chatId
              ? {
                  ...chat,
                  time: message.time,
                  lastMessage: message.text || 'Sent media',
                  messages: [...(chat.messages || []), message],
                }
              : chat
          ),
        })),

      markChatRead: (chatId) =>
        set((state) => ({
          chats: (state.chats || []).map((chat) =>
            chat.id === chatId ? { ...chat, unreadCount: 0 } : chat
          ),
        })),

      createGroupChat: (groupChat) =>
        set((state) => {
          const existing = state.chats || [];
          if (!groupChat?.id || existing.some((c) => c.id === groupChat.id)) {
            return state;
          }
          return {
            chats: [groupChat, ...existing],
          };
        }),

      toggleJoinBubble: (communityName) =>
        set((state) => ({
          joinedBubbles: {
            ...(state.joinedBubbles || {}),
            [communityName]: !state.joinedBubbles?.[communityName],
          },
        })),

      addBubbleCommunity: (community) =>
        set((state) => ({
          bubbles: [community, ...(state.bubbles || [])],
          joinedBubbles: { ...(state.joinedBubbles || {}), [community.name]: true },
        })),

      voteBubblePost: (postId, direction) =>
        set((state) => {
          const prevVote = state.bubblePostVotes?.[postId] || null;
          const nextVote = prevVote === direction ? null : direction;
          const updatedPosts = (state.bubblePosts || []).map((post) => {
            if (post.id !== postId) return post;
            let upvotes = post.upvotes || 0;
            let downvotes = post.downvotes || 0;
            if (prevVote === 'up') upvotes = Math.max(0, upvotes - 1);
            if (prevVote === 'down') downvotes = Math.max(0, downvotes - 1);
            if (nextVote === 'up') upvotes += 1;
            if (nextVote === 'down') downvotes += 1;
            return { ...post, upvotes, downvotes };
          });
          return {
            bubblePosts: updatedPosts,
            bubblePostVotes: {
              ...(state.bubblePostVotes || {}),
              [postId]: nextVote,
            },
          };
        }),

      voteBubbleDebate: (postId, side) =>
        set((state) => {
          const prevSide = state.bubbleDebateVotes?.[postId] || null;
          const nextSide = prevSide === side ? null : side;
          const updatedPosts = (state.bubblePosts || []).map((post) => {
            if (post.id !== postId) return post;
            let forVotes = post.forVotes || 0;
            let againstVotes = post.againstVotes || 0;
            if (prevSide === 'for') forVotes = Math.max(0, forVotes - 1);
            if (prevSide === 'against') againstVotes = Math.max(0, againstVotes - 1);
            if (nextSide === 'for') forVotes += 1;
            if (nextSide === 'against') againstVotes += 1;
            return { ...post, forVotes, againstVotes };
          });
          return {
            bubblePosts: updatedPosts,
            bubbleDebateVotes: {
              ...(state.bubbleDebateVotes || {}),
              [postId]: nextSide,
            },
          };
        }),

      addBubblePostComment: (postId, comment) =>
        set((state) => ({
          bubblePosts: (state.bubblePosts || []).map((post) =>
            post.id === postId
              ? { ...post, comments: [...(post.comments || []), comment] }
              : post
          ),
        })),

      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: (state.notifications || []).map((n) => ({ ...n, isUnread: false })),
        })),

      markNotificationRead: (id) =>
        set((state) => ({
          notifications: (state.notifications || []).map((n) =>
            n.id === id ? { ...n, isUnread: false } : n
          ),
        })),

      // Profile Tagged People
      addTaggedPerson: (person) =>
        set((state) => ({
          taggedPeople: [person, ...(state.taggedPeople || [])],
        })),

      removeTaggedPerson: (id) =>
        set((state) => ({
          taggedPeople: (state.taggedPeople || []).filter((p) => p.id !== id),
        })),

      // Blocked & Restricted Accounts
      addBlockedUser: (handle) =>
        set((state) => {
          const clean = handle.trim().startsWith('@') ? handle.trim() : `@${handle.trim()}`;
          const prev = state.blockedUsers || [];
          if (prev.includes(clean)) return state;
          return { blockedUsers: [clean, ...prev] };
        }),

      removeBlockedUser: (handle) =>
        set((state) => ({
          blockedUsers: (state.blockedUsers || []).filter((h) => h !== handle),
        })),

      addRestrictedUser: (handle) =>
        set((state) => {
          const clean = handle.trim().startsWith('@') ? handle.trim() : `@${handle.trim()}`;
          const prev = state.restrictedUsers || [];
          if (prev.includes(clean)) return state;
          return { restrictedUsers: [clean, ...prev] };
        }),

      removeRestrictedUser: (handle) =>
        set((state) => ({
          restrictedUsers: (state.restrictedUsers || []).filter((h) => h !== handle),
        })),

      // Archive, Activity, Screen Time, Live History
      restoreArchivedItem: (itemId) =>
        set((state) => ({
          archivedItems: (state.archivedItems || []).filter((i) => i.id !== itemId),
        })),

      deleteArchivedItem: (itemId) =>
        set((state) => ({
          archivedItems: (state.archivedItems || []).filter((i) => i.id !== itemId),
        })),

      clearActivityHistory: () => set({ activityHistory: [] }),

      removeActivityItem: (id) =>
        set((state) => ({
          activityHistory: (state.activityHistory || []).filter((a) => a.id !== id),
        })),

      resetTodayScreenTime: () =>
        set((state) => ({
          screenTime: {
            ...state.screenTime,
            todaySeconds: 0,
            weeklyMinutes: (state.screenTime?.weeklyMinutes || []).map((entry, idx, arr) =>
              idx === arr.length - 1 ? { ...entry, minutes: 0 } : entry
            ),
          },
        })),

      deleteLiveSession: (sessionId) =>
        set((state) => ({
          liveHistory: (state.liveHistory || []).filter((s) => s.id !== sessionId),
        })),
    }),
    {
      name: 'hi-hubble-web-store-v3',
      version: 3,
      merge: mergePersistedState,
      partialize: (state) => ({
        themeMode: state.themeMode,
        session: state.session,
        currentUser: state.currentUser,
        settings: state.settings,
        posts: state.posts,
        storyGroups: state.storyGroups,
        viewedStoryIds: state.viewedStoryIds,
        chats: state.chats,
        bubbles: state.bubbles,
        bubblePosts: state.bubblePosts,
        bubblePostVotes: state.bubblePostVotes,
        bubbleDebateVotes: state.bubbleDebateVotes,
        joinedBubbles: state.joinedBubbles,
        notifications: state.notifications,
        taggedPeople: state.taggedPeople,
        archivedItems: state.archivedItems,
        activityHistory: state.activityHistory,
        screenTime: state.screenTime,
        liveHistory: state.liveHistory,
        likedPosts: state.likedPosts,
        buzzedPosts: state.buzzedPosts,
        savedPostIds: state.savedPostIds,
        followedAuthors: state.followedAuthors,
        userDirectory: state.userDirectory,
        hubbedByUsers: state.hubbedByUsers,
        blockedUsers: state.blockedUsers,
        restrictedUsers: state.restrictedUsers,
      }),
    }
  )
);
