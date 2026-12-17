import { memo, useState } from 'react';
import { X } from 'lucide-react';
import sheet1 from '@/assets/stickers/sheet-1.jpg';
import sheet2 from '@/assets/stickers/sheet-2.jpg';
import sheet3 from '@/assets/stickers/sheet-3.jpg';
import sheet4 from '@/assets/stickers/sheet-4.jpg';
import sheet5 from '@/assets/stickers/sheet-5.jpg';
import sheet6 from '@/assets/stickers/sheet-6.jpg';
import sheet7 from '@/assets/stickers/sheet-7.jpg';
import sheet8 from '@/assets/stickers/sheet-8.jpg';
import sheet9 from '@/assets/stickers/sheet-9.jpg';

const STICKER_SHEETS = {
  s1: sheet1,
  s2: sheet2,
  s3: sheet3,
  s4: sheet4,
  s5: sheet5,
  s6: sheet6,
  s7: sheet7,
  s8: sheet8,
  s9: sheet9,
};

const SHEET_DEFINITIONS = [
  {
    sheetId: 's1',
    labels: [
      'Happy', 'Thumbs Up', 'Joyful', 'Big Grin',
      'Laughing', 'Sad Tear', 'Grateful', 'Smiling',
      'Peaceful', 'Love', 'Heart Hug', 'Blow Kiss',
    ],
  },
  {
    sheetId: 's2',
    labels: [
      'XD Laugh', 'Puppy Eyes', 'Sweat Grin', 'Tears of Joy',
      'Angel', 'Sweet Smile', 'Upside Down', 'Wink',
      'Kiss', 'Sweet Kiss', 'Blush Kiss', 'Yummy',
    ],
  },
  {
    sheetId: 's3',
    labels: [
      'Silly', 'Cheeky', 'Wink Thumbs', 'Playful',
      'Disguise', 'Star Eyes', 'Party Time', 'Zen',
      'Facepalm', 'Worried', 'Sad', 'Frown',
    ],
  },
  {
    sheetId: 's4',
    labels: [
      'Curious', 'Monocle', 'Smart', 'Cool Shades',
      'Smirk', 'Side Eye', 'Relieved', 'Downcast',
      'Glum', 'Frustrated', 'Squint', 'Wailing',
    ],
  },
  {
    sheetId: 's5',
    labels: [
      'Shush', 'Melting', 'Fibbing', 'Oh Nice',
      'Hidden', 'Neutral', 'Unsure', 'Blank',
      'Bandaged', 'Rich', 'Cowboy Love', null,
    ],
  },
  {
    sheetId: 's6',
    labels: [
      'Steaming', 'Angry', 'Furious', 'Bleep',
      'Cloudy', 'Shocked', 'Scared', 'Tearful',
      'Peeking', 'Giggling', 'Oops', 'Salute',
    ],
  },
  {
    sheetId: 's7',
    labels: [
      'Crying', 'Pleading', 'Blue', 'Bawling',
      'Mind Blown', 'Wide Eyes', 'Exhausted', 'Freezing',
      'Single Tear', 'Sweat Sigh', 'Big Hug', 'Thinking',
    ],
  },
  {
    sheetId: 's8',
    labels: [
      'Whoa', 'Nervous', 'Astonished', 'Amazed',
      'Drooling', 'Sleepy', 'Sigh', 'Dizzy',
      'Sick', 'Sneeze', 'Masked', 'Fever',
    ],
  },
  {
    sheetId: 's9',
    labels: [
      'Surprised', 'Grimace', 'Eye Roll', 'Gasp',
      'Yawning', 'Unamused', 'Staring', 'Sleeping',
      'Hypnotized', 'Zipped', 'Woozy', 'Queasy',
    ],
  },
];

