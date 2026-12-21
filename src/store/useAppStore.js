import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { isAuthoredByUser } from '@/utils/authorProfile';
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
    };
  };

  MOCK_SUGGESTED_USERS.forEach((u) => upsert(u));
  MOCK_HUBBERS.forEach((u) => upsert(u));
  MOCK_HUBBIES.forEach((u) => upsert(u));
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
      const { hubbedCount: _hc, hubCount: _hbc, ...rest } = record;
      merged[name] = {
        ...(merged[name] || {}),
        ...rest,
        name,
      };
    });
  }
  return merged;
}

function syncCommentAuthor(comment, prevUser, nextUser) {
  if (!comment) return comment;
  const matches =
    isAuthoredByUser(comment, prevUser) || isAuthoredByUser(comment, nextUser);
  if (!matches) return comment;
  return {
    ...comment,
    authorId: nextUser.id || comment.authorId,
    isCurrentUser: true,
    authorName: nextUser.name || comment.authorName,
    authorHandle: nextUser.handle || comment.authorHandle,
    authorAvatar: nextUser.avatarUrl || comment.authorAvatar,
  };
}

function syncUserAcrossContent(contentState, prevUser, nextUser) {
  if (!nextUser) return {};

  const posts = (Array.isArray(contentState.posts) ? contentState.posts : []).map((p) => {
    const isOwnPost = isAuthoredByUser(p, prevUser) || isAuthoredByUser(p, nextUser);
    const nextComments = Array.isArray(p?.comments)
      ? p.comments.map((c) => syncCommentAuthor(c, prevUser, nextUser))
      : [];

    if (!isOwnPost && nextComments.every((c, idx) => c === p?.comments?.[idx])) {
      return p;
    }

    return {
      ...p,
      ...(isOwnPost
        ? {
            authorId: nextUser.id || p.authorId,
            authorName: nextUser.name || p.authorName,
            handle: nextUser.handle || p.handle,
            authorAvatar: nextUser.avatarUrl || p.authorAvatar,
            isUserCreated: true,
          }
        : {}),
      comments: nextComments,
      commentsCount: nextComments.length,
    };
  });

  const storyGroups = (
    Array.isArray(contentState.storyGroups) ? contentState.storyGroups : []
  ).map((g) => {
    if (!g?.isCurrentUser) return g;
    return {
      ...g,
      avatar: nextUser.avatarUrl || g.avatar,
      stories: (Array.isArray(g.stories) ? g.stories : []).map((s) => ({
        ...s,
        authorId: nextUser.id || s.authorId,
        authorName: nextUser.name || s.authorName,
        authorAvatar: nextUser.avatarUrl || s.authorAvatar,
      })),
    };
  });

  const bubblePosts = (
    Array.isArray(contentState.bubblePosts) ? contentState.bubblePosts : []
  ).map((bp) => {
    const isOwnBubblePost = isAuthoredByUser(bp, prevUser) || isAuthoredByUser(bp, nextUser);
    const nextComments = Array.isArray(bp?.comments)
      ? bp.comments.map((c) => syncCommentAuthor(c, prevUser, nextUser))
      : [];

    if (!isOwnBubblePost && nextComments.every((c, idx) => c === bp?.comments?.[idx])) {
      return bp;
    }

    return {
      ...bp,
      ...(isOwnBubblePost
        ? {
            authorId: nextUser.id || bp.authorId,
            authorName: nextUser.name || bp.authorName,
            authorHandle: nextUser.handle || bp.authorHandle,
          }
        : {}),
      comments: nextComments,
    };
  });

  const hubclips = (Array.isArray(contentState.hubclips) ? contentState.hubclips : []).map(
    (clip) => {
      const nextComments = Array.isArray(clip?.comments)
        ? clip.comments.map((c) => syncCommentAuthor(c, prevUser, nextUser))
        : [];
      if (nextComments.every((c, idx) => c === clip?.comments?.[idx])) {
        return clip;
      }
      return {
        ...clip,
        comments: nextComments,
        commentsCount: nextComments.length,
      };
    }
  );

  return {
    posts,
    storyGroups,
    bubblePosts,
    hubclips,
  };
}

