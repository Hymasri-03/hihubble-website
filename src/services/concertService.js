import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';
import { VIRTUAL_CONCERT_CATEGORIES } from '@/mocks/concerts';
import { chatService } from './chatService';

function generateSlotCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'SLOT-';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function getCurrentUserId(state) {
  return state.session?.userId || state.currentUser?.id || 'usr_hymasri';
}

export const concertService = {
  async getConcerts(filters = {}) {
    await simulateNetworkDelay(280, 420);
    const { concerts = [] } = useAppStore.getState();
    const { query = '', category = 'All Categories', status = 'all' } = filters;
    const normalized = query.trim().toLowerCase();

    return concerts.filter((concert) => {
      if (status === 'live' && concert.status !== 'live') return false;
      if (status === 'upcoming' && concert.status !== 'upcoming') return false;
      if (category !== 'All Categories' && concert.category !== category) return false;
      if (!normalized) return true;
      return (
        concert.title.toLowerCase().includes(normalized) ||
        concert.artist.toLowerCase().includes(normalized) ||
        concert.category.toLowerCase().includes(normalized) ||
        (concert.description || '').toLowerCase().includes(normalized)
      );
    });
  },

  async getFilterOptions() {
    return {
      categories: VIRTUAL_CONCERT_CATEGORIES,
    };
  },

  /**
   * Reserves 1 free virtual concert slot for the current user.
   * Strictly prevents duplicate active bookings by the same user for the same concert.
   */
  async bookSlot(concertId) {
    await simulateNetworkDelay(320, 460);
    const state = useAppStore.getState();
    const userId = getCurrentUserId(state);
    const concert = (state.concerts || []).find((c) => c.id === concertId);

    if (!concert) {
      throw new Error('Virtual concert not found.');
    }

    // Prevent duplicate booking by the same user
    const existingActive = (state.concertBookings || []).find(
      (b) =>
        b.concertId === concertId &&
        b.userId === userId &&
        b.status !== 'cancelled'
    );
    if (existingActive) {
      throw new Error('You have already booked a slot for this virtual concert.');
    }

    const totalSlots = Math.max(0, Number(concert.totalSlots) || 0);
    const bookedSlots = Math.max(0, Number(concert.bookedSlots) || 0);
    const remainingSlots = Math.max(0, totalSlots - bookedSlots);

    if (remainingSlots <= 0) {
      throw new Error('All virtual slots for this concert are currently full.');
    }

    const booking = {
      id: `vslot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      slotCode: generateSlotCode(),
      concertId: concert.id,
      userId,
      concertTitle: concert.title,
      artist: concert.artist,
      poster: concert.poster,
      date: concert.date,
      time: concert.time,
      stageName: concert.stageName || 'HiHubble Virtual Stage · Online Only',
      category: concert.category,
      bookedAt: new Date().toISOString(),
      status: concert.status === 'live' ? 'live' : 'upcoming',
    };

    const committed = state.bookConcertSlot(booking);
    if (!committed) {
      throw new Error('You have already booked a slot for this virtual concert.');
    }

    // Add immediate confirmation + pre-concert start notification
    state.addNotification({
      id: `notif_slot_${Date.now()}`,
      username: 'HiHubble Jam',
      displayName: concert.artist,
      actionText:
        concert.status === 'live'
          ? `Slot confirmed (${booking.slotCode}) for "${concert.title}" — Live now! Tap Join Concert to stream.`
          : `Slot booked (${booking.slotCode}) for "${concert.title}". We'll notify you before it starts (${concert.date}, ${concert.time}).`,
      timeAgo: 'Just now',
      avatar: concert.poster,
      isUnread: true,
      type: 'concert_booking',
      concertId: concert.id,
    });

    return booking;
  },

  async cancelSlot(bookingId) {
    await simulateNetworkDelay(280, 420);
    const state = useAppStore.getState();
    const target = (state.concertBookings || []).find((b) => b.id === bookingId);
    if (!target || target.status === 'cancelled') {
      throw new Error('Active slot booking not found.');
    }

    state.cancelConcertSlot(bookingId);
    state.addNotification({
      id: `notif_slot_cancel_${Date.now()}`,
      username: 'HiHubble Jam',
      displayName: target.artist,
      actionText: `Your virtual slot (${target.slotCode}) for "${target.concertTitle}" was cancelled.`,
      timeAgo: 'Just now',
      avatar: target.poster,
      isUnread: true,
      type: 'concert_booking',
      concertId: target.concertId,
    });
    return true;
  },

  async toggleReminder(concertId) {
    await simulateNetworkDelay(240, 360);
    const state = useAppStore.getState();
    const concert = (state.concerts || []).find((c) => c.id === concertId);
    if (!concert) {
      throw new Error('Concert not found.');
    }

    const isNowReminded = state.toggleConcertReminder(concertId);
    if (isNowReminded) {
      state.addNotification({
        id: `notif_preconcert_${Date.now()}`,
        username: concert.artistHandle || concert.artist,
        displayName: concert.artist,
        actionText: `Pre-concert alert active: "${concert.title}" (${concert.startsInText || concert.date}). You'll be notified before the virtual stage opens!`,
        timeAgo: 'Just now',
        avatar: concert.poster,
        isUnread: true,
        type: 'concert_upcoming',
        concertId: concert.id,
      });
    }
    return isNowReminded;
  },

  /**
   * Sends a pre-concert "starting soon" notification if one hasn't already been
   * sent for the given concert in the user's notifications.
   */
  sendPreConcertAlert(concertId) {
    const state = useAppStore.getState();
    const concert = (state.concerts || []).find((c) => c.id === concertId);
    if (!concert) return false;

    const alreadySent = (state.notifications || []).some(
      (n) => n.type === 'concert_starting_soon' && n.concertId === concertId
    );
    if (alreadySent) return false;

    state.addNotification({
      id: `notif_starting_${concertId}_${Date.now()}`,
      username: concert.artistHandle || 'HiHubble Jam',
      displayName: concert.artist,
      actionText: `Starting soon (${concert.startsInText || '15 mins'}): "${concert.title}" by ${concert.artist}. Head to Jam and tap Join Concert!`,
      timeAgo: 'Just now',
      avatar: concert.poster,
      isUnread: true,
      type: 'concert_starting_soon',
      concertId: concert.id,
    });
    return true;
  },

  async shareConcertWithHubber({ concert, recipientName, chatId }) {
    const state = useAppStore.getState();
    const currentUser = state.currentUser;
    const remaining = Math.max(0, (concert.totalSlots || 0) - (concert.bookedSlots || 0));
    const shareText = `🎵 Join me at the Virtual Concert "${concert.title}" by ${concert.artist} (${concert.date} · ${concert.time})! ${remaining} online slots left in HiHubble Jam.`;

    if (chatId) {
      await chatService.sendMessage(chatId, {
        id: `msg_vconcert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sender: 'user',
        senderName: currentUser?.name || 'You',
        text: shareText,
        mediaUri: concert.poster,
        isVideo: false,
        time: new Date()
          .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
          .toLowerCase(),
        read: true,
      });
    } else {
      await simulateNetworkDelay(260, 380);
    }

    state.incrementConcertShare(concert.id);
    return { sharedWith: recipientName, shareText };
  },

  async toggleSaveConcert(concertId) {
    await simulateNetworkDelay(150, 240);
    return useAppStore.getState().toggleSaveConcert(concertId);
  },

  async inviteParticipants(concertId, people = [], accessOptions = {}) {
    const state = useAppStore.getState();
    const concert = (state.concerts || []).find((c) => c.id === concertId);
    if (!concert) {
      throw new Error('Virtual concert not found.');
    }

    const existing = state.concertParticipants?.[concertId] || [];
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
        id: `part_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: person.name,
        handle: person.handle || `@${person.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
        avatar: person.avatar || '',
        chatId: person.chatId || null,
        status: 'invited',
        role,
        permissions: { ...defaultPerms, ...(accessOptions.permissions || {}) },
        invitedAt: new Date().toISOString(),
      }));

    if (newEntries.length === 0) {
      return [];
    }

    // Commit immediately so the participant list updates instantaneously
    state.addConcertParticipants(concertId, newEntries);

    const invitedNames = newEntries.map((p) => p.name).join(', ');
    state.addNotification({
      id: `notif_invite_sent_${Date.now()}`,
      username: 'HiHubble Jam',
      displayName: concert.artist,
      actionText: `Invited ${invitedNames} to "${concert.title}".`,
      timeAgo: 'Just now',
      avatar: concert.poster,
      isUnread: true,
      type: 'concert_upcoming',
      concertId: concert.id,
    });

    // Deliver DM invite messages in background without blocking participant UI
    const currentUser = state.currentUser;
    const inviteText = `🎵 You're invited to join the Virtual Concert "${concert.title}" by ${concert.artist} (${concert.date} · ${concert.time}) in HiHubble Jam!`;

    newEntries
      .filter((entry) => Boolean(entry.chatId))
      .forEach((entry) => {
        chatService
          .sendMessage(entry.chatId, {
            id: `msg_invite_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            sender: 'user',
            senderName: currentUser?.name || 'You',
            text: inviteText,
            mediaUri: concert.poster,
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

  async updateParticipantPermissions(concertId, participantId, patch) {
    useAppStore.getState().updateConcertParticipantPermissions(concertId, participantId, patch);
    return true;
  },

  async removeParticipant(concertId, participantId) {
    useAppStore.getState().removeConcertParticipant(concertId, participantId);
    return true;
  },
};