// Featured first row: Happy, Love, Laughing, Smiling — followed by all remaining mascot stickers
const ALL_RAW_STICKERS = SHEET_DEFINITIONS.flatMap(({ sheetId, labels }) =>
  labels
    .map((label, index) => {
      if (!label) return null;
      const row = Math.floor(index / 4);
      const col = index % 4;
      return {
        id: `${sheetId}_${row}_${col}`,
        type: 'mascot',
        sheetId,
        row,
        col,
        label,
      };
    })
    .filter(Boolean)
);

const FEATURED_IDS = ['s1_0_0', 's1_2_1', 's1_1_0', 's1_1_3'];
export const MASCOT_STICKERS = [
  ...FEATURED_IDS.map((id) => ALL_RAW_STICKERS.find((s) => s.id === id)).filter(Boolean),
  ...ALL_RAW_STICKERS.filter((s) => !FEATURED_IDS.includes(s.id)),
];

function getEmoteAnimationType(label = '') {
  const l = label.toLowerCase();
  if (
    l.includes('love') ||
    l.includes('heart') ||
    l.includes('kiss') ||
    l.includes('blush')
  ) {
    return 'love';
  }
  if (
    l.includes('laugh') ||
    l.includes('joy') ||
    l.includes('giggl') ||
    l.includes('cheeky') ||
    l.includes('silly') ||
    l.includes('playful')
  ) {
    return 'laugh';
  }
  if (
    l.includes('happy') ||
    l.includes('grin') ||
    l.includes('thumb') ||
    l.includes('party') ||
    l.includes('star') ||
    l.includes('hug') ||
    l.includes('amazed') ||
    l.includes('rich')
  ) {
    return 'bounce';
  }
  if (
    l.includes('smil') ||
    l.includes('wink') ||
    l.includes('smirk') ||
    l.includes('angel') ||
    l.includes('grateful') ||
    l.includes('cool') ||
    l.includes('smart') ||
    l.includes('yummy')
  ) {
    return 'smile';
  }
  if (
    l.includes('angry') ||
    l.includes('furious') ||
    l.includes('steam') ||
    l.includes('bleep') ||
    l.includes('shock') ||
    l.includes('scared') ||
    l.includes('freez') ||
    l.includes('cry') ||
    l.includes('bawl') ||
    l.includes('wail') ||
    l.includes('mind blown') ||
    l.includes('frustrat') ||
    l.includes('sneeze') ||
    l.includes('fever')
  ) {
    return 'shake';
  }
  if (
    l.includes('dizzy') ||
    l.includes('hypno') ||
    l.includes('woozy') ||
    l.includes('upside') ||
    l.includes('melt') ||
    l.includes('queasy') ||
    l.includes('sick')
  ) {
    return 'wobble';
  }
  if (
    l.includes('sleep') ||
    l.includes('peace') ||
    l.includes('zen') ||
    l.includes('yawn') ||
    l.includes('sigh') ||
    l.includes('reliev') ||
    l.includes('cloud') ||
    l.includes('exhaust')
  ) {
    return 'breathe';
  }
  return 'pop';
}

export const ANIMATED_MASCOT_EMOTES = MASCOT_STICKERS.map((sticker) => ({
  ...sticker,
  id: `emote_${sticker.id}`,
  type: 'animated-emote',
  anim: getEmoteAnimationType(sticker.label),
}));

export function MascotStickerSprite({ sticker, className = 'h-16 w-16' }) {
  const sheetSrc = STICKER_SHEETS[sticker?.sheetId];
  if (!sheetSrc) return null;

  const posX = ((sticker.col || 0) / 3) * 100;
  const posY = ((sticker.row || 0) / 2) * 100;

  return (
    <span
      role="img"
      aria-label={sticker.label || 'HiHubble mascot sticker'}
      className={`block shrink-0 bg-no-repeat mix-blend-multiply ${className}`}
      style={{
        backgroundImage: `url(${sheetSrc})`,
        backgroundSize: '400% 300%',
        backgroundPosition: `${posX}% ${posY}%`,
      }}
    />
  );
}

