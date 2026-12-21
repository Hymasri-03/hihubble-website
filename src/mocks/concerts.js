import { PROFILE_AVATARS } from './avatars';

const STREAM_VIDEO_A =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
const STREAM_VIDEO_B =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4';
const STREAM_VIDEO_C =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4';
const STREAM_VIDEO_D =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4';

const STREAM_AUDIO_A =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/98/f0/d6/98f0d67e-f8bf-762d-cac7-1c6b3b6b35dd/mzaf_4543283896248560946.plus.aac.p.m4a';
const STREAM_AUDIO_B =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/cc/74/22/cc7422df-1686-77ff-d3b0-2a2eb093fd76/mzaf_17159235851286493668.plus.aac.p.m4a';

export const VIRTUAL_CONCERT_CATEGORIES = [
  'All Categories',
  'Indie & Lo-Fi',
  'Pop',
  'Electronic',
  'Acoustic',
  'Hip-Hop',
  'Classical Fusion',
];

export const MOCK_CONCERTS = [
  {
    id: 'vconcert-neon-orbit-live',
    title: 'Neon Orbit: Virtual Synth Live',
    artist: 'Synthwave Odyssey',
    artistHandle: '@synthwave.odyssey',
    artistAvatar: PROFILE_AVATARS.alex,
    status: 'live',
    isVirtual: true,
    stageName: 'HiHubble Virtual Stage A · Online Only',
    category: 'Electronic',
    poster:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=900&auto=format&fit=crop&q=80',
    streamVideoUrl: STREAM_VIDEO_A,
    streamAudioUrl: STREAM_AUDIO_B,
    date: 'Live Today',
    time: '8:00 PM – 10:30 PM IST',
    startsInText: 'Streaming live now',
    duration: '2h 30m',
    totalSlots: 500,
    bookedSlots: 412,
    liveViewers: 386,
    sharesCount: 312,
    description:
      'Join Synthwave Odyssey online for a live analog synth and reactive cosmic visual set streamed in HD audio and video directly inside HiHubble Jam.',
    highlights: [
      'HD virtual concert video + spatial audio stream',
      'Live chat & real-time reactions with Hubbers',
      'Interactive encore vote during the stream',
    ],
  },
  {
    id: 'vconcert-midnight-chai-live',
    title: 'Midnight Chai Unplugged Stream',
    artist: 'Lofi Kitchen & Kavya',
    artistHandle: '@lofikitchen',
    artistAvatar: PROFILE_AVATARS.maya,
    status: 'live',
    isVirtual: true,
    stageName: 'HiHubble Studio Stream · Online Only',
    category: 'Indie & Lo-Fi',
    poster:
      'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=900&auto=format&fit=crop&q=80',
    streamVideoUrl: STREAM_VIDEO_B,
    streamAudioUrl: STREAM_AUDIO_A,
    date: 'Live Now',
    time: '9:00 PM – 11:00 PM IST',
    startsInText: 'Streaming live now',
    duration: '2h 00m',
    totalSlots: 300,
    bookedSlots: 268,
    liveViewers: 251,
    sharesCount: 518,
    description:
      'A cozy late-night lo-fi and acoustic virtual concert beamed live from the studio. Reserve your online slot, tune in with live video and audio, and request tracks in chat.',
    highlights: [
      'Studio-quality live stereo audio & video',
      'Live track requests from booked Hubbers',
      'Cozy late-night virtual hangout room',
    ],
  },
  {
    id: 'vconcert-starlight-pop-online',
    title: 'Starlight Virtual Pop Showcase',
    artist: 'Elena Soundscapes',
    artistHandle: '@elenasound',
    artistAvatar: PROFILE_AVATARS.elena,
    status: 'upcoming',
    isVirtual: true,
    stageName: 'HiHubble Main Virtual Arena · Online Only',
    category: 'Pop',
    poster:
      'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=900&auto=format&fit=crop&q=80',
    streamVideoUrl: STREAM_VIDEO_C,
    streamAudioUrl: STREAM_AUDIO_B,
    date: 'Today · 21 Dec 2026',
    time: '9:30 PM – 11:15 PM IST',
    startsInText: 'Starts in 20 mins',
    duration: '1h 45m',
    totalSlots: 600,
    bookedSlots: 485,
    liveViewers: 0,
    sharesCount: 642,
    description:
      'An interactive online-only pop showcase featuring Elena Soundscapes, live choreography cameras, synchronized virtual glow sticks, and a backstage Q&A for booked Hubbers.',
    highlights: [
      'Multi-angle HD concert livestream',
      'Pre-show reminder notification 15 mins before start',
      'Exclusive virtual Q&A after the finale',
    ],
  },
  {
    id: 'vconcert-monsoon-tapes-online',
    title: 'Monsoon Tapes: Virtual Acoustic Night',
    artist: 'Kavya & The Hum',
    artistHandle: '@kavya.hum',
    artistAvatar: PROFILE_AVATARS.priya,
    status: 'upcoming',
    isVirtual: true,
    stageName: 'HiHubble Acoustic Room · Online Only',
    category: 'Indie & Lo-Fi',
    poster:
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=900&auto=format&fit=crop&q=80',
    streamVideoUrl: STREAM_VIDEO_D,
    streamAudioUrl: STREAM_AUDIO_A,
    date: 'Wed, 23 Dec 2026',
    time: '7:30 PM – 9:30 PM IST',
    startsInText: 'Starts in 2 days',
    duration: '2h 00m',
    totalSlots: 250,
    bookedSlots: 174,
    liveViewers: 0,
    sharesCount: 289,
    description:
      'Celebrate the virtual album premiere of Monsoon Tapes with warm acoustic storytelling, live string arrangements, and real-time lyric sing-alongs online.',
    highlights: [
      'Live acoustic quartet broadcast in HD',
      'Behind-the-song stories between tracks',
      'Pre-concert reminder sent before doors open',
    ],
  },
  {
    id: 'vconcert-cosmic-bass-online',
    title: 'Cosmic Bass & Live Cypher Stream',
    artist: 'Rohan X & Street Echo',
    artistHandle: '@rohanxbeats',
    artistAvatar: PROFILE_AVATARS.dev,
    status: 'upcoming',
    isVirtual: true,
    stageName: 'HiHubble Underground Stage · Online Only',
    category: 'Hip-Hop',
    poster:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=900&auto=format&fit=crop&q=80',
    streamVideoUrl: STREAM_VIDEO_A,
    streamAudioUrl: STREAM_AUDIO_B,
    date: 'Sat, 26 Dec 2026',
    time: '8:30 PM – 10:30 PM IST',
    startsInText: 'Starts in 5 days',
    duration: '2h 00m',
    totalSlots: 400,
    bookedSlots: 318,
    liveViewers: 0,
    sharesCount: 834,
    description:
      'High-energy virtual hip-hop showcase with live beatmaking, guest freestyle cyphers, and studio camera switching streamed directly to your device.',
    highlights: [
      'Live beat-pad performance & studio cams',
      'Real-time Hubber shoutouts in the stream',
      'Limited virtual audience slots',
    ],
  },
  {
    id: 'vconcert-candlelight-sitar-online',
    title: 'Candlelight Sitar & Acoustic Fusion Live',
    artist: 'Meera & The Cosmic Strings',
    artistHandle: '@meerastrings',
    artistAvatar: PROFILE_AVATARS.sarah,
    status: 'upcoming',
    isVirtual: true,
    stageName: 'HiHubble Heritage Stream · Online Only',
    category: 'Classical Fusion',
    poster:
      'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=900&auto=format&fit=crop&q=80',
    streamVideoUrl: STREAM_VIDEO_B,
    streamAudioUrl: STREAM_AUDIO_A,
    date: 'Tue, 29 Dec 2026',
    time: '7:00 PM – 9:00 PM IST',
    startsInText: 'Starts in 8 days',
    duration: '2h 00m',
    totalSlots: 200,
    bookedSlots: 142,
    liveViewers: 0,
    sharesCount: 224,
    description:
      'An atmospheric virtual fusion concert uniting Hindustani classical sitar and tabla with modern acoustic guitar under warm studio candlelight.',
    highlights: [
      'Crystal-clear stereo acoustic audio stream',
      'Candlelit multi-camera visual experience',
      'Interactive live audience applause',
    ],
  },
];

