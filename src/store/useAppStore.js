import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_USER_PROFILE,
  MOCK_ACTIVITY_HISTORY,
  MOCK_ARCHIVED_ITEMS,
  MOCK_BUBBLES,
  MOCK_CHATS,
  MOCK_HUBCLIPS,
  MOCK_LIVE_HISTORY,
  MOCK_NOTIFICATIONS,
  MOCK_POSTS,
  MOCK_SONGS,
  MOCK_STORY_GROUPS,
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
        ? persistedState.followedAuthors
        : currentState.followedAuthors,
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

      toggleFollowAuthor: (authorName) =>
        set((state) => ({
          followedAuthors: {
            ...(state.followedAuthors || {}),
            [authorName]: !state.followedAuthors?.[authorName],
          },
        })),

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
        blockedUsers: state.blockedUsers,
        restrictedUsers: state.restrictedUsers,
      }),
    }
  )
);
