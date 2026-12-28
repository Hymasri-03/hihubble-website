import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { isAuthoredByUser } from '@/utils/authorProfile';
import { filterStoryViewers } from '@/utils/storyViewers';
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

const DEFAULT_BUBBLE_VOTES = {
  'hihubble-founders': {
    sug_1: { vote: 'for', userId: 'sug_1', name: 'Alex Rivers', handle: '@alex_rivers', avatar: PROFILE_AVATARS.alex, votedAt: Date.now() - 3600000 },
    sug_2: { vote: 'for', userId: 'sug_2', name: 'Jamie Sun', handle: '@jamie_codes', avatar: PROFILE_AVATARS.jamie, votedAt: Date.now() - 7200000 },
    sug_3: { vote: 'for', userId: 'sug_3', name: 'Sarah Chen', handle: '@sarah_c', avatar: PROFILE_AVATARS.sarah, votedAt: Date.now() - 9000000 },
    sug_4: { vote: 'against', userId: 'sug_4', name: 'Marcus Vance', handle: '@marcusvance', avatar: PROFILE_AVATARS.marcus, votedAt: Date.now() - 10800000 },
  },
  'weekend-photography': {
    sug_1: { vote: 'for', userId: 'sug_1', name: 'Alex Rivers', handle: '@alex_rivers', avatar: PROFILE_AVATARS.alex, votedAt: Date.now() - 5400000 },
    sug_5: { vote: 'for', userId: 'sug_5', name: 'Maya Patel', handle: '@maya_travels', avatar: PROFILE_AVATARS.maya, votedAt: Date.now() - 8100000 },
    sug_2: { vote: 'against', userId: 'sug_2', name: 'Jamie Sun', handle: '@jamie_codes', avatar: PROFILE_AVATARS.jamie, votedAt: Date.now() - 12000000 },
  },
  'debate-club': {
    sug_1: { vote: 'for', userId: 'sug_1', name: 'Alex Rivers', handle: '@alex_rivers', avatar: PROFILE_AVATARS.alex, votedAt: Date.now() - 3600000 },
    sug_3: { vote: 'against', userId: 'sug_3', name: 'Sarah Chen', handle: '@sarah_c', avatar: PROFILE_AVATARS.sarah, votedAt: Date.now() - 4800000 },
  },
  'hyderabad-local': {
    sug_3: { vote: 'for', userId: 'sug_3', name: 'Sarah Chen', handle: '@sarah_c', avatar: PROFILE_AVATARS.sarah, votedAt: Date.now() - 2600000 },
    usr_ujwala: { vote: 'for', userId: 'usr_ujwala', name: 'Ujwala', handle: '@ujwala', avatar: PROFILE_AVATARS.ujwala, votedAt: Date.now() - 6200000 },
  },
  'indie-makers': {
    sug_2: { vote: 'for', userId: 'sug_2', name: 'Jamie Sun', handle: '@jamie_codes', avatar: PROFILE_AVATARS.jamie, votedAt: Date.now() - 4200000 },
    sug_4: { vote: 'for', userId: 'sug_4', name: 'Marcus Vance', handle: '@marcusvance', avatar: PROFILE_AVATARS.marcus, votedAt: Date.now() - 9400000 },
  },
};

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
      coverUrl: prev.coverUrl || entry.coverUrl || '',
      bio: prev.bio || entry.bio || 'Creating and sharing cosmic moments on Hi-Hubble ✨',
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
  MOCK_NOTIFICATIONS.forEach((n) =>
    upsert({
      id: n.senderId || n.userId || `usr_${(n.displayName || n.username || n.id).replace(/^@/, '').toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      name: n.displayName || (n.username || '').replace(/^@/, ''),
      handle: n.username,
      avatar: n.avatar,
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
    if (!g?.isCurrentUser) {
      return {
        ...g,
        stories: (Array.isArray(g?.stories) ? g.stories : []).map((s) => ({
          ...s,
          viewers: filterStoryViewers(
            filterStoryViewers(s.viewers, prevUser, false),
            nextUser,
            false
          ),
        })),
      };
    }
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

function getChatActivityTimestamp(chat) {
  if (!chat) return 0;
  let latest = typeof chat.lastActivityAt === 'number' ? chat.lastActivityAt : 0;
  if (Array.isArray(chat.messages)) {
    for (let i = chat.messages.length - 1; i >= 0; i -= 1) {
      const m = chat.messages[i];
      const ts =
        typeof m?.createdAt === 'number'
          ? m.createdAt
          : typeof m?.timestamp === 'number'
            ? m.timestamp
            : 0;
      if (ts > latest) latest = ts;
    }
  }
  return latest;
}

function sortChatsByRecent(chats) {
  if (!Array.isArray(chats)) return [];
  return chats
    .map((chat, index) => ({ chat, index, ts: getChatActivityTimestamp(chat) }))
    .sort((a, b) => {
      if (b.ts !== a.ts) return b.ts - a.ts;
      return a.index - b.index;
    })
    .map((entry) => entry.chat);
}

function mergeMissingById(persistedList, defaultList) {
  const base = Array.isArray(persistedList) && persistedList.length > 0 ? persistedList : [];
  const defaults = Array.isArray(defaultList) ? defaultList : [];
  if (base.length === 0) return defaults;
  const seen = new Set(base.map((item) => item?.id).filter(Boolean));
  const missing = defaults.filter((item) => item?.id && !seen.has(item.id));
  return missing.length > 0 ? [...base, ...missing] : base;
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

  const basePosts = mergeMissingById(persistedState.posts, currentState.posts).map((p) => {
    const safeComments = Array.isArray(p?.comments) ? p.comments : [];
    const safeLikedBy = Array.isArray(p?.likedBy) ? [...new Set(p.likedBy.filter(Boolean))] : [];
    return {
      ...p,
      likedBy: safeLikedBy,
      likesCount: Math.max(safeLikedBy.length, Number(p?.likesCount) || 0),
      sharesCount: Math.max(0, Number(p?.sharesCount) || 0),
      comments: safeComments,
      commentsCount: safeComments.length,
    };
  });

  const baseHubClips = mergeMissingById(persistedState.hubclips, currentState.hubclips).map((c) => {
    const safeComments = Array.isArray(c?.comments) ? c.comments : [];
    const safeLikedBy = Array.isArray(c?.likedBy) ? [...new Set(c.likedBy.filter(Boolean))] : [];
    return {
      ...c,
      likedBy: safeLikedBy,
      likesCount: Math.max(safeLikedBy.length, Number(c?.likesCount) || 0),
      sharesCount: Math.max(0, Number(c?.sharesCount) || 0),
      comments: safeComments,
      commentsCount: safeComments.length,
    };
  });

  const baseStoryGroups = mergeMissingById(persistedState.storyGroups, currentState.storyGroups);
  const baseBubblePosts = mergeMissingById(persistedState.bubblePosts, currentState.bubblePosts);

  const syncedContent = syncUserAcrossContent(
    {
      posts: basePosts,
      storyGroups: baseStoryGroups,
      bubblePosts: baseBubblePosts,
      hubclips: baseHubClips,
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
    chats: sortChatsByRecent(mergeMissingById(persistedState.chats, currentState.chats)),
    bubbles: mergeMissingById(persistedState.bubbles, currentState.bubbles),
    bubblePosts: syncedContent.bubblePosts,
    bubbleMembers:
      persistedState.bubbleMembers && typeof persistedState.bubbleMembers === 'object'
        ? persistedState.bubbleMembers
        : currentState.bubbleMembers,
    bubbleGroupChats: sortChatsByRecent(
      Array.isArray(persistedState.bubbleGroupChats)
        ? persistedState.bubbleGroupChats
        : currentState.bubbleGroupChats
    ),
    bubbleVotes: {
      ...DEFAULT_BUBBLE_VOTES,
      ...(persistedState.bubbleVotes && typeof persistedState.bubbleVotes === 'object'
        ? persistedState.bubbleVotes
        : {}),
    },
    pollVotes:
      persistedState.pollVotes && typeof persistedState.pollVotes === 'object'
        ? persistedState.pollVotes
        : currentState.pollVotes,
    bubblePostVotes:
      persistedState.bubblePostVotes && typeof persistedState.bubblePostVotes === 'object'
        ? persistedState.bubblePostVotes
        : currentState.bubblePostVotes,
    bubbleDebateVotes:
      persistedState.bubbleDebateVotes && typeof persistedState.bubbleDebateVotes === 'object'
        ? persistedState.bubbleDebateVotes
        : currentState.bubbleDebateVotes,
    notifications: mergeMissingById(persistedState.notifications, currentState.notifications),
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
    hubclips: syncedContent.hubclips,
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
    savedPostTimestamps:
      persistedState.savedPostTimestamps && typeof persistedState.savedPostTimestamps === 'object'
        ? persistedState.savedPostTimestamps
        : currentState.savedPostTimestamps,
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
    postReports: Array.isArray(persistedState.postReports)
      ? persistedState.postReports
      : currentState.postReports,
  };
}

export const useAppStore = create(
  persist(
    (set, get) => ({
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
      bubbleMembers: {},
      bubbleGroupChats: [],
      bubbleVotes: DEFAULT_BUBBLE_VOTES,
      pollVotes: {},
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
      likedClips: {},
      savedClipIds: {},
      buzzedPosts: {},
      savedPostIds: { 'post-1': true, 'post-2': true, 'post-4': true },
      savedPostTimestamps: {
        'post-1': Date.now() - 3 * 60 * 60 * 1000,
        'post-2': Date.now() - 2 * 60 * 60 * 1000,
        'post-4': Date.now() - 1 * 60 * 60 * 1000,
      },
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
      postReports: [],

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
          const existing = state.posts || [];
          if (post?.id && existing.some((p) => p.id === post.id)) {
            return state;
          }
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
            posts: [normalizedPost, ...existing],
          };
        }),

      toggleLikePost: (postId) =>
        set((state) => {
          if (!postId) return state;
          const userId = state.currentUser?.id || state.currentUser?.handle || 'current_user';
          const target = (state.posts || []).find((p) => p.id === postId);
          if (!target) return state;
          const prevLikedBy = Array.isArray(target.likedBy) ? target.likedBy : [];
          const isLiked = Boolean(state.likedPosts?.[postId]) || prevLikedBy.includes(userId);
          const nextLikedPosts = { ...(state.likedPosts || {}) };
          if (isLiked) {
            delete nextLikedPosts[postId];
          } else {
            nextLikedPosts[postId] = true;
          }
          const nextLikedBy = isLiked
            ? prevLikedBy.filter((uid) => uid !== userId)
            : [...new Set([...prevLikedBy, userId])];
          const delta = isLiked ? -1 : 1;
          return {
            likedPosts: nextLikedPosts,
            posts: (state.posts || []).map((p) =>
              p.id === postId
                ? {
                    ...p,
                    likedBy: nextLikedBy,
                    likesCount: Math.max(nextLikedBy.length, (p.likesCount || 0) + delta),
                  }
                : p
            ),
          };
        }),

      likePostOnce: (postId) =>
        set((state) => {
          if (!postId) return state;
          const userId = state.currentUser?.id || state.currentUser?.handle || 'current_user';
          const target = (state.posts || []).find((p) => p.id === postId);
          if (!target) return state;
          const prevLikedBy = Array.isArray(target.likedBy) ? target.likedBy : [];
          if (state.likedPosts?.[postId] || prevLikedBy.includes(userId)) return state;
          const nextLikedBy = [...new Set([...prevLikedBy, userId])];
          return {
            likedPosts: { ...(state.likedPosts || {}), [postId]: true },
            posts: (state.posts || []).map((p) =>
              p.id === postId
                ? {
                    ...p,
                    likedBy: nextLikedBy,
                    likesCount: Math.max(nextLikedBy.length, (p.likesCount || 0) + 1),
                  }
                : p
            ),
          };
        }),

      incrementSharePost: (postId, shareEventId = null) =>
        set((state) => {
          if (!postId) return state;
          const processed = state._processedShareIds || {};
          if (shareEventId && processed[shareEventId]) return state;
          const nextProcessed = shareEventId ? { ...processed, [shareEventId]: true } : processed;
          const isPost = (state.posts || []).some((p) => p.id === postId);
          if (isPost) {
            return {
              _processedShareIds: nextProcessed,
              posts: (state.posts || []).map((p) =>
                p.id === postId
                  ? { ...p, sharesCount: Math.max(0, (p.sharesCount || 0) + 1) }
                  : p
              ),
            };
          }
          const isClip = (state.hubclips || []).some((c) => c.id === postId);
          if (isClip) {
            return {
              _processedShareIds: nextProcessed,
              hubclips: (state.hubclips || []).map((c) =>
                c.id === postId
                  ? { ...c, sharesCount: Math.max(0, (c.sharesCount || 0) + 1) }
                  : c
              ),
            };
          }
          return state;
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
          const nextSavedPostIds = { ...(state.savedPostIds || {}) };
          const nextSavedTimestamps = { ...(state.savedPostTimestamps || {}) };
          if (isSaved) {
            delete nextSavedPostIds[postId];
            delete nextSavedTimestamps[postId];
          } else {
            nextSavedPostIds[postId] = true;
            nextSavedTimestamps[postId] = Date.now();
          }
          return {
            savedPostIds: nextSavedPostIds,
            savedPostTimestamps: nextSavedTimestamps,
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
            const existing = p.comments || [];
            if (comment?.id && existing.some((c) => c.id === comment.id)) {
              return p;
            }
            const nextComments = [comment, ...existing];
            return {
              ...p,
              commentsCount: nextComments.length,
              comments: nextComments,
            };
          }),
        })),

      deletePostComment: (postId, commentId) =>
        set((state) => ({
          posts: (state.posts || []).map((p) => {
            if (p.id !== postId) return p;
            const nextComments = (p.comments || []).filter(
              (c) => c.id !== commentId && c.parentCommentId !== commentId
            );
            return {
              ...p,
              commentsCount: nextComments.length,
              comments: nextComments,
            };
          }),
        })),

      votePostPoll: (postId, optionIndex) =>
        set((state) => {
          const userId = state.session?.userId || state.currentUser?.id;
          if (!postId || typeof optionIndex !== 'number' || !userId || state.session?.isGuest) {
            return state;
          }
          const postPollMap = { ...(state.pollVotes?.[postId] || {}) };
          const prevIdx = postPollMap[userId];
          if (prevIdx === optionIndex) return state; // Prevent duplicate vote on same option

          postPollMap[userId] = optionIndex;

          const updatedPosts = (state.posts || []).map((p) => {
            if (p.id !== postId || !p.poll || !Array.isArray(p.poll.options)) return p;
            const nextOptions = p.poll.options.map((opt, idx) => {
              let votes = typeof opt.votes === 'number' ? opt.votes : 0;
              if (prevIdx === idx) votes = Math.max(0, votes - 1);
              if (optionIndex === idx) votes += 1;
              return { ...opt, votes };
            });
            return {
              ...p,
              poll: {
                ...p.poll,
                options: nextOptions,
              },
            };
          });

          return {
            posts: updatedPosts,
            pollVotes: {
              ...(state.pollVotes || {}),
              [postId]: postPollMap,
            },
          };
        }),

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
        set((state) => {
          const alreadyViewed = Boolean(state.viewedStoryIds?.[storyId]);
          const nextGroups = (state.storyGroups || []).map((group) => {
            if (!group || !Array.isArray(group.stories)) return group;
            const hasTarget = group.stories.some((s) => s.id === storyId);
            if (!hasTarget) return group;
            const isOwnGroup = Boolean(group.isCurrentUser);
            return {
              ...group,
              stories: group.stories.map((s) => {
                if (s.id !== storyId) return s;
                // Keep view count accurate, but NEVER add or expose currentUser in another user's viewers list
                const sanitizedViewers = filterStoryViewers(
                  s.viewers,
                  state.currentUser,
                  isOwnGroup
                );
                const baseCount =
                  typeof s.viewsCount === 'number' ? s.viewsCount : sanitizedViewers.length;
                return {
                  ...s,
                  viewers: sanitizedViewers,
                  viewsCount: !alreadyViewed && !isOwnGroup ? baseCount + 1 : baseCount,
                };
              }),
            };
          });
          return {
            viewedStoryIds: { ...(state.viewedStoryIds || {}), [storyId]: true },
            storyGroups: nextGroups,
          };
        }),

      sendChatMessage: (chatId, message) =>
        set((state) => {
          const existingChats = state.chats || [];
          const activityAt =
            typeof message?.createdAt === 'number'
              ? message.createdAt
              : typeof message?.timestamp === 'number'
                ? message.timestamp
                : Date.now();
          let updated = false;

          const nextChats = existingChats.map((chat) => {
            if (chat.id !== chatId) return chat;
            const existingMessages = chat.messages || [];
            if (message?.id && existingMessages.some((m) => m.id === message.id)) {
              return chat;
            }
            updated = true;
            const previewText =
              message.text?.trim() ||
              (message.sharedPost
                ? `Shared ${message.sharedPost.authorName || 'a'}'s hubb`
                : 'Sent media');
            const normalizedMsg = {
              ...message,
              createdAt: activityAt,
            };
            const isIncoming = Boolean(message?.sender && message.sender !== 'user');
            return {
              ...chat,
              time: message.time,
              lastActivityAt: activityAt,
              lastMessage: previewText,
              unreadCount: isIncoming ? (chat.unreadCount || 0) + 1 : chat.unreadCount || 0,
              messages: [...existingMessages, normalizedMsg],
            };
          });

          if (!updated) return state;
          return {
            chats: sortChatsByRecent(nextChats),
          };
        }),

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
          const withTs = {
            ...groupChat,
            lastActivityAt:
              typeof groupChat.lastActivityAt === 'number'
                ? groupChat.lastActivityAt
                : Date.now(),
          };
          return {
            chats: sortChatsByRecent([withTs, ...existing]),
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
        set((state) => {
          const wasJoined = Boolean(state.joinedBubbles?.[communityName]);
          const nextJoined = !wasJoined;
          const community = (state.bubbles || []).find((b) => b.name === communityName);
          const cu = state.currentUser;
          const nextBubbleMembers = { ...(state.bubbleMembers || {}) };

          if (community?.id && cu?.name) {
            const existing = Array.isArray(nextBubbleMembers[community.id])
              ? nextBubbleMembers[community.id]
              : [];
            const cuIdLower = (cu.id || '').toLowerCase();
            const cuNameLower = cu.name.toLowerCase();
            if (nextJoined) {
              const alreadyIn = existing.some(
                (m) =>
                  (cuIdLower && (m.id || '').toLowerCase() === cuIdLower) ||
                  (m.name || '').toLowerCase() === cuNameLower
              );
              if (!alreadyIn) {
                nextBubbleMembers[community.id] = [
                  {
                    id: cu.id,
                    name: cu.name,
                    handle: cu.handle,
                    avatar: cu.avatarUrl || '',
                    joinedAt: Date.now(),
                  },
                  ...existing,
                ];
              }
            } else {
              nextBubbleMembers[community.id] = existing.filter(
                (m) =>
                  !(
                    (cuIdLower && (m.id || '').toLowerCase() === cuIdLower) ||
                    (m.name || '').toLowerCase() === cuNameLower
                  )
              );
            }
          }

          return {
            joinedBubbles: {
              ...(state.joinedBubbles || {}),
              [communityName]: nextJoined,
            },
            bubbleMembers: nextBubbleMembers,
          };
        }),

      addBubbleCommunity: (community) =>
        set((state) => {
          const existing = state.bubbles || [];
          if (!community?.id || existing.some((b) => b.id === community.id)) {
            return state;
          }
          const cu = state.currentUser;
          const enriched = {
            ...community,
            creatorId: community.creatorId || cu?.id || '',
            creatorName: community.creatorName || cu?.name || '',
            isPrivate: Boolean(community.isPrivate),
          };
          const nextBubbleMembers = { ...(state.bubbleMembers || {}) };
          if (cu?.name) {
            nextBubbleMembers[enriched.id] = [
              {
                id: cu.id,
                name: cu.name,
                handle: cu.handle,
                avatar: cu.avatarUrl || '',
                role: 'creator',
                joinedAt: Date.now(),
              },
            ];
          }
          return {
            bubbles: [enriched, ...existing],
            joinedBubbles: { ...(state.joinedBubbles || {}), [enriched.name]: true },
            bubbleMembers: nextBubbleMembers,
          };
        }),

      addBubblePost: (post) =>
        set((state) => {
          const existing = state.bubblePosts || [];
          if (!post?.id || existing.some((p) => p.id === post.id)) {
            return state;
          }
          const cu = state.currentUser;
          const normalized = {
            ...post,
            authorId: post.authorId || cu?.id || '',
            authorName: cu?.name || post.authorName || 'You',
            authorHandle: cu?.handle || post.authorHandle || '@you',
            authorAvatar: cu?.avatarUrl || post.authorAvatar || '',
            upvotes: typeof post.upvotes === 'number' ? post.upvotes : 0,
            downvotes: typeof post.downvotes === 'number' ? post.downvotes : 0,
            forVotes: typeof post.forVotes === 'number' ? post.forVotes : 0,
            againstVotes: typeof post.againstVotes === 'number' ? post.againstVotes : 0,
            comments: Array.isArray(post.comments) ? post.comments : [],
            createdAt: post.createdAt || Date.now(),
          };
          return {
            bubblePosts: [normalized, ...existing],
          };
        }),

      voteBubbleCommunity: (bubbleId, side) =>
        set((state) => {
          if (!bubbleId || (side !== 'for' && side !== 'against')) return state;
          const userId = state.session?.userId || state.currentUser?.id;
          if (!userId || state.session?.isGuest) return state;

          const existingForBubble = { ...(state.bubbleVotes?.[bubbleId] || {}) };
          const currentVote = existingForBubble[userId];

          if (currentVote?.side === side) {
            // Clicking the active option removes the user's vote
            delete existingForBubble[userId];
          } else {
            // Single active vote per userId per bubble (creates or switches vote)
            existingForBubble[userId] = {
              userId,
              name: state.currentUser?.name || state.session?.fullName || 'User',
              handle: state.currentUser?.handle || state.session?.username || '@user',
              avatar: state.currentUser?.avatarUrl || '',
              side,
              votedAt: Date.now(),
            };
          }

          return {
            bubbleVotes: {
              ...(state.bubbleVotes || {}),
              [bubbleId]: existingForBubble,
            },
          };
        }),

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

      createBubbleGroupChat: (groupChat) => {
        const existing = get().bubbleGroupChats || [];
        const cleanName = (groupChat?.name || '').trim();
        if (!groupChat?.id || !cleanName) return { ok: false, error: 'Group name is required' };
        if (
          existing.some(
            (g) =>
              g.id === groupChat.id ||
              (g.name || '').trim().toLowerCase() === cleanName.toLowerCase()
          )
        ) {
          return { ok: false, duplicate: true, error: 'A Bubble group chat with this name already exists' };
        }
        const cu = get().currentUser;
        const now = Date.now();
        const creatorMember = cu?.name
          ? {
              id: cu.id || 'usr_current',
              name: cu.name,
              handle: cu.handle || '@you',
              avatar: cu.avatarUrl || '',
              role: 'creator',
              isOnline: true,
            }
          : null;

        const memberMap = new Map();
        if (creatorMember) {
          memberMap.set((creatorMember.id || creatorMember.name).toLowerCase(), creatorMember);
        }
        (Array.isArray(groupChat.members) ? groupChat.members : []).forEach((m) => {
          const key = (m?.id || m?.name || '').toLowerCase();
          if (key && !memberMap.has(key)) {
            memberMap.set(key, {
              id: m.id || `usr_${key.replace(/[^a-z0-9]+/g, '_')}`,
              name: m.name || 'Member',
              handle: m.handle || `@${key.replace(/[^a-z0-9]+/g, '')}`,
              avatar: m.avatar || '',
              role: m.role || 'member',
              isOnline: Boolean(m.isOnline),
            });
          }
        });

        const newGroup = {
          id: groupChat.id,
          name: cleanName,
          communityId: groupChat.communityId || '',
          communityName: groupChat.communityName || '',
          avatar: groupChat.avatar || '',
          creatorId: cu?.id || '',
          creatorName: cu?.name || 'You',
          members: Array.from(memberMap.values()),
          messages: [],
          lastMessage: 'Group created',
          lastSenderName: cu?.name || 'You',
          time: 'Just now',
          lastActivityAt: now,
          unreadCount: 0,
          createdAt: now,
        };

        set((state) => ({
          bubbleGroupChats: sortChatsByRecent([newGroup, ...(state.bubbleGroupChats || [])]),
        }));
        return { ok: true, group: newGroup };
      },

      sendBubbleGroupMessage: (groupId, message) =>
        set((state) => {
          const existingGroups = state.bubbleGroupChats || [];
          const activityAt =
            typeof message?.createdAt === 'number' ? message.createdAt : Date.now();
          let updated = false;

          const nextGroups = existingGroups.map((group) => {
            if (group.id !== groupId) return group;
            const existingMsgs = group.messages || [];
            if (message?.id && existingMsgs.some((m) => m.id === message.id)) {
              return group;
            }
            updated = true;
            const previewText =
              message.text?.trim() ||
              (message.sticker
                ? message.sticker.label || 'Sticker'
                : message.mediaUri
                  ? message.isVideo
                    ? 'Video'
                    : 'Photo'
                  : 'Message');
            const isIncoming = Boolean(message?.sender && message.sender !== 'user');
            return {
              ...group,
              time: message.time,
              lastActivityAt: activityAt,
              lastMessage: previewText,
              lastSenderName: message.senderName || (isIncoming ? 'Member' : 'You'),
              unreadCount: isIncoming ? (group.unreadCount || 0) + 1 : group.unreadCount || 0,
              messages: [...existingMsgs, { ...message, createdAt: activityAt }],
            };
          });

          if (!updated) return state;
          return {
            bubbleGroupChats: sortChatsByRecent(nextGroups),
          };
        }),

      markBubbleGroupRead: (groupId) =>
        set((state) => ({
          bubbleGroupChats: (state.bubbleGroupChats || []).map((g) =>
            g.id === groupId ? { ...g, unreadCount: 0 } : g
          ),
        })),

      addBubbleGroupMember: (groupId, member) =>
        set((state) => ({
          bubbleGroupChats: (state.bubbleGroupChats || []).map((g) => {
            if (g.id !== groupId) return g;
            const existingMembers = g.members || [];
            const key = (member?.id || member?.name || '').toLowerCase();
            if (
              !key ||
              existingMembers.some(
                (m) =>
                  (m.id || '').toLowerCase() === key || (m.name || '').toLowerCase() === key
              )
            ) {
              return g;
            }
            return {
              ...g,
              members: [
                ...existingMembers,
                {
                  id: member.id || `usr_${key.replace(/[^a-z0-9]+/g, '_')}`,
                  name: member.name || 'Member',
                  handle: member.handle || `@${key.replace(/[^a-z0-9]+/g, '')}`,
                  avatar: member.avatar || '',
                  role: 'member',
                  isOnline: Boolean(member.isOnline),
                },
              ],
            };
          }),
        })),

      removeBubbleGroupMember: (groupId, memberId) =>
        set((state) => ({
          bubbleGroupChats: (state.bubbleGroupChats || []).map((g) => {
            if (g.id !== groupId) return g;
            return {
              ...g,
              members: (g.members || []).filter(
                (m) => m.id !== memberId || m.role === 'creator'
              ),
            };
          }),
        })),

      toggleLikeClip: (clipId) =>
        set((state) => {
          if (!clipId) return state;
          const userId = state.currentUser?.id || state.currentUser?.handle || 'current_user';
          const target = (state.hubclips || []).find((c) => c.id === clipId);
          if (!target) return state;
          const prevLikedBy = Array.isArray(target.likedBy) ? target.likedBy : [];
          const isLiked = Boolean(state.likedClips?.[clipId]) || prevLikedBy.includes(userId);
          const nextLikedClips = { ...(state.likedClips || {}) };
          if (isLiked) {
            delete nextLikedClips[clipId];
          } else {
            nextLikedClips[clipId] = true;
          }
          const nextLikedBy = isLiked
            ? prevLikedBy.filter((uid) => uid !== userId)
            : [...new Set([...prevLikedBy, userId])];
          const delta = isLiked ? -1 : 1;
          return {
            likedClips: nextLikedClips,
            hubclips: (state.hubclips || []).map((c) =>
              c.id === clipId
                ? {
                    ...c,
                    likedBy: nextLikedBy,
                    likesCount: Math.max(nextLikedBy.length, (c.likesCount || 0) + delta),
                  }
                : c
            ),
          };
        }),

      likeClipOnce: (clipId) =>
        set((state) => {
          if (!clipId) return state;
          const userId = state.currentUser?.id || state.currentUser?.handle || 'current_user';
          const target = (state.hubclips || []).find((c) => c.id === clipId);
          if (!target) return state;
          const prevLikedBy = Array.isArray(target.likedBy) ? target.likedBy : [];
          if (state.likedClips?.[clipId] || prevLikedBy.includes(userId)) return state;
          const nextLikedBy = [...new Set([...prevLikedBy, userId])];
          return {
            likedClips: { ...(state.likedClips || {}), [clipId]: true },
            hubclips: (state.hubclips || []).map((c) =>
              c.id === clipId
                ? {
                    ...c,
                    likedBy: nextLikedBy,
                    likesCount: Math.max(nextLikedBy.length, (c.likesCount || 0) + 1),
                  }
                : c
            ),
          };
        }),

      toggleSaveClip: (clipId) =>
        set((state) => {
          const isSaved = Boolean(state.savedClipIds?.[clipId]);
          const nextSaved = { ...(state.savedClipIds || {}) };
          if (isSaved) {
            delete nextSaved[clipId];
          } else {
            nextSaved[clipId] = true;
          }
          return {
            savedClipIds: nextSaved,
          };
        }),

      addClipComment: (clipId, comment) =>
        set((state) => ({
          hubclips: (state.hubclips || []).map((c) => {
            if (c.id !== clipId) return c;
            const existing = c.comments || [];
            if (comment?.id && existing.some((cm) => cm.id === comment.id)) {
              return c;
            }
            const nextComments = [comment, ...existing];
            return {
              ...c,
              commentsCount: nextComments.length,
              comments: nextComments,
            };
          }),
        })),

      deleteClipComment: (clipId, commentId) =>
        set((state) => ({
          hubclips: (state.hubclips || []).map((c) => {
            if (c.id !== clipId) return c;
            const nextComments = (c.comments || []).filter(
              (cm) => cm.id !== commentId && cm.parentCommentId !== commentId
            );
            return {
              ...c,
              commentsCount: nextComments.length,
              comments: nextComments,
            };
          }),
        })),

      incrementClipShare: (clipId, shareEventId = null) =>
        set((state) => {
          if (!clipId) return state;
          const processed = state._processedShareIds || {};
          if (shareEventId && processed[shareEventId]) return state;
          const nextProcessed = shareEventId ? { ...processed, [shareEventId]: true } : processed;
          return {
            _processedShareIds: nextProcessed,
            hubclips: (state.hubclips || []).map((c) =>
              c.id === clipId
                ? { ...c, sharesCount: Math.max(0, (c.sharesCount || 0) + 1) }
                : c
            ),
          };
        }),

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

      reportPost: ({ reporterId, postId, postOwnerId, reason, description = '' }) => {
        const cleanReporterId = String(reporterId || '').trim();
        const cleanPostId = String(postId || '').trim();
        const cleanReason = String(reason || '').trim();
        if (!cleanReporterId || !cleanPostId || !cleanReason) {
          return { ok: false, error: 'Missing required report fields' };
        }

        const existingReports = get().postReports || [];
        const alreadyReported = existingReports.some(
          (r) => r.reporterId === cleanReporterId && r.postId === cleanPostId
        );
        if (alreadyReported) {
          return { ok: false, duplicate: true };
        }

        const now = Date.now();
        const report = {
          id: `report_${now}_${Math.random().toString(36).slice(2, 6)}`,
          reporterId: cleanReporterId,
          postId: cleanPostId,
          postOwnerId: String(postOwnerId || '').trim(),
          reason: cleanReason,
          description: typeof description === 'string' ? description.trim() : '',
          status: 'pending_review',
          createdAt: now,
          timestamp: new Date(now).toISOString(),
        };

        set((state) => ({
          postReports: [report, ...(state.postReports || [])],
        }));

        return { ok: true, report };
      },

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
      name: 'hi-hubble-web-store-v4',
      version: 4,
      merge: mergePersistedState,
      partialize: (state) => ({
        themeMode: state.themeMode,
        session: state.session,
        currentUser: state.currentUser,
        settings: state.settings,
        posts: state.posts,
        hubclips: state.hubclips,
        storyGroups: state.storyGroups,
        viewedStoryIds: state.viewedStoryIds,
        chats: state.chats,
        bubbles: state.bubbles,
        bubblePosts: state.bubblePosts,
        bubbleMembers: state.bubbleMembers,
        bubbleGroupChats: state.bubbleGroupChats,
        bubbleVotes: state.bubbleVotes,
        pollVotes: state.pollVotes,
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
        savedPostTimestamps: state.savedPostTimestamps,
        hiddenPostIds: state.hiddenPostIds,
        followedAuthors: state.followedAuthors,
        userDirectory: state.userDirectory,
        hubbedByUsers: state.hubbedByUsers,
        blockedUsers: state.blockedUsers,
        restrictedUsers: state.restrictedUsers,
        postReports: state.postReports,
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
