import { getTodayDateKey } from '@/utils/format';

export const DEFAULT_APP_SETTINGS = {
  privateHubs: false,
  hdUploads: true,
  allowRemixes: true,
  autoSaveGallery: false,
  allowComments: true,
  allowVideoDownloads: true,
  pushEnabled: true,
  likesAlerts: true,
  newFollowers: true,
  clipUpdates: false,
  messageNotifications: true,
  highContrast: false,
  largerText: false,
  reduceMotion: false,
  screenReaderOpt: false,
  dailyTimeLimitMinutes: 0,
  breakReminderMinutes: 0,
  sleepModeEnabled: false,
  sleepModeStart: '22:00',
  sleepModeEnd: '07:00',
  liveDefaultAudience: 'public',
  liveDownloadEnabled: true,
  liveDownloadPermission: 'host_only',
  liveAutoSaveReplay: true,
  liveDownloadQuality: 'HD',
};

export const MOCK_LIVE_HISTORY = [
  {
    id: 'live_sess_1',
    title: 'Creator Q&A · Building Cosmic Hubs',
    hostName: 'You',
    hostHandle: '@hymasri',
    recordedAt: 'Yesterday · 8:30 PM',
    duration: '24:15',
    viewersPeak: 312,
    heartsCount: 1280,
    audience: 'public',
    topic: 'Q&A',
    sizeLabel: '148 MB',
    thumbnailUri:
      'https://images.unsplash.com/photo-1534447677768-be9c29b29330?w=400&auto=format&fit=crop&q=80',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    isHostOwned: true,
    isDownloaded: false,
  },
  {
    id: 'live_sess_2',
    title: 'Sunset Soundcheck & Live Jam',
    hostName: 'You',
    hostHandle: '@hymasri',
    recordedAt: '3 days ago · 6:45 PM',
    duration: '18:40',
    viewersPeak: 194,
    heartsCount: 845,
    audience: 'followers',
    topic: 'Music & Jam',
    sizeLabel: '112 MB',
    thumbnailUri:
      'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400&auto=format&fit=crop&q=80',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    isHostOwned: true,
    isDownloaded: false,
  },
  {
    id: 'live_sess_3',
    title: 'Behind the Scenes · Studio Setup Tour',
    hostName: 'Alex Rivers',
    hostHandle: '@alexrivers',
    recordedAt: '5 days ago · 5:00 PM',
    duration: '31:08',
    viewersPeak: 640,
    heartsCount: 2410,
    audience: 'public',
    topic: 'Behind the Scenes',
    sizeLabel: '205 MB',
    thumbnailUri:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=400&auto=format&fit=crop&q=80',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
    isHostOwned: false,
    isDownloaded: false,
  },
];

export const MOCK_ARCHIVED_ITEMS = [
  {
    id: 'arch_post_sunset',
    originalId: 'arch_post_sunset',
    contentType: 'post',
    title: 'Golden Hour Rooftop Sketch',
    caption: 'Quiet evening sunset tones from the rooftop studio before the stars appeared ✨',
    mediaUri:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80',
    authorName: 'You',
    authorHandle: '@hymasri',
    likes: 142,
    comments: 19,
    archivedAt: '2 days ago',
    createdAt: 'Dec 09, 2026',
    publishedDate: '2026-12-09',
    location: 'Jubilee Hills, Hyderabad',
    source: 'profile',
  },
  {
    id: 'arch_reel_nebula',
    originalId: 'arch_reel_nebula',
    contentType: 'reel',
    title: 'Cosmic Drift Hubclip',
    caption: 'Behind-the-scenes edit of my deep space timelapse reel 🌌',
    mediaUri:
      'https://images.unsplash.com/photo-1534447677768-be9c29b29330?w=600&auto=format&fit=crop&q=80',
    thumbnailUri:
      'https://images.unsplash.com/photo-1534447677768-be9c29b29330?w=600&auto=format&fit=crop&q=80',
    authorName: 'You',
    authorHandle: '@hymasri',
    likes: 318,
    comments: 27,
    archivedAt: '4 days ago',
    createdAt: 'Dec 07, 2026',
    publishedDate: '2026-12-07',
    location: 'Indiranagar, Bengaluru',
    source: 'hubbing',
  },
];

export const MOCK_ACTIVITY_HISTORY = [
  {
    id: 'act_init_1',
    category: 'like',
    title: 'Liked a Hub post',
    detail: 'Alex Rivers · Golden hour drone shots over the ridge',
    timestamp: Date.now() - 1000 * 60 * 18,
    timeLabel: '18m ago',
    thumbnailUri:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=200&auto=format&fit=crop&q=80',
  },
  {
    id: 'act_init_2',
    category: 'comment',
    title: 'Commented on a Hubclip',
    detail: '"Love the lighting and color grading on this clip!"',
    timestamp: Date.now() - 1000 * 60 * 52,
    timeLabel: '52m ago',
    thumbnailUri:
      'https://images.unsplash.com/photo-1534447677768-be9c29b29330?w=200&auto=format&fit=crop&q=80',
  },
  {
    id: 'act_init_3',
    category: 'post',
    title: 'Published a Hubclip',
    detail: 'Hyperdrive ignition test in deep orbit! Watch with sound.',
    timestamp: Date.now() - 1000 * 60 * 180,
    timeLabel: '3h ago',
  },
  {
    id: 'act_init_4',
    category: 'interaction',
    title: 'Started following Maya Patel',
    detail: 'Connected on Hi-Hubble Feed',
    timestamp: Date.now() - 1000 * 60 * 320,
    timeLabel: '5h ago',
  },
];

export function createDefaultScreenTimeData() {
  return {
    todaySeconds: 12 * 60,
    lastTrackedDate: getTodayDateKey(),
    weeklyMinutes: [
      { day: 'Mon', minutes: 28 },
      { day: 'Tue', minutes: 42 },
      { day: 'Wed', minutes: 35 },
      { day: 'Thu', minutes: 51 },
      { day: 'Fri', minutes: 24 },
      { day: 'Sat', minutes: 39 },
      { day: 'Today', minutes: 12 },
    ],
  };
}