export function AnimatedMascotEmote({ sticker, className = 'h-16 w-16' }) {
  const animType = sticker?.anim || getEmoteAnimationType(sticker?.label);
  const animClass = `emote-anim-${animType}`;

  return (
    <span className={`relative flex items-center justify-center ${className}`}>
      <MascotStickerSprite sticker={sticker} className={`h-full w-full ${animClass}`} />
      {animType === 'love' && (
        <>
          <span
            aria-hidden="true"
            className="emote-anim-heart pointer-events-none absolute right-0.5 top-0.5 text-[11px] leading-none text-[#FF3B8A]"
          >
            ♥
          </span>
          <span
            aria-hidden="true"
            className="emote-anim-heart pointer-events-none absolute left-0.5 top-2 text-[9px] leading-none text-[#EC4899]"
            style={{ animationDelay: '0.6s' }}
          >
            ♥
          </span>
        </>
      )}
    </span>
  );
}

export const StickerPickerPanel = memo(function StickerPickerPanel({ onSelectSticker, onClose }) {
  const [activeTab, setActiveTab] = useState('mascot');

  return (
    <div
      role="region"
      aria-label="Sticker picker"
      className="border-b border-hubble-purpleBorder/70 bg-[#FAF7FF] px-3 pb-3 pt-2.5 dark:border-cosmic-border dark:bg-cosmic-surfaceAlt"
    >
      {/* Top Tabs + Close (X) */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Sticker categories"
          className="inline-flex items-center rounded-xl bg-[#EDE6FF] p-1 dark:bg-cosmic-elevated"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mascot'}
            onClick={() => setActiveTab('mascot')}
            className={`focus-ring rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'mascot'
                ? 'bg-white text-hubble-textPrimary shadow-sm dark:bg-cosmic-surface dark:text-white'
                : 'text-hubble-textMuted hover:text-hubble-textPrimary dark:text-cosmic-muted dark:hover:text-white'
            }`}
          >
            Mascot stickers
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'emotes'}
            onClick={() => setActiveTab('emotes')}
            className={`focus-ring rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'emotes'
                ? 'bg-white text-hubble-textPrimary shadow-sm dark:bg-cosmic-surface dark:text-white'
                : 'text-hubble-textMuted hover:text-hubble-textPrimary dark:text-cosmic-muted dark:hover:text-white'
            }`}
          >
            Emotes
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close sticker picker"
          className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-[#EDE6FF] hover:text-hubble-textPrimary dark:text-cosmic-muted dark:hover:bg-cosmic-elevated dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Sticker / Emote Grid */}
      {activeTab === 'mascot' ? (
        <div className="max-h-56 overflow-y-auto pr-1">
          <div className="grid grid-cols-4 gap-2.5">
            {MASCOT_STICKERS.map((sticker) => (
              <button
                key={sticker.id}
                type="button"
                title={sticker.label}
                aria-label={`${sticker.label} mascot sticker`}
                onClick={() => onSelectSticker(sticker)}
                className="focus-ring group flex aspect-square items-center justify-center rounded-2xl bg-[#F3EEFF] p-1.5 transition-transform hover:scale-[1.03] hover:bg-[#EAE1FF] active:scale-95 dark:bg-[#EFE9FF] dark:hover:bg-[#E5DCFF]"
              >
                <MascotStickerSprite
                  sticker={sticker}
                  className="h-full w-full transition-transform group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="max-h-56 overflow-y-auto pr-1">
          <div className="grid grid-cols-4 gap-2.5">
            {ANIMATED_MASCOT_EMOTES.map((emote) => (
              <button
                key={emote.id}
                type="button"
                title={emote.label}
                aria-label={`${emote.label} animated mascot emote`}
                onClick={() => onSelectSticker(emote)}
                className="focus-ring flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-[#F3EEFF] p-1.5 transition-colors hover:bg-[#EAE1FF] active:scale-95 dark:bg-[#EFE9FF] dark:hover:bg-[#E5DCFF]"
              >
                <AnimatedMascotEmote sticker={emote} className="h-full w-full" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
