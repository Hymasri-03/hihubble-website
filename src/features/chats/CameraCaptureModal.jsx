import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, RefreshCw, RotateCcw, Send, X } from 'lucide-react';
import { Button } from '@/components/ui';

function getFriendlyCameraError(err) {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Camera permission was denied. Please allow camera access in your browser settings and try again.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No camera was found on this device.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your camera is currently in use by another application or unavailable.';
  }
  if (name === 'OverconstrainedError') {
    return 'The requested camera mode is not supported on this device.';
  }
  return 'Unable to access the camera. Please check your browser permissions and try again.';
}

export function CameraCaptureModal({ open, onClose, onSendPhoto }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [facingMode, setFacingMode] = useState('environment');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const [capturedUrl, setCapturedUrl] = useState('');
  const [sending, setSending] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (preferredFacing) => {
      stopStream();
      setError('');
      setStarting(true);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setStarting(false);
        setError('Camera access is not supported in this browser or context.');
        return null;
      }

      try {
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: preferredFacing } },
            audio: false,
          });
        } catch (constraintErr) {
          if (
            constraintErr?.name === 'OverconstrainedError' ||
            constraintErr?.name === 'NotFoundError'
          ) {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          } else {
            throw constraintErr;
          }
        }
        return stream;
      } catch (err) {
        setError(getFriendlyCameraError(err));
        return null;
      } finally {
        setStarting(false);
      }
    },
    [stopStream]
  );

  useEffect(() => {
    if (!open) {
      stopStream();
      setCapturedUrl('');
      setError('');
      setSending(false);
      return;
    }

    if (capturedUrl) return;

    let cancelled = false;
    startCamera(facingMode).then((stream) => {
      if (!stream) return;
      if (cancelled) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
    });

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open, facingMode, capturedUrl, startCamera, stopStream]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        stopStream();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, stopStream]);

  if (!open) return null;

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        stopStream();
        setCapturedUrl(url);
      },
      'image/jpeg',
      0.9
    );
  };

  const handleRetake = () => {
    if (capturedUrl) {
      URL.revokeObjectURL(capturedUrl);
      setCapturedUrl('');
    }
  };

  const handleSend = async () => {
    if (!capturedUrl || sending) return;
    setSending(true);
    try {
      await onSendPhoto(capturedUrl);
      stopStream();
      setCapturedUrl('');
      onClose();
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    if (capturedUrl) {
      URL.revokeObjectURL(capturedUrl);
      setCapturedUrl('');
    }
    stopStream();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Camera capture"
      className="fixed inset-0 z-50 flex items-center justify-center bg-cosmic-bg/85 p-3 backdrop-blur-md"
    >
      <div className="relative flex w-full max-w-[440px] flex-col overflow-hidden rounded-3xl border border-white/15 bg-black shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-hubble-primary" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold">
              {capturedUrl ? 'Preview Photo' : 'Camera'}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {!capturedUrl && !error && (
              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                }
                aria-label="Switch camera"
                title="Switch camera"
                className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close camera"
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Preview / Captured Photo / Error State */}
        <div className="relative flex aspect-[4/5] w-full items-center justify-center bg-black">
          {error ? (
            <div className="flex flex-col items-center gap-3 px-6 text-center text-white">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/20 text-red-400">
                <AlertCircle className="h-6 w-6" />
              </span>
              <p className="text-sm font-medium leading-relaxed text-white/90">{error}</p>
              <Button
                size="sm"
                onClick={() => {
                  setError('');
                  setFacingMode((prev) => prev);
                  startCamera(facingMode).then((stream) => {
                    if (!stream) return;
                    streamRef.current = stream;
                    if (videoRef.current) {
                      videoRef.current.srcObject = stream;
                      videoRef.current.play().catch(() => {});
                    }
                  });
                }}
              >
                Try Again
              </Button>
            </div>
          ) : capturedUrl ? (
            <img
              src={capturedUrl}
              alt="Captured preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              {starting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-semibold text-white">
                  Starting camera...
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-center gap-3 border-t border-white/10 bg-black/95 px-4 py-4">
          {capturedUrl ? (
            <>
              <Button
                type="button"
                variant="secondary"
                leftIcon={<RotateCcw className="h-4 w-4" />}
                onClick={handleRetake}
                disabled={sending}
              >
                Retake
              </Button>
              <Button
                type="button"
                leftIcon={<Send className="h-4 w-4" />}
                onClick={handleSend}
                loading={sending}
              >
                Send
              </Button>
            </>
          ) : !error ? (
            <button
              type="button"
              disabled={starting}
              onClick={handleCapture}
              aria-label="Capture photo"
              className="focus-ring flex h-16 w-16 items-center justify-center rounded-full border-4 border-white/80 bg-white/15 p-1 transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
            >
              <span className="h-full w-full rounded-full bg-white" />
            </button>
          ) : (
            <Button type="button" variant="secondary" size="sm" onClick={handleClose}>
              Close
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
