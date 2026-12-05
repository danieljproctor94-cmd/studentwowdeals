import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CameraOff,
  Keyboard,
  QrCode,
  Radio,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { RedemptionMethod } from '../types/deal';

interface QrScannerPanelProps {
  disabled?: boolean;
  processing?: boolean;
  onScan: (rawPayload: string, method: RedemptionMethod, notes?: string) => void;
}

type ScanTab = 'camera' | 'manual' | 'nfc';

export function QrScannerPanel({
  disabled = false,
  processing = false,
  onScan,
}: QrScannerPanelProps) {
  const [mode, setMode] = useState<ScanTab>('camera');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [notes, setNotes] = useState('');
  const [uploadError, setUploadError] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanRef = useRef<{ value: string; ts: number }>({ value: '', ts: 0 });
  const processingRef = useRef(processing);
  processingRef.current = processing;

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    if (mode !== 'camera') {
      stopCamera();
    }
  }, [mode, stopCamera]);

  const startCamera = async () => {
    setCameraError('');
    setUploadError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera scanning is not available in this browser. Use Upload QR Image or Manual WOW ID entry instead.',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      // Attach stream once video element mounts
      requestAnimationFrame(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        void video.play().catch(() => {});

        let lastTick = 0;
        const scanFrame = (timestamp: number) => {
          if (!streamRef.current) return;
          if (timestamp - lastTick >= 140 && !processingRef.current) {
            lastTick = timestamp;
            const canvas = canvasRef.current;
            if (video.readyState === video.HAVE_ENOUGH_DATA && canvas && video.videoWidth > 0) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
                  inversionAttempts: 'dontInvert',
                });
                if (decoded?.data) {
                  const now = Date.now();
                  if (
                    decoded.data !== lastScanRef.current.value ||
                    now - lastScanRef.current.ts > 4000
                  ) {
                    lastScanRef.current = { value: decoded.data, ts: now };
                    onScan(decoded.data, 'qr', notes);
                  }
                }
              }
            }
          }
          rafRef.current = requestAnimationFrame(scanFrame);
        };

        rafRef.current = requestAnimationFrame(scanFrame);
      });
    } catch (err) {
      stopCamera();
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access in your browser, or use Upload QR Image / Manual Entry.'
          : 'Could not open camera on this device. You can upload a QR screenshot or type the student WOW ID manually.';
      setCameraError(msg);
    }
  };

  const handleQrImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setUploadError('Unable to decode QR image.');
          return;
        }
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(data.data, data.width, data.height);
        if (!decoded?.data) {
          setUploadError('No QR code detected in that image. Try a clearer crop of the WOW ID QR.');
          return;
        }
        onScan(decoded.data, 'qr', notes);
      };
      img.onerror = () => setUploadError('Could not read the selected image file.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim() || disabled || processing) return;
    onScan(manualCode.trim(), 'manual', notes);
    setManualCode('');
  };

  return (
    <div className="space-y-4">
      {/* Scanner Mode Selector */}
      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-[#120B1A]">
        <button
          type="button"
          onClick={() => setMode('camera')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
            mode === 'camera'
              ? 'bg-[#741FA2] text-white shadow-xs'
              : 'text-[#3F3F3F] hover:text-[#741FA2] dark:text-slate-300'
          }`}
        >
          <Camera className="h-3.5 w-3.5" />
          <span>Scan QR</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('manual')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
            mode === 'manual'
              ? 'bg-[#741FA2] text-white shadow-xs'
              : 'text-[#3F3F3F] hover:text-[#741FA2] dark:text-slate-300'
          }`}
        >
          <Keyboard className="h-3.5 w-3.5" />
          <span>Enter WOW ID</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('nfc')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
            mode === 'nfc'
              ? 'bg-[#741FA2] text-white shadow-xs'
              : 'text-[#3F3F3F] hover:text-[#741FA2] dark:text-slate-300'
          }`}
        >
          <Radio className="h-3.5 w-3.5" />
          <span>NFC Tap</span>
        </button>
      </div>

      {/* Optional Staff / Receipt Note */}
      <div>
        <label
          htmlFor="redeem-staff-note"
          className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
        >
          Optional Order / Counter Note
        </label>
        <input
          id="redeem-staff-note"
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Receipt #1042 or Dine-in lunch"
          className="mt-1 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-xs text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
        />
      </div>

      {/* MODE 1: Live Camera QR Scanner + QR Image Upload */}
      {mode === 'camera' && (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-[#741FA2]/25 bg-[#120B1A]">
            {cameraActive ? (
              <div className="relative aspect-[4/3] w-full bg-black">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
                {/* Aiming Reticle */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="relative h-48 w-48 rounded-2xl border-2 border-[#00E5FF]/90 shadow-[0_0_0_9999px_rgba(18,11,26,0.45)]">
                    <span className="absolute -left-1 -top-1 h-6 w-6 rounded-tl-xl border-l-4 border-t-4 border-[#00E5FF]" />
                    <span className="absolute -right-1 -top-1 h-6 w-6 rounded-tr-xl border-r-4 border-t-4 border-[#00E5FF]" />
                    <span className="absolute -bottom-1 -left-1 h-6 w-6 rounded-bl-xl border-b-4 border-l-4 border-[#00E5FF]" />
                    <span className="absolute -bottom-1 -right-1 h-6 w-6 rounded-br-xl border-b-4 border-r-4 border-[#00E5FF]" />
                  </div>
                </div>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/75 px-3.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                  {processing ? 'Verifying WOW ID...' : 'Point camera at student WOW ID QR code'}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center px-6 py-10 text-center text-white">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#741FA2]/30 text-[#00E5FF] ring-1 ring-[#00E5FF]/35">
                  <QrCode className="h-7 w-7" />
                </div>
                <h4 className="mt-3 text-sm font-bold">Ready to Scan Student WOW ID</h4>
                <p className="mt-1 max-w-xs text-xs text-white/75">
                  Open your device camera to scan a verified student&apos;s WOW ID QR code and log
                  the redemption instantly.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={disabled || processing}
                    onClick={() => void startCamera()}
                    className="inline-flex items-center gap-2 rounded-full bg-[#00E5FF] px-5 py-2.5 text-xs font-extrabold text-[#120B1A] shadow-sm transition hover:bg-white disabled:opacity-50 cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                    Start Camera Scanner
                  </button>
                  <label className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    Upload QR Image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleQrImageUpload}
                      disabled={disabled || processing}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {cameraActive && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-400 hover:text-rose-600 cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                <CameraOff className="h-3.5 w-3.5" />
                Stop Camera
              </button>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300">
                <Upload className="h-3.5 w-3.5" />
                Or upload QR screenshot
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQrImageUpload}
                  disabled={disabled || processing}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {cameraError && (
            <p className="rounded-lg bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
              {cameraError}
            </p>
          )}
          {uploadError && (
            <p className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {uploadError}
            </p>
          )}
        </div>
      )}

      {/* MODE 2: Manual WOW ID Entry */}
      {mode === 'manual' && (
        <form
          onSubmit={handleManualSubmit}
          className="rounded-2xl border border-slate-200/80 bg-[#FAF7FC] p-5 dark:border-purple-900/50 dark:bg-[#120B1A]"
        >
          <label
            htmlFor="manual-wow-id"
            className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
          >
            Student WOW ID Code
          </label>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Type the student&apos;s WOW ID shown beneath their QR code (e.g.{' '}
            <code className="font-mono font-bold text-[#741FA2] dark:text-[#00E5FF]">
              WOW-7K4M9P
            </code>
            ).
          </p>
          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
            <input
              id="manual-wow-id"
              type="text"
              required
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              placeholder="WOW-XXXXXX"
              className="h-11 flex-1 rounded-[10px] border border-slate-200 bg-white px-4 font-mono text-sm font-bold tracking-widest text-[#181818] uppercase focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
            />
            <button
              type="submit"
              disabled={disabled || processing || !manualCode.trim()}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 text-xs font-bold text-white shadow-sm transition hover:bg-[#54366D] disabled:opacity-50 cursor-pointer"
            >
              <QrCode className="h-4 w-4" />
              {processing ? 'Redeeming...' : 'Verify & Redeem'}
            </button>
          </div>
        </form>
      )}

      {/* MODE 3: NFC Tap Reader (Coming Soon) */}
      {mode === 'nfc' && (
        <div className="rounded-2xl border border-[#741FA2]/25 bg-gradient-to-br from-[#741FA2]/10 via-white to-[#00E5FF]/10 p-6 text-center dark:border-purple-800/60 dark:from-[#26143A] dark:via-[#1B1226] dark:to-[#122632]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#741FA2]/15 text-[#741FA2] dark:bg-purple-500/20 dark:text-[#00E5FF]">
            <Radio className="h-7 w-7" />
          </div>
          <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
            <Sparkles className="h-3 w-3 text-[#00E5FF]" />
            NFC Tap Redemption · Coming Soon
          </span>
          <h4 className="mt-3 text-base font-bold text-[#020202] dark:text-white">
            Contactless Student WOW ID Tap
          </h4>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#3F3F3F] dark:text-slate-300">
            Soon students will be able to tap their Apple Wallet / Google Wallet NFC WOW ID pass on
            your counter terminal or NFC-enabled phone for instant 1-tap tracking. Until launch,
            use the live QR Camera Scanner or Manual WOW ID entry.
          </p>
          <button
            type="button"
            onClick={() => setMode('camera')}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#54366D] cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" />
            Switch to QR Scanner
          </button>
        </div>
      )}
    </div>
  );
}
