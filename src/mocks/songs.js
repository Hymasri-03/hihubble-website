const PREVIEW_AUDIO_A =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/98/f0/d6/98f0d67e-f8bf-762d-cac7-1c6b3b6b35dd/mzaf_4543283896248560946.plus.aac.p.m4a';
const PREVIEW_AUDIO_B =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/cc/74/22/cc7422df-1686-77ff-d3b0-2a2eb093fd76/mzaf_17159235851286493668.plus.aac.p.m4a';

export const MOCK_SONGS = [
  {
    id: 'jam-midnight-chai',
    title: 'Midnight Chai',
    artist: 'Lofi Kitchen',
    album: 'Late Night Lo-fi',
    genre: 'Lo-Fi',
    duration: '2:30',
    durationSec: 150,
    artwork:
      'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600&auto=format&fit=crop&q=80',
    previewUrl: PREVIEW_AUDIO_A,
    addedBy: '@aarav.wav',
    likes: 1842,
  },
  {
    id: 'jam-slow-orbit',
    title: 'Slow Orbit',
    artist: 'Hubble Sessions',
    album: 'Cosmic Lo-fi',
    genre: 'Lo-Fi',
    duration: '2:45',
    durationSec: 165,
    artwork:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=400&auto=format&fit=crop&q=80',
    previewUrl: PREVIEW_AUDIO_B,
    addedBy: 'you',
    likes: 940,
  },
  {
    id: 'jam-rainy-window',
    title: 'Rainy Window',
    artist: 'Kavya & The Hum',
    album: 'Monsoon Tapes',
    genre: 'Chill',
    duration: '3:12',
    durationSec: 192,
    artwork:
      'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400&auto=format&fit=crop&q=80',
    previewUrl: PREVIEW_AUDIO_A,
    addedBy: '@leo.codes',
    likes: 1210,
  },
  {
    id: 'jam-cat-sunflower',
    title: 'Sunflower',
    artist: 'Post Malone & Swae Lee',
    album: 'Spider-Verse',
    genre: 'Pop',
    duration: '2:38',
    durationSec: 158,
    artwork:
      'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/4b/30/2c/4b302cb6-7a14-5464-4e97-0577e9d0be49/18UMGIM82277.rgb.jpg/600x600bb.jpg',
    previewUrl: PREVIEW_AUDIO_A,
    addedBy: 'you',
    likes: 18420,
  },
  {
    id: 'jam-cat-pop',
    title: 'POP!',
    artist: 'NAYEON',
    album: 'IM NAYEON',
    genre: 'Pop',
    duration: '2:48',
    durationSec: 168,
    artwork:
      'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/3f/49/ec/3f49ecb2-cb91-dd28-45b9-a31326d7e63b/738676859614_Cover.jpg/600x600bb.jpg',
    previewUrl: PREVIEW_AUDIO_B,
    addedBy: 'you',
    likes: 24150,
  },
  {
    id: 'jam-cat-neon-drift',
    title: 'Neon Drift',
    artist: 'Synthwave Odyssey',
    album: 'Cosmic Highway',
    genre: 'Synthwave',
    duration: '3:04',
    durationSec: 184,
    artwork:
      'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80',
    previewUrl: PREVIEW_AUDIO_B,
    addedBy: 'you',
    likes: 5340,
  },
  {
    id: 'jam-cat-velvet-mist',
    title: 'Velvet Mist',
    artist: 'Elena Soundscapes',
    album: 'Ambient Orbit',
    genre: 'Chill',
    duration: '2:56',
    durationSec: 176,
    artwork:
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=400&auto=format&fit=crop&q=80',
    previewUrl: PREVIEW_AUDIO_A,
    addedBy: 'you',
    likes: 4180,
  },
];

export const MOCK_JAM_LISTENERS = [
  {
    id: 'l-1',
    name: 'Aarav Mehta',
    initials: 'AM',
    subtitle: 'Music lover · Veteran',
    isHost: true,
    isConnected: true,
    avatarColors: ['#C026D3', '#9333EA'],
  },
  {
    id: 'l-2',
    name: 'Zoya Khan',
    initials: 'ZK',
    subtitle: 'Travel lover · Legend',
    isConnected: true,
    avatarColors: ['#FB7185', '#E11D48'],
  },
  {
    id: 'l-3',
    name: 'Leo Fernandes',
    initials: 'LF',
    subtitle: 'Tech lover · Rising',
    isConnected: true,
    avatarColors: ['#60A5FA', '#4F46E5'],
  },
  {
    id: 'l-4',
    name: 'Tara Joseph',
    initials: 'TJ',
    subtitle: 'Art lover · Regular',
    isConnected: false,
    avatarColors: ['#818CF8', '#6535EA'],
  },
];
