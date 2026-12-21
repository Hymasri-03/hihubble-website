import { PROFILE_AVATARS } from './avatars';

const CURRENT_USER_MEMBER = {
  id: 'me',
  name: 'You',
  avatar: PROFILE_AVATARS.hymasri,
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
        avatar: PROFILE_AVATARS.alex,
        isOnline: true,
      },
      {
        id: 'c4',
        name: 'Jamie Sun',
        avatar: PROFILE_AVATARS.jamie,
        isOnline: false,
      },
      {
        id: 'c5',
        name: 'Sarah Chen',
        avatar: PROFILE_AVATARS.sarah,
        isOnline: true,
      },
    ],
    messages: [
      {
        id: 'gm1',
        sender: 'other',
        senderName: 'Sarah Chen',
        senderAvatar: PROFILE_AVATARS.sarah,
        text: 'Hey team! Just uploaded the new story teasers ✨',
        time: '11:10 am',
      },
      {
        id: 'gm2',
        sender: 'user',
        senderName: 'You',
        text: 'Looks awesome! Joining the music room right after.',
        time: '11:15 am',
        read: true,
      },
      {
        id: 'gm3',
        sender: 'other',
        senderName: 'Alex Rivers',
        senderAvatar: PROFILE_AVATARS.alex,
        text: 'Ready for tonight’s livestream drop? 🚀',
        time: '11:24 am',
      },
    ],
  },
  {
    id: 'g2',
    name: 'Late Night Music Crew',
    shortName: 'Late Night Mu...',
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
        avatar: PROFILE_AVATARS.anjali,
        isOnline: false,
      },
      {
        id: 'c3',
        name: 'Alex Rivers',
        avatar: PROFILE_AVATARS.alex,
        isOnline: true,
      },
      {
        id: 'c6',
        name: 'Marcus',
        avatar: PROFILE_AVATARS.marcus,
        isOnline: true,
      },
    ],
    messages: [
      {
        id: 'gm4',
        sender: 'other',
        senderName: 'Musireddy Anjali',
        senderAvatar: PROFILE_AVATARS.anjali,
        text: 'Midnight Chai is on repeat right now 💜',
        time: '10:35 am',
      },
      {
        id: 'gm5',
        sender: 'other',
        senderName: 'Marcus',
        senderAvatar: PROFILE_AVATARS.marcus,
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
    avatar: PROFILE_AVATARS.alex,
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
