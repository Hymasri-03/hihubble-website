const CURRENT_USER_MEMBER = {
  id: 'me',
  name: 'You',
  avatar:
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  isAdmin: true,
  isOnline: true,
};

export const MOCK_CHATS = [
  {
    id: 'g1',
    name: 'HiHubble Creators',
    shortName: 'HiHubble Crea...',
    isGroup: true,
    groupEmoji: '🚀',
    avatar:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=150&auto=format&fit=crop&q=80',
    status: '4 members · 3 online',
    time: '11:24 am',
    lastMessage: 'Alex Rivers: Ready for tonight’s livestream drop? 🚀',
    unreadCount: 2,
    members: [
      CURRENT_USER_MEMBER,
      {
        id: 'c3',
        name: 'Alex Rivers',
        avatar:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        isOnline: true,
      },
      {
        id: 'c4',
        name: 'Jamie Sun',
        avatar:
          'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
        isOnline: false,
      },
      {
        id: 'c5',
        name: 'Sarah Chen',
        avatar:
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        isOnline: true,
      },
    ],
    messages: [
      {
        id: 'gm1',
        sender: 'other',
        senderName: 'Sarah Chen',
        senderAvatar:
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        text: 'Hey team! Just uploaded the new story teasers ✨',
        time: '11:10 am',
      },
      {
        id: 'gm2',
        sender: 'user',
        senderName: 'You',
        text: 'Looks awesome! Joining the Jam room right after.',
        time: '11:15 am',
        read: true,
      },
      {
        id: 'gm3',
        sender: 'other',
        senderName: 'Alex Rivers',
        senderAvatar:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        text: 'Ready for tonight’s livestream drop? 🚀',
        time: '11:24 am',
      },
    ],
  },
  {
    id: 'g2',
    name: 'Late Night Jam Crew',
    shortName: 'Late Night Ja...',
    isGroup: true,
    groupEmoji: '🎵',
    avatar:
      'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=150&auto=format&fit=crop&q=80',
    status: '4 members · 2 online',
    time: '10:42 am',
    lastMessage: 'Marcus: Queueing Slow Orbit next 🎧',
    unreadCount: 1,
    members: [
      CURRENT_USER_MEMBER,
      {
        id: 'c2',
        name: 'Musireddy Anjali',
        avatar:
          'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
        isOnline: false,
      },
      {
        id: 'c3',
        name: 'Alex Rivers',
        avatar:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        isOnline: true,
      },
      {
        id: 'c6',
        name: 'Marcus',
        avatar:
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        isOnline: true,
      },
    ],
    messages: [
      {
        id: 'gm4',
        sender: 'other',
        senderName: 'Musireddy Anjali',
        senderAvatar:
          'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
        text: 'Midnight Chai is on repeat right now 💜',
        time: '10:35 am',
      },
      {
        id: 'gm5',
        sender: 'other',
        senderName: 'Marcus',
        senderAvatar:
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        text: 'Queueing Slow Orbit next 🎧',
        time: '10:42 am',
      },
    ],
  },
  {
    id: 'c1',
    name: 'VARMA',
    shortName: 'VARMA',
    isSpecialIcon: true,
    status: 'Offline',
    time: 'Yesterday',
    lastMessage: 'Start chatting...',
    unreadCount: 0,
    messages: [],
  },
  {
    id: 'c3',
    name: 'Alex Rivers',
    shortName: 'Alex Rivers',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    status: 'Online',
    time: '9:15 am',
    lastMessage: 'Loved your latest Hubclip! 🔥',
    unreadCount: 0,
    messages: [
      {
        id: 'dm1',
        sender: 'other',
        senderName: 'Alex Rivers',
        text: 'Loved your latest Hubclip! 🔥',
        time: '9:15 am',
      },
    ],
  },
];