function mergePersistedState(persistedState, currentState) {
  if (!persistedState || typeof persistedState !== 'object') {
    return currentState;
  }

  const mergedCurrentUser = {
    ...DEFAULT_USER_PROFILE,
    ...(persistedState.currentUser && typeof persistedState.currentUser === 'object'
      ? persistedState.currentUser
      : {}),
  };

  const basePosts = (
    Array.isArray(persistedState.posts) && persistedState.posts.length > 0
      ? persistedState.posts
      : currentState.posts
  ).map((p) => ({
    ...p,
    comments: Array.isArray(p?.comments) ? p.comments : [],
    commentsCount: Array.isArray(p?.comments) ? p.comments.length : 0,
  }));

  const baseStoryGroups =
    Array.isArray(persistedState.storyGroups) && persistedState.storyGroups.length > 0
      ? persistedState.storyGroups
      : currentState.storyGroups;

  const baseBubblePosts =
    Array.isArray(persistedState.bubblePosts) && persistedState.bubblePosts.length > 0
      ? persistedState.bubblePosts
      : currentState.bubblePosts;

  const syncedContent = syncUserAcrossContent(
    {
      posts: basePosts,
      storyGroups: baseStoryGroups,
      bubblePosts: baseBubblePosts,
      hubclips: currentState.hubclips,
    },
    mergedCurrentUser,
    mergedCurrentUser
  );

  return {
    ...currentState,
    ...persistedState,
    themeMode: persistedState.themeMode === 'dark' ? 'dark' : 'light',
    currentUser: mergedCurrentUser,
    settings: {
      ...DEFAULT_APP_SETTINGS,
      ...(persistedState.settings && typeof persistedState.settings === 'object'
        ? persistedState.settings
        : {}),
    },
    posts: syncedContent.posts,
    storyGroups: syncedContent.storyGroups,
    chats: Array.isArray(persistedState.chats) ? persistedState.chats : currentState.chats,
    bubbles:
      Array.isArray(persistedState.bubbles) && persistedState.bubbles.length > 0
        ? persistedState.bubbles
        : currentState.bubbles,
    bubblePosts: syncedContent.bubblePosts,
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
    likedClips:
      persistedState.likedClips && typeof persistedState.likedClips === 'object'
        ? persistedState.likedClips
        : {},
    savedClipIds:
      persistedState.savedClipIds && typeof persistedState.savedClipIds === 'object'
        ? persistedState.savedClipIds
        : {},
    buzzedPosts:
      persistedState.buzzedPosts && typeof persistedState.buzzedPosts === 'object'
        ? persistedState.buzzedPosts
        : {},
    savedPostIds:
      persistedState.savedPostIds && typeof persistedState.savedPostIds === 'object'
        ? persistedState.savedPostIds
        : currentState.savedPostIds,
    hiddenPostIds:
      persistedState.hiddenPostIds && typeof persistedState.hiddenPostIds === 'object'
        ? persistedState.hiddenPostIds
        : {},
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
      likedClips: {},
      savedClipIds: {},
      buzzedPosts: {},
      savedPostIds: { 'post-1': true },
      hiddenPostIds: {},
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
        set((state) => {
          const prevUser = state.currentUser || {};
          const nextUser = { ...prevUser, ...patch };
          const synced = syncUserAcrossContent(state, prevUser, nextUser);
          return {
            currentUser: nextUser,
            session: state.session
              ? {
                  ...state.session,
                  fullName: nextUser.name || state.session.fullName,
                  username: nextUser.handle || state.session.username,
                }
              : state.session,
            ...synced,
          };
        }),

      addPost: (post) =>
        set((state) => {
          const cu = state.currentUser;
          const normalizedPost =
            post?.isUserCreated && cu
              ? {
                  ...post,
                  authorId: post.authorId || cu.id,
                  authorName: cu.name || post.authorName,
                  handle: cu.handle || post.handle,
                  authorAvatar: cu.avatarUrl || post.authorAvatar,
                }
              : post;
          return {
            posts: [normalizedPost, ...(state.posts || [])],
          };
        }),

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
          posts: (state.posts || []).map((p) => {
            if (p.id !== postId) return p;
            const nextComments = [comment, ...(p.comments || [])];
            return {
              ...p,
              commentsCount: nextComments.length,
              comments: nextComments,
            };
          }),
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

      toggleLikeClip: (clipId) =>
        set((state) => {
          const isLiked = Boolean(state.likedClips?.[clipId]);
          return {
            likedClips: { ...(state.likedClips || {}), [clipId]: !isLiked },
            hubclips: (state.hubclips || []).map((c) =>
              c.id === clipId
                ? { ...c, likesCount: Math.max(0, (c.likesCount || 0) + (isLiked ? -1 : 1)) }
                : c
            ),
          };
        }),

      likeClipOnce: (clipId) =>
        set((state) => {
          if (state.likedClips?.[clipId]) return state;
          return {
            likedClips: { ...(state.likedClips || {}), [clipId]: true },
            hubclips: (state.hubclips || []).map((c) =>
              c.id === clipId ? { ...c, likesCount: (c.likesCount || 0) + 1 } : c
            ),
          };
        }),

      toggleSaveClip: (clipId) =>
        set((state) => {
          const isSaved = Boolean(state.savedClipIds?.[clipId]);
          return {
            savedClipIds: { ...(state.savedClipIds || {}), [clipId]: !isSaved },
          };
        }),

      addClipComment: (clipId, comment) =>
        set((state) => ({
          hubclips: (state.hubclips || []).map((c) => {
            if (c.id !== clipId) return c;
            const nextComments = [comment, ...(c.comments || [])];
            return {
              ...c,
              commentsCount: nextComments.length,
              comments: nextComments,
            };
          }),
        })),

      incrementClipShare: (clipId) =>
        set((state) => ({
          hubclips: (state.hubclips || []).map((c) =>
            c.id === clipId ? { ...c, sharesCount: (c.sharesCount || 0) + 1 } : c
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

      hidePost: (postId) =>
        set((state) => ({
          hiddenPostIds: { ...(state.hiddenPostIds || {}), [postId]: true },
        })),

      togglePostComments: (postId) =>
        set((state) => ({
          posts: (state.posts || []).map((p) =>
            p.id === postId ? { ...p, allowComments: p.allowComments === false } : p
          ),
        })),

      archivePost: (postId) =>
        set((state) => {
          const target = (state.posts || []).find((p) => p.id === postId);
          if (!target) return state;
          const alreadyArchived = (state.archivedItems || []).some((a) => a.id === `arch_${postId}`);
          const archivedEntry = {
            id: `arch_${postId}`,
            type: 'post',
            title: target.caption || 'Archived Hub',
            mediaUri: target.mediaUri || '',
            archivedAt: 'Just now',
          };
          return {
            posts: (state.posts || []).filter((p) => p.id !== postId),
            archivedItems: alreadyArchived
              ? state.archivedItems
              : [archivedEntry, ...(state.archivedItems || [])],
          };
        }),

      deletePost: (postId) =>
        set((state) => ({
          posts: (state.posts || []).filter((p) => p.id !== postId),
        })),

      ensureDirectChat: ({ name, handle, avatar }) => {
        const state = get();
        const existing = (state.chats || []).find(
          (c) =>
            !c.isGroup &&
            ((c.name || '').toLowerCase() === (name || '').toLowerCase() ||
              (handle && (c.handle || '').toLowerCase() === handle.toLowerCase()))
        );
        if (existing) return existing.id;

        const newId = `dm_${Date.now()}`;
        const newChat = {
          id: newId,
          name: name || 'Hubber',
          shortName: (name || 'Hubber').slice(0, 14),
          handle: handle || '',
          isGroup: false,
          avatar: avatar || '',
          status: 'Online',
          time: 'Just now',
          lastMessage: 'Start chatting...',
          unreadCount: 0,
          messages: [],
        };
        set((prev) => ({
          chats: [newChat, ...(prev.chats || [])],
        }));
        return newId;
      },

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
        likedClips: state.likedClips,
        savedClipIds: state.savedClipIds,
        buzzedPosts: state.buzzedPosts,
        savedPostIds: state.savedPostIds,
        hiddenPostIds: state.hiddenPostIds,
        followedAuthors: state.followedAuthors,
        userDirectory: state.userDirectory,
        hubbedByUsers: state.hubbedByUsers,
        blockedUsers: state.blockedUsers,
        restrictedUsers: state.restrictedUsers,
      }),
    }
  )
);
