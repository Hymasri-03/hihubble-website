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
  MOCK_CONCERTS,
  MOCK_CONCERT_BOOKING_HISTORY,
  MOCK_HUBBERS,
  MOCK_HUBBIES,
  MOCK_HUBCLIPS,
  MOCK_LIVE_HISTORY,
  MOCK_MUSIC_SESSIONS,
  MOCK_MUSIC_SESSION_PARTICIPANTS,
  MOCK_NOTIFICATIONS,
  MOCK_PODCASTS,
  MOCK_POSTS,
  MOCK_SONGS,
  MOCK_STORY_GROUPS,
  MOCK_SUGGESTED_USERS,
  PROFILE_AVATARS,
  createDefaultScreenTimeData,
} from '@/mocks';

const DEFAULT_TAGGED_PEOPLE = [
  {
    id: 'tag_1',
    name: 'Alex Rivers',
    handle: '@alexrivers',
    avatar: PROFILE_AVATARS.alex,
    taggedInTitle: 'Stargazing into the cosmos',
    taggedDate: '2 days ago',
  },
  {
    id: 'tag_2',
    name: 'Jamie Sun',
    handle: '@jamiesun',
    avatar: PROFILE_AVATARS.jamie,
    taggedInTitle: 'Pastel nebula skies',
    taggedDate: '4 days ago',
  },
  {
    id: 'tag_3',
    name: 'Sarah Chen',
    handle: '@sarahchen',
    avatar: PROFILE_AVATARS.sarah,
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
    concerts:
      Array.isArray(persistedState.concerts) &&
      persistedState.concerts.length > 0 &&
      persistedState.concerts.every((c) => c?.isVirtual && typeof c?.totalSlots === 'number')
        ? persistedState.concerts
        : currentState.concerts,
    concertBookings:
      Array.isArray(persistedState.concertBookings) &&
      persistedState.concertBookings.length > 0 &&
      persistedState.concertBookings.every((b) => Boolean(b?.slotCode))
        ? persistedState.concertBookings
        : currentState.concertBookings,
    concertReminders:
      persistedState.concertReminders && typeof persistedState.concertReminders === 'object'
        ? persistedState.concertReminders
        : currentState.concertReminders,
    concertParticipants:
      persistedState.concertParticipants && typeof persistedState.concertParticipants === 'object'
        ? persistedState.concertParticipants
        : currentState.concertParticipants,
    podcasts:
      Array.isArray(persistedState.podcasts) && persistedState.podcasts.length > 0
        ? persistedState.podcasts
        : currentState.podcasts,
    musicSessions:
      Array.isArray(persistedState.musicSessions) && persistedState.musicSessions.length > 0
        ? persistedState.musicSessions
        : currentState.musicSessions,
    musicSessionParticipants:
      persistedState.musicSessionParticipants &&
      typeof persistedState.musicSessionParticipants === 'object'
        ? persistedState.musicSessionParticipants
        : currentState.musicSessionParticipants,
    likedPodcasts:
      persistedState.likedPodcasts && typeof persistedState.likedPodcasts === 'object'
        ? persistedState.likedPodcasts
        : {},
    savedMusicIds:
      persistedState.savedMusicIds && typeof persistedState.savedMusicIds === 'object'
        ? persistedState.savedMusicIds
        : {},
    savedConcertIds:
      persistedState.savedConcertIds && typeof persistedState.savedConcertIds === 'object'
        ? persistedState.savedConcertIds
        : {},
    savedPodcastIds:
      persistedState.savedPodcastIds && typeof persistedState.savedPodcastIds === 'object'
        ? persistedState.savedPodcastIds
        : {},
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
      concerts: MOCK_CONCERTS,
      concertBookings: MOCK_CONCERT_BOOKING_HISTORY,
      concertReminders: {
        'vconcert-starlight-pop-online': true,
      },
      concertParticipants: {
        'vconcert-neon-orbit-live': [
          {
            id: 'part_alex_rivers',
            name: 'Alex Rivers',
            handle: '@alexrivers',
            avatar: PROFILE_AVATARS.alex,
            status: 'accepted',
            role: 'co-host',
            permissions: { canChat: true, canSpeak: true, canInvite: true },
            invitedAt: '2026-12-21T07:30:00.000Z',
          },
          {
            id: 'part_maya_patel',
            name: 'Maya Patel',
            handle: '@mayapatel',
            avatar: PROFILE_AVATARS.maya,
            status: 'accepted',
            role: 'listener',
            permissions: { canChat: true, canSpeak: false, canInvite: false },
            invitedAt: '2026-12-21T07:35:00.000Z',
          },
          {
            id: 'part_elena_rostova',
            name: 'Elena Rostova',
            handle: '@elenarostova',
            avatar: PROFILE_AVATARS.elena,
            status: 'invited',
            role: 'listener',
            permissions: { canChat: true, canSpeak: false, canInvite: false },
            invitedAt: '2026-12-21T07:45:00.000Z',
          },
        ],
      },
      podcasts: MOCK_PODCASTS,
      musicSessions: MOCK_MUSIC_SESSIONS,
      musicSessionParticipants: MOCK_MUSIC_SESSION_PARTICIPANTS,
      jamMusicMuted: false,
      likedPodcasts: {},
      savedMusicIds: {},
      savedConcertIds: {},
      savedPodcastIds: {},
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

      setJamMusicMuted: (muted) => set({ jamMusicMuted: Boolean(muted) }),

      toggleJamMusicMuted: () =>
        set((state) => ({
          jamMusicMuted: !state.jamMusicMuted,
        })),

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

      ensureDirectChat: (person) => {
        if (!person?.name) return null;
        const cleanName = person.name.trim();
        const lower = cleanName.toLowerCase();
        let resolvedId = null;

        set((state) => {
          const existingList = state.chats || [];
          const found = existingList.find(
            (c) =>
              (!c.isGroup && person.chatId && c.id === person.chatId) ||
              (!c.isGroup && c.name?.toLowerCase() === lower)
          );
          if (found) {
            resolvedId = found.id;
            return state;
          }

          const newId = `chat_dm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          resolvedId = newId;
          const newChat = {
            id: newId,
            name: cleanName,
            avatar: person.avatar || '',
            status: 'Online',
            time: 'Just now',
            lastMessage: 'Started a private chat',
            unreadCount: 0,
            isGroup: false,
            messages: [],
          };
          return {
            chats: [newChat, ...existingList],
          };
        });

        return resolvedId;
      },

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

      addNotification: (notification) =>
        set((state) => ({
          notifications: [notification, ...(state.notifications || [])],
        })),

      // Jam Virtual Concerts: Slot Bookings (Duplicate-Safe), Reminders & Shares
      bookConcertSlot: (booking) => {
        let didCommit = false;
        set((state) => {
          const existing = (state.concertBookings || []).find(
            (b) =>
              b.concertId === booking.concertId &&
              b.userId === booking.userId &&
              b.status !== 'cancelled'
          );
          if (existing) {
            return state;
          }
          const targetConcert = (state.concerts || []).find((c) => c.id === booking.concertId);
          if (!targetConcert || (targetConcert.bookedSlots || 0) >= (targetConcert.totalSlots || 0)) {
            return state;
          }
          didCommit = true;
          return {
            concertBookings: [booking, ...(state.concertBookings || [])],
            concerts: (state.concerts || []).map((concert) =>
              concert.id === booking.concertId
                ? {
                    ...concert,
                    bookedSlots: Math.min(concert.totalSlots, (concert.bookedSlots || 0) + 1),
                  }
                : concert
            ),
            concertReminders: {
              ...(state.concertReminders || {}),
              [booking.concertId]: true,
            },
          };
        });
        return didCommit;
      },

      cancelConcertSlot: (bookingId) =>
        set((state) => {
          const target = (state.concertBookings || []).find((b) => b.id === bookingId);
          if (!target || target.status === 'cancelled') return state;
          return {
            concertBookings: (state.concertBookings || []).map((b) =>
              b.id === bookingId ? { ...b, status: 'cancelled' } : b
            ),
            concerts: (state.concerts || []).map((concert) =>
              concert.id === target.concertId
                ? {
                    ...concert,
                    bookedSlots: Math.max(0, (concert.bookedSlots || 0) - 1),
                  }
                : concert
            ),
          };
        }),

      toggleConcertReminder: (concertId) => {
        let isNowReminded = false;
        set((state) => {
          const prev = Boolean(state.concertReminders?.[concertId]);
          isNowReminded = !prev;
          return {
            concertReminders: {
              ...(state.concertReminders || {}),
              [concertId]: isNowReminded,
            },
          };
        });
        return isNowReminded;
      },

      incrementConcertShare: (concertId) =>
        set((state) => ({
          concerts: (state.concerts || []).map((concert) =>
            concert.id === concertId
              ? { ...concert, sharesCount: (concert.sharesCount || 0) + 1 }
              : concert
          ),
        })),

      // Virtual Concert Participants (Add / Invite / Accept / Remove)
      addConcertParticipants: (concertId, people = []) =>
        set((state) => {
          const prevList = state.concertParticipants?.[concertId] || [];
          const existingKeys = new Set(
            prevList.map((p) => (p.handle || p.name || '').toLowerCase())
          );
          const additions = people.filter((person) => {
            const key = (person.handle || person.name || '').toLowerCase();
            if (!key || existingKeys.has(key)) return false;
            existingKeys.add(key);
            return true;
          });
          if (additions.length === 0) return state;
          return {
            concertParticipants: {
              ...(state.concertParticipants || {}),
              [concertId]: [...additions, ...prevList],
            },
          };
        }),

      updateConcertParticipantStatus: (concertId, participantId, status) =>
        set((state) => {
          const prevList = state.concertParticipants?.[concertId] || [];
          if (!prevList.some((p) => p.id === participantId)) return state;
          return {
            concertParticipants: {
              ...(state.concertParticipants || {}),
              [concertId]: prevList.map((p) =>
                p.id === participantId ? { ...p, status } : p
              ),
            },
          };
        }),

      updateConcertParticipantPermissions: (concertId, participantId, patch) =>
        set((state) => {
          const prevList = state.concertParticipants?.[concertId] || [];
          if (!prevList.some((p) => p.id === participantId)) return state;
          return {
            concertParticipants: {
              ...(state.concertParticipants || {}),
              [concertId]: prevList.map((p) => {
                if (p.id !== participantId) return p;
                const currentPerms = p.permissions || {
                  canChat: true,
                  canSpeak: false,
                  canInvite: false,
                };
                return {
                  ...p,
                  ...(patch.role ? { role: patch.role } : {}),
                  ...(patch.status ? { status: patch.status } : {}),
                  ...(patch.permissions
                    ? { permissions: { ...currentPerms, ...patch.permissions } }
                    : {}),
                };
              }),
            },
          };
        }),

      removeConcertParticipant: (concertId, participantId) =>
        set((state) => {
          const prevList = state.concertParticipants?.[concertId] || [];
          return {
            concertParticipants: {
              ...(state.concertParticipants || {}),
              [concertId]: prevList.filter((p) => p.id !== participantId),
            },
          };
        }),

      // Duplicate-proof Save toggles for Music, Virtual Concerts & Podcasts
      toggleSaveMusic: (songId) => {
        if (!songId) return false;
        let isNowSaved = false;
        set((state) => {
          const prev = { ...(state.savedMusicIds || {}) };
          if (prev[songId]) {
            delete prev[songId];
            isNowSaved = false;
          } else {
            prev[songId] = true;
            isNowSaved = true;
          }
          return { savedMusicIds: prev };
        });
        return isNowSaved;
      },

      toggleSaveConcert: (concertId) => {
        if (!concertId) return false;
        let isNowSaved = false;
        set((state) => {
          const prev = { ...(state.savedConcertIds || {}) };
          if (prev[concertId]) {
            delete prev[concertId];
            isNowSaved = false;
          } else {
            prev[concertId] = true;
            isNowSaved = true;
          }
          return { savedConcertIds: prev };
        });
        return isNowSaved;
      },

      toggleSavePodcast: (podcastId) => {
        if (!podcastId) return false;
        let isNowSaved = false;
        set((state) => {
          const prev = { ...(state.savedPodcastIds || {}) };
          if (prev[podcastId]) {
            delete prev[podcastId];
            isNowSaved = false;
          } else {
            prev[podcastId] = true;
            isNowSaved = true;
          }
          return { savedPodcastIds: prev };
        });
        return isNowSaved;
      },

      // Jam Podcasts: Create, Like & Share
      addPodcast: (podcast) =>
        set((state) => ({
          podcasts: [podcast, ...(state.podcasts || [])],
        })),

      toggleLikePodcast: (podcastId) => {
        let isNowLiked = false;
        set((state) => {
          const alreadyLiked = Boolean(state.likedPodcasts?.[podcastId]);
          isNowLiked = !alreadyLiked;
          return {
            likedPodcasts: {
              ...(state.likedPodcasts || {}),
              [podcastId]: isNowLiked,
            },
            podcasts: (state.podcasts || []).map((pod) =>
              pod.id === podcastId
                ? {
                    ...pod,
                    likesCount: Math.max(0, (pod.likesCount || 0) + (isNowLiked ? 1 : -1)),
                  }
                : pod
            ),
          };
        });
        return isNowLiked;
      },

      incrementPodcastShare: (podcastId) =>
        set((state) => ({
          podcasts: (state.podcasts || []).map((pod) =>
            pod.id === podcastId
              ? { ...pod, sharesCount: (pod.sharesCount || 0) + 1 }
              : pod
          ),
        })),

      // Jam Virtual Music Sessions: Create, Active Track & Participants
      addMusicSession: (sessionItem) =>
        set((state) => ({
          musicSessions: [sessionItem, ...(state.musicSessions || [])],
        })),

      updateMusicSessionTrack: (sessionId, trackId) =>
        set((state) => ({
          musicSessions: (state.musicSessions || []).map((s) =>
            s.id === sessionId ? { ...s, activeTrackId: trackId } : s
          ),
        })),

      addMusicSessionParticipants: (sessionId, people = []) =>
        set((state) => {
          const prevList = state.musicSessionParticipants?.[sessionId] || [];
          const existingKeys = new Set(
            prevList.map((p) => (p.handle || p.name || '').toLowerCase())
          );
          const additions = people.filter((person) => {
            const key = (person.handle || person.name || '').toLowerCase();
            if (!key || existingKeys.has(key)) return false;
            existingKeys.add(key);
            return true;
          });
          if (additions.length === 0) return state;
          return {
            musicSessionParticipants: {
              ...(state.musicSessionParticipants || {}),
              [sessionId]: [...additions, ...prevList],
            },
          };
        }),

      updateMusicSessionParticipantPermissions: (sessionId, participantId, patch) =>
        set((state) => {
          const prevList = state.musicSessionParticipants?.[sessionId] || [];
          if (!prevList.some((p) => p.id === participantId)) return state;
          return {
            musicSessionParticipants: {
              ...(state.musicSessionParticipants || {}),
              [sessionId]: prevList.map((p) => {
                if (p.id !== participantId) return p;
                const currentPerms = p.permissions || {
                  canChat: true,
                  canSpeak: false,
                  canInvite: false,
                };
                return {
                  ...p,
                  ...(patch.role ? { role: patch.role } : {}),
                  ...(patch.status ? { status: patch.status } : {}),
                  ...(patch.permissions
                    ? { permissions: { ...currentPerms, ...patch.permissions } }
                    : {}),
                };
              }),
            },
          };
        }),

      removeMusicSessionParticipant: (sessionId, participantId) =>
        set((state) => {
          const prevList = state.musicSessionParticipants?.[sessionId] || [];
          return {
            musicSessionParticipants: {
              ...(state.musicSessionParticipants || {}),
              [sessionId]: prevList.filter((p) => p.id !== participantId),
            },
          };
        }),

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
      name: 'hi-hubble-web-store-v4',
      version: 4,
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
        concerts: state.concerts,
        concertBookings: state.concertBookings,
        concertReminders: state.concertReminders,
        concertParticipants: state.concertParticipants,
        podcasts: state.podcasts,
        musicSessions: state.musicSessions,
        musicSessionParticipants: state.musicSessionParticipants,
        likedPodcasts: state.likedPodcasts,
        savedMusicIds: state.savedMusicIds,
        savedConcertIds: state.savedConcertIds,
        savedPodcastIds: state.savedPodcastIds,
      }),
    }
  )
);
