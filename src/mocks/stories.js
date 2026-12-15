const HOUR_MS = 60 * 60 * 1000;
const now = Date.now();

export const MOCK_STORY_GROUPS = [
  {
    id: 'alex',
    name: 'Alex Rivers',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    stories: [
      {
        id: 'alex-1',
        authorName: 'Alex Rivers',
        authorAvatar:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        mediaUri:
          'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80',
        caption: 'The view from our team offsite was incredible! 🏔️✨',
        timeAgo: '1h ago',
        createdAt: now - 1 * HOUR_MS,
        expiresAt: now + 23 * HOUR_MS,
        music: {
          id: '1445949267',
          title: 'Sunflower (Spider-Man: Into the S...',
          artist: 'Post Malone & Swae Lee',
          artwork:
            'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/4b/30/2c/4b302cb6-7a14-5464-4e97-0577e9d0be49/18UMGIM82277.rgb.jpg/600x600bb.jpg',
          previewUrl:
            'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/98/f0/d6/98f0d67e-f8bf-762d-cac7-1c6b3b6b35dd/mzaf_4543283896248560946.plus.aac.p.m4a',
        },
        location: {
          id: 'loc_hit_1',
          name: 'Hitech City',
          subtitle: 'Hyderabad, Telangana, India',
        },
      },
      {
        id: 'alex-2',
        authorName: 'Alex Rivers',
        authorAvatar:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        mediaUri:
          'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800&auto=format&fit=crop&q=80',
        caption: 'Sunset hike in the mountains 🌄',
        timeAgo: '45m ago',
        createdAt: now - 45 * 60 * 1000,
        expiresAt: now + 23 * HOUR_MS,
      },
    ],
  },
  {
    id: 'jamie',
    name: 'Jamie Sun',
    avatar:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    stories: [
      {
        id: 'jamie-1',
        authorName: 'Jamie Sun',
        authorAvatar:
          'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
        mediaUri:
          'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=800&auto=format&fit=crop&q=80',
        caption: 'Live coding session with the team 🚀💻',
        timeAgo: '3h ago',
        createdAt: now - 3 * HOUR_MS,
        expiresAt: now + 21 * HOUR_MS,
      },
    ],
  },
  {
    id: 'sarah',
    name: 'Sarah Chen',
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    stories: [
      {
        id: 'sarah-1',
        authorName: 'Sarah Chen',
        authorAvatar:
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        mediaUri:
          'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&auto=format&fit=crop&q=80',
        caption: 'Weekend vibes in the city ☕🌸',
        timeAgo: '5h ago',
        createdAt: now - 5 * HOUR_MS,
        expiresAt: now + 19 * HOUR_MS,
        music: {
          id: '1624932774',
          title: 'POP!',
          artist: 'NAYEON',
          artwork:
            'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/3f/49/ec/3f49ecb2-cb91-dd28-45b9-a31326d7e63b/738676859614_Cover.jpg/600x600bb.jpg',
          previewUrl:
            'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/cc/74/22/cc7422df-1686-77ff-d3b0-2a2eb093fd76/mzaf_17159235851286493668.plus.aac.p.m4a',
        },
        location: {
          id: 'loc_ban_1',
          name: 'Banjara Hills',
          subtitle: 'Hyderabad, Telangana, India',
        },
      },
      {
        id: 'sarah-2',
        authorName: 'Sarah Chen',
        authorAvatar:
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        mediaUri:
          'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&auto=format&fit=crop&q=80',
        caption: 'Matcha latte art at my favorite spot 🍵✨',
        timeAgo: '4h ago',
        createdAt: now - 4 * HOUR_MS,
        expiresAt: now + 20 * HOUR_MS,
      },
    ],
  },
  {
    id: 'marcus',
    name: 'Marcus',
    avatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    stories: [
      {
        id: 'marcus-1',
        authorName: 'Marcus',
        authorAvatar:
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        mediaUri:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&auto=format&fit=crop&q=80',
        caption: 'Exploring new trails today 🌲🚵',
        timeAgo: '8h ago',
        createdAt: now - 8 * HOUR_MS,
        expiresAt: now + 16 * HOUR_MS,
      },
    ],
  },
];
