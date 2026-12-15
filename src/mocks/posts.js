export const MOCK_MOODS = [
  { id: 'trending', label: '# trending', isSpecial: true, color: '#6845FB', tags: [] },
  {
    id: 'happy',
    label: '😄 Happy',
    color: '#F59E0B',
    tags: ['#NatureVibe', '#Hubbing', '#Sunset', '#offsite'],
  },
  {
    id: 'chill',
    label: '😎 Chill',
    color: '#0EA5E9',
    tags: ['#Tokyo', '#NightWalk', '#RainVibes', '#weekendvibes'],
  },
  {
    id: 'hype',
    label: '🔥 Hype',
    color: '#EF4444',
    tags: ['#reactnative', '#hubble', '#trending'],
  },
  { id: 'love', label: '💖 Love', color: '#8B5CF6', tags: ['#CoffeeArt', '#Aesthetic'] },
  {
    id: 'calm',
    label: '🌙 Calm',
    color: '#8B5CF6',
    tags: ['#MotionDesign', '#3D', '#CreativeHub', '#nature'],
  },
];

export const MOCK_POSTS = [
  {
    id: 'post-1',
    authorName: 'Alex Rivers',
    handle: '@alex_rivers',
    authorAvatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    timeAgo: '10:30 AM',
    caption: 'The view from our team offsite was incredible! 🏔️',
    mediaUri:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80',
    isVideo: false,
    allowComments: true,
    isTrendingBuzz: true,
    likesCount: 12400,
    buzzesCount: 3100,
    commentsCount: 342,
    sharesCount: 1200,
    bookmarksCount: 980,
    tags: ['#offsite', '#nature', '#trending'],
    location: {
      id: 'loc_hit_1',
      name: 'Hitech City',
      subtitle: 'Hyderabad, Telangana, India',
    },
    music: {
      id: 'jam-midnight-chai',
      title: 'Midnight Chai',
      artist: 'Lofi Kitchen',
      artwork:
        'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600&auto=format&fit=crop&q=80',
      previewUrl:
        'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/98/f0/d6/98f0d67e-f8bf-762d-cac7-1c6b3b6b35dd/mzaf_4543283896248560946.plus.aac.p.m4a',
      durationSec: 150,
      clipStartSec: 20,
      clipDurationSec: 30,
    },
    comments: [
      {
        id: 'pc-1',
        authorName: 'Sarah Chen',
        authorHandle: '@sarah_c',
        authorAvatar:
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        text: 'That mountain light is unreal! ✨',
        timeAgo: '18m ago',
        likes: 24,
      },
      {
        id: 'pc-2',
        authorName: 'Jamie Sun',
        authorHandle: '@jamie_codes',
        authorAvatar:
          'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
        text: 'Best offsite spot yet 🏔️🚀',
        timeAgo: '11m ago',
        likes: 15,
      },
    ],
  },
  {
    id: 'post-2',
    authorName: 'Jamie Sun',
    handle: '@jamie_codes',
    authorAvatar:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    timeAgo: 'Yesterday at 8:45 PM',
    caption: 'Live coding session with the team 🚀',
    mediaUri:
      'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=800&auto=format&fit=crop&q=80',
    isVideo: true,
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    allowDownload: true,
    allowComments: true,
    isTrendingBuzz: true,
    likesCount: 8200,
    buzzesCount: 2400,
    commentsCount: 268,
    sharesCount: 980,
    bookmarksCount: 980,
    tags: ['#reactnative', '#hubble', '#trending'],
    comments: [
      {
        id: 'pc-3',
        authorName: 'Alex Rivers',
        authorHandle: '@alex_rivers',
        authorAvatar:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        text: 'Clean setup! Drop the keyboard spec 👀',
        timeAgo: '2h ago',
        likes: 31,
      },
    ],
  },
  {
    id: 'post-3',
    authorName: 'Sarah Chen',
    handle: '@sarah_c',
    authorAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    timeAgo: '2h ago',
    caption: 'Matcha latte art & sunny weekend vibes ☕✨ #weekendvibes',
    mediaUri:
      'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&auto=format&fit=crop&q=80',
    isVideo: false,
    allowComments: true,
    isTrendingBuzz: false,
    likesCount: 4600,
    buzzesCount: 812,
    commentsCount: 119,
    sharesCount: 410,
    bookmarksCount: 520,
    tags: ['#weekendvibes', '#hubble', '#CoffeeArt'],
    location: {
      id: 'loc_ban_1',
      name: 'Banjara Hills',
      subtitle: 'Hyderabad, Telangana, India',
    },
    comments: [],
  },
  {
    id: 'post-4',
    authorName: 'Maya Patel',
    handle: '@maya_travels',
    authorAvatar:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    timeAgo: '4h ago',
    caption: 'Neon reflections after midnight rain in Tokyo 🌧️🗼 #trending',
    mediaUri:
      'https://images.unsplash.com/photo-1514565131-fce0801e5785?w=800&auto=format&fit=crop&q=80',
    isVideo: true,
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    allowDownload: false,
    allowComments: true,
    isTrendingBuzz: true,
    likesCount: 19800,
    buzzesCount: 5400,
    commentsCount: 504,
    sharesCount: 2700,
    bookmarksCount: 1900,
    tags: ['#trending', '#Tokyo', '#RainVibes', '#hubble'],
    comments: [],
  },
];
