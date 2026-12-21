import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';
import { MUSIC_SESSION_COVER_PRESETS, MUSIC_SESSION_GENRES } from '@/mocks/musicSessions';
import { chatService } from './chatService';

export const musicSessionService = {
  async getSessions(filters = {}) {
    await simulateNetworkDelay(240, 360);
    const { musicSessions = [] } = useAppStore.getState();
    const { query = '', genre = 'All', status = 'all' } = filters;
    const normalized = query.trim().toLowerCase();

    return musicSessions.filter((session) => {
      if (status === 'live' && session.status !== 'live') return false;
      if (status === 'upcoming' && session.status !== 'upcoming') return false;
      if (genre !== 'All' && session.genre !== genre) return false;
      if (!normalized) return true;
      return (
        session.title.toLowerCase().includes(normalized) ||
        session.host.toLowerCase().includes(normalized) ||
        session.genre.toLowerCase().includes(normalized) ||
        (session.description || '').toLowerCase().includes(normalized)
      );
    });
  },

  async getMeta() {
    return {
      genres: MUSIC_SESSION_GENRES,
      coverPresets: MUSIC_SESSION_COVER_PRESETS,
    };
  },

  async createSession({ title, genre, description, coverUrl, trackId, invitedPeople = [] }) {
    await simulateNetworkDelay(260, 380);
    const state = useAppStore.getState();
    const currentUser = state.currentUser;
    const songs = state.songs || [];
    const chosenTrack = songs.find((s) => s.id === trackId) || songs[0];

    const cleanTitle = title?.trim();
    if (!cleanTitle) {
      throw new Error('Music session title is required.');
    }

    const queueIds = [
      ...(chosenTrack ? [chosenTrack.id] : []),
      ...songs.filter((s) => s.id !== chosenTrack?.id).slice(0, 4).map((s) => s.id),
    ];

    const newSession = {
      id: `msess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      host: currentUser?.name || 'Hubber Host',
      hostHandle: currentUser?.handle || '@hubber',
      hostAvatar: currentUser?.avatarUrl || '',
      status: 'live',
      genre: genre || chosenTrack?.genre || 'Lo-Fi',
      coverUrl: coverUrl || chosenTrack?.artwork || MUSIC_SESSION_COVER_PRESETS[0],
      date: 'Live Now',
      time: 'Listening Together · Synced Audio',
      description:
        description?.trim() ||
        'Virtual music session hosted live in HiHubble Jam. Listen together in real time.',
      activeTrackId: chosenTrack?.id || '',
      queueIds,
      listenersCount: 1 + invitedPeople.length,
      isUserCreated: true,
    };

    state.addMusicSession(newSession);

    if (invitedPeople.length > 0) {
      await this.inviteParticipants(newSession.id, invitedPeople, { role: 'listener' });
    }

    return newSession;
  },

  async setActiveTrack(sessionId, trackId) {
    useAppStore.getState().updateMusicSessionTrack(sessionId, trackId);
    return true;
  },

  async inviteParticipants(sessionId, people = [], accessOptions = {}) {
    const state = useAppStore.getState();
    const sessionItem = (state.musicSessions || []).find((s) => s.id === sessionId);
    if (!sessionItem) {
      throw new Error('Music session not found.');
    }

    const existing = state.musicSessionParticipants?.[sessionId] || [];
    const existingKeys = new Set(
      existing.map((p) => (p.handle || p.name || '').toLowerCase())
    );

    const role = accessOptions.role || 'listener';
    const defaultPerms =
      role === 'co-host'
        ? { canChat: true, canSpeak: true, canInvite: true }
        : role === 'restricted'
          ? { canChat: false, canSpeak: false, canInvite: false }
          : { canChat: true, canSpeak: false, canInvite: false };

    const newEntries = people
      .filter((person) => {
        const key = (person?.handle || person?.name || '').toLowerCase();
        return Boolean(key) && !existingKeys.has(key);
      })
      .map((person) => ({
        id: `mpart_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: person.name,
        handle: person.handle || `@${person.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
        avatar: person.avatar || '',
        chatId: person.chatId || null,
        status: 'accepted',
        role,
        permissions: { ...defaultPerms, ...(accessOptions.permissions || {}) },
        invitedAt: new Date().toISOString(),
      }));

    if (newEntries.length === 0) {
      return [];
    }

    state.addMusicSessionParticipants(sessionId, newEntries);

    const invitedNames = newEntries.map((p) => p.name).join(', ');
    state.addNotification({
      id: `notif_music_invite_${Date.now()}`,
      username: 'HiHubble Jam',
      displayName: sessionItem.host,
      actionText: `Added ${invitedNames} to virtual music session "${sessionItem.title}".`,
      timeAgo: 'Just now',
      avatar: sessionItem.coverUrl,
      isUnread: true,
      type: 'concert_upcoming',
    });

    const currentUser = state.currentUser;
    const inviteText = `🎧 Join our live Music Session "${sessionItem.title}" in HiHubble Jam — listening together in real time!`;

    newEntries
      .filter((entry) => Boolean(entry.chatId))
      .forEach((entry) => {
        chatService
          .sendMessage(entry.chatId, {
            id: `msg_msess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            sender: 'user',
            senderName: currentUser?.name || 'You',
            text: inviteText,
            mediaUri: sessionItem.coverUrl,
            isVideo: false,
            time: new Date()
              .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
              .toLowerCase(),
            read: true,
          })
          .catch(() => {});
      });

    return newEntries;
  },

  async updateParticipantPermissions(sessionId, participantId, patch) {
    useAppStore
      .getState()
      .updateMusicSessionParticipantPermissions(sessionId, participantId, patch);
    return true;
  },

  async removeParticipant(sessionId, participantId) {
    useAppStore.getState().removeMusicSessionParticipant(sessionId, participantId);
    return true;
  },
};
