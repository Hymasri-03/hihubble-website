import { PROFILE_AVATARS } from './avatars';
import { MOCK_SONGS } from './songs';

export const MUSIC_SESSION_GENRES = [
  'All',
  'Lo-Fi',
  'Pop',
  'Chill',
  'Synthwave',
  'Acoustic',
];

export const MUSIC_SESSION_COVER_PRESETS = [
  'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=900&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=900&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=900&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1506157786151-b8491531f063?w=900&auto=format&fit=crop&q=80',
];

export const MOCK_MUSIC_SESSIONS = [
  {
    id: 'msess-late-night-lofi',
    title: 'Late Night Lo-Fi Listening Party',
    host: 'Alex Rivers',
    hostHandle: '@alexrivers',
    hostAvatar: PROFILE_AVATARS.alex,
    status: 'live',
    genre: 'Lo-Fi',
    coverUrl:
      'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=900&auto=format&fit=crop&q=80',
    date: 'Live Now',
    time: 'Listening Together · Synced Audio',
    description:
      'Chill lo-fi beats and midnight chai grooves synced in real time. Join the virtual music session with your Hubbers, chat, and control playback together.',
    activeTrackId: MOCK_SONGS[0].id,
    queueIds: [MOCK_SONGS[0].id, MOCK_SONGS[1].id, MOCK_SONGS[2].id, MOCK_SONGS[6].id],
    listenersCount: 42,
  },
  {
    id: 'msess-synthwave-orbit',
    title: 'Synthwave Highway Shared Session',
    host: 'Jamie Sun',
    hostHandle: '@jamiesun',
    hostAvatar: PROFILE_AVATARS.jamie,
    status: 'live',
    genre: 'Synthwave',
    coverUrl:
      'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=900&auto=format&fit=crop&q=80',
    date: 'Live Now',
    time: 'Listening Together · Synced Audio',
    description:
      'Neon synthwave and retro cosmic instrumentals streamed in real time. Turn on your camera or keep it audio-only while vibing with friends.',
    activeTrackId: MOCK_SONGS[5].id,
    queueIds: [MOCK_SONGS[5].id, MOCK_SONGS[3].id, MOCK_SONGS[4].id, MOCK_SONGS[1].id],
    listenersCount: 29,
  },
  {
    id: 'msess-pop-favorites',
    title: 'Pop Anthems & Feel-Good Queue',
    host: 'Maya Patel',
    hostHandle: '@mayapatel',
    hostAvatar: PROFILE_AVATARS.maya,
    status: 'upcoming',
    genre: 'Pop',
    coverUrl:
      'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=900&auto=format&fit=crop&q=80',
    date: 'Today · 8:30 PM IST',
    time: 'Virtual Group Listening',
    description:
      'Upbeat pop hits and crowd favorites curated for group listening. Invite your Hubbers and spin tracks together live.',
    activeTrackId: MOCK_SONGS[3].id,
    queueIds: [MOCK_SONGS[3].id, MOCK_SONGS[4].id, MOCK_SONGS[5].id],
    listenersCount: 18,
  },
  {
    id: 'msess-monsoon-acoustic',
    title: 'Monsoon Acoustic & Chill Tapes',
    host: 'Elena Soundscapes',
    hostHandle: '@elenasound',
    hostAvatar: PROFILE_AVATARS.elena,
    status: 'upcoming',
    genre: 'Chill',
    coverUrl:
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=900&auto=format&fit=crop&q=80',
    date: 'Tomorrow · 7:00 PM IST',
    time: 'Virtual Group Listening',
    description:
      'Soft acoustic guitar melodies and ambient chill tracks to unwind together online with your close Hubbers.',
    activeTrackId: MOCK_SONGS[2].id,
    queueIds: [MOCK_SONGS[2].id, MOCK_SONGS[6].id, MOCK_SONGS[0].id],
    listenersCount: 15,
  },
];

export const MOCK_MUSIC_SESSION_PARTICIPANTS = {
  'msess-late-night-lofi': [
    {
      id: 'mpart_alex',
      name: 'Alex Rivers',
      handle: '@alexrivers',
      avatar: PROFILE_AVATARS.alex,
      status: 'accepted',
      role: 'co-host',
      permissions: { canChat: true, canSpeak: true, canInvite: true },
      invitedAt: '2026-12-21T09:00:00.000Z',
    },
    {
      id: 'mpart_maya',
      name: 'Maya Patel',
      handle: '@mayapatel',
      avatar: PROFILE_AVATARS.maya,
      status: 'accepted',
      role: 'listener',
      permissions: { canChat: true, canSpeak: false, canInvite: false },
      invitedAt: '2026-12-21T09:05:00.000Z',
    },
  ],
};