export const MOCK_CONCERT_BOOKING_HISTORY = [
  {
    id: 'vslot_hist_1',
    slotCode: 'SLOT-8K4M2P',
    concertId: 'vconcert-past-velvet-sky',
    userId: 'usr_hymasri',
    concertTitle: 'Velvet Sky: Late Night Ambient Live',
    artist: 'Elena Soundscapes',
    poster:
      'https://images.unsplash.com/photo-1506157786151-b8491531f063?w=900&auto=format&fit=crop&q=80',
    date: '12 Dec 2026',
    time: '8:30 PM – 10:00 PM IST',
    stageName: 'HiHubble Ambient Virtual Stage · Online Only',
    category: 'Acoustic',
    bookedAt: '2026-12-10T14:20:00.000Z',
    status: 'attended',
  },
  {
    id: 'vslot_hist_2',
    slotCode: 'SLOT-3N9R7Q',
    concertId: 'vconcert-past-lofi-orbit',
    userId: 'usr_hymasri',
    concertTitle: 'Orbit Lo-Fi Sessions Vol. 4',
    artist: 'Aarav.wav',
    poster:
      'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=900&auto=format&fit=crop&q=80',
    date: '04 Dec 2026',
    time: '9:00 PM – 10:30 PM IST',
    stageName: 'HiHubble Studio Stream · Online Only',
    category: 'Indie & Lo-Fi',
    bookedAt: '2026-12-03T11:05:00.000Z',
    status: 'attended',
  },
];
