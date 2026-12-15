let activeAudio = null;
let activeKey = null;
let stopTimer = null;
const listeners = new Set();

function notify() {
  listeners.forEach((cb) => cb(activeKey));
}

export function subscribeAudioState(callback) {
  listeners.add(callback);
  callback(activeKey);
  return () => {
    listeners.delete(callback);
  };
}

export function stopActiveAudio() {
  if (stopTimer) {
    window.clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore cleanup errors
    }
    activeAudio = null;
  }
  if (activeKey !== null) {
    activeKey = null;
    notify();
  }
}

export function toggleAudioClip({
  key,
  previewUrl,
  clipStartSec = 0,
  clipDurationSec = 15,
  onBlocked,
}) {
  if (activeKey === key) {
    stopActiveAudio();
    return false;
  }

  stopActiveAudio();
  activeKey = key;
  notify();

  if (previewUrl) {
    try {
      const audio = new Audio(previewUrl);
      audio.crossOrigin = 'anonymous';
      activeAudio = audio;

      const seekAndPlay = () => {
        if (activeAudio !== audio) return;
        const maxDur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
        const safeStart = clipStartSec % Math.max(1, maxDur);
        try {
          audio.currentTime = Math.min(safeStart, Math.max(0, maxDur - 2));
        } catch {
          // ignore seek error on unbuffered streams
        }
        audio.play().catch(() => {
          onBlocked?.();
        });
      };

      if (audio.readyState >= 1) {
        seekAndPlay();
      } else {
        audio.addEventListener('loadedmetadata', seekAndPlay, { once: true });
        audio.play().catch(() => {
          onBlocked?.();
        });
      }

      audio.addEventListener('ended', () => {
        if (activeKey === key) {
          stopActiveAudio();
        }
      });
    } catch {
      onBlocked?.();
    }
  }

  stopTimer = window.setTimeout(() => {
    if (activeKey === key) {
      stopActiveAudio();
    }
  }, Math.max(3, clipDurationSec) * 1000);

  return true;
}
