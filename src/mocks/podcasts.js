import { PROFILE_AVATARS } from './avatars';

const PODCAST_AUDIO_A =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/98/f0/d6/98f0d67e-f8bf-762d-cac7-1c6b3b6b35dd/mzaf_4543283896248560946.plus.aac.p.m4a';
const PODCAST_AUDIO_B =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/cc/74/22/cc7422df-1686-77ff-d3b0-2a2eb093fd76/mzaf_17159235851286493668.plus.aac.p.m4a';

export const PODCAST_CATEGORIES = [
  'All',
  'Music Stories',
  'Tech & Cosmic',
  'Mindfulness',
  'Creator Talks',
  'Culture',
];

export const PODCAST_COVER_PRESETS = [
  'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1506157786151-b8491531f063?w=600&auto=format&fit=crop&q=80',
];

export const MOCK_PODCASTS = [
  {
    id: 'pod-midnight-synths',
    title: 'Inside the Studio: Designing Cosmic Synth Textures',
    host: 'Alex Rivers',
    hostHandle: '@alexrivers',
    hostAvatar: PROFILE_AVATARS.alex,
    category: 'Music Stories',
    coverUrl:
      'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
    audioUrl: PODCAST_AUDIO_A,
    duration: '18:40',
    durationSec: 1120,
    publishedAt: '2h ago',
    description:
      'A deep dive into analog synths, tape saturation, and building lush atmospheric melodies from a bedroom setup.',
    likesCount: 642,
    sharesCount: 118,
    playsCount: 4820,
  },
  {
    id: 'pod-creator-orbit',
    title: 'Growing an Independent Music Community Online',
    host: 'Maya Patel',
    hostHandle: '@mayapatel',
    hostAvatar: PROFILE_AVATARS.maya,
    category: 'Creator Talks',
    coverUrl:
      'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600&auto=format&fit=crop&q=80',
    audioUrl: PODCAST_AUDIO_B,
    duration: '24:15',
    durationSec: 1455,
    publishedAt: '1d ago',
    description:
      'How indie creators host virtual concerts, collaborate across time zones, and turn listeners into lifelong Hubbers.',
    likesCount: 915,
    sharesCount: 204,
    playsCount: 7310,
  },
  {
    id: 'pod-calm-frequency',
    title: 'Slow Orbit: 15-Minute Evening Wind-Down',
    host: 'Elena Soundscapes',
    hostHandle: '@elenasound',
    hostAvatar: PROFILE_AVATARS.elena,
    category: 'Mindfulness',
    coverUrl:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80',
    audioUrl: PODCAST_AUDIO_A,
    duration: '15:00',
    durationSec: 900,
    publishedAt: '3d ago',
    description:
      'Guided breathing blended with soft ambient lo-fi chords to decompress after a busy day of creating and studying.',
    likesCount: 1280,
    sharesCount: 340,
    playsCount: 9540,
  },
  {
    id: 'pod-future-audio-web',
    title: 'Spatial Audio & Virtual Stages in 2027',
    host: 'Jamie Sun',
    hostHandle: '@jamiesun',
    hostAvatar: PROFILE_AVATARS.jamie,
    category: 'Tech & Cosmic',
    coverUrl:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
    audioUrl: PODCAST_AUDIO_B,
    duration: '31:05',
    durationSec: 1865,
    publishedAt: '5d ago',
    description:
      'Exploring low-latency web streaming, spatial audio engines, and how online-only concerts connect fans globally.',
    likesCount: 524,
    sharesCount: 92,
    playsCount: 3890,
  },
  {
    id: 'pod-monsoon-stories',
    title: 'Stories Behind Monsoon Tapes & Acoustic Folk',
    host: 'Kavya & The Hum',
    hostHandle: '@kavya.hum',
    hostAvatar: PROFILE_AVATARS.priya,
    category: 'Culture',
    coverUrl:
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=600&auto=format&fit=crop&q=80',
    audioUrl: PODCAST_AUDIO_A,
    duration: '21:50',
    durationSec: 1310,
    publishedAt: '1w ago',
    description:
      'Unfiltered conversations on regional songwriting, rain-soaked recordings, and acoustic storytelling across India.',
    likesCount: 738,
    sharesCount: 156,
    playsCount: 5410,
  },
];
