import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Hand, Sliders, Zap } from 'lucide-react';
import { useVibeStore } from '../../stores/useVibeStore';
import { audioEngine } from '../../audio/engine/VibeAudioEngine';

interface GestureState {
  palmOpen: boolean;
  fistClosed: boolean;
  handX: number; // 0..1
  handY: number; // 0..1
  pinch: number; // 0..1
  confidence: number;
}

export const AirDjView: React.FC = () => {
  const project = useVibeStore((s) => s.project);
  const setEffects = useVibeStore((s) => s.setEffects);
  const forceBeatDrop = useVibeStore((s) => s.forceBeatDrop);
  const addToast = useVibeStore((s) => s.addToast);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [modelStatus, setModelStatus] = useState<'idle' | 'loading' | 'ready' | 'fallback'>('idle');
  const [smoothing, setSmoothing] = useState(0.72);
  const [minConfidence, setMinConfidence] = useState(0.6);

  const [gesture, setGesture] = useState<GestureState>({
    palmOpen: false,
    fistClosed: false,
    handX: 0.5,
    handY: 0.65,
    pinch: 0.8,
    confidence: 0,
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastGestureActionRef = useRef<number>(0);
  const smoothedRef = useRef({ x: 0.5, y: 0.65, pinch: 0.8 });

  const applyGestureToAudio = (next: GestureState) => {
    const alpha = 1 - smoothing;
    smoothedRef.current.x = smoothedRef.current.x * smoothing + next.handX * alpha;
    smoothedRef.current.y = smoothedRef.current.y * smoothing + next.handY * alpha;
    smoothedRef.current.pinch = smoothedRef.current.pinch * smoothing + next.pinch * alpha;

    const filterHz = Math.round(300 + (1 - smoothedRef.current.y) * 18500);
    const masterVol = Number(Math.max(0.25, Math.min(1, smoothedRef.current.pinch)).toFixed(2));
    setEffects({ lowpassHz: filterHz, masterVolume: masterVol });
    audioEngine.applyDjCrossfader(smoothedRef.current.x);

    const now = Date.now();
    if (now - lastGestureActionRef.current > 1600) {
      if (next.fistClosed) {
        lastGestureActionRef.current = now;
        void forceBeatDrop();
      } else if (next.palmOpen) {
        lastGestureActionRef.current = now;
        const nextDelay = project.effects.delayWet > 0.25 ? 0.12 : 0.45;
        setEffects({ delayWet: nextDelay });
        addToast(`Air DJ Palm Gesture: Echo ${nextDelay > 0.25 ? 'Boosted' : 'Normal'}`, 'info');
      }
    }
  };

  useEffect(() => {
    if (!cameraActive) return;
    let cancelled = false;
    let rafId = 0;

    const startCamera = async () => {
      setCameraError(null);
      setModelStatus('loading');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        // Load MediaPipe Hand Landmarker locally in browser
        const vision = await import('@mediapipe/tasks-vision');
        const fileset = await vision.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );
        const handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: minConfidence,
        });

        if (cancelled) {
          handLandmarker.close();
          return;
        }
        setModelStatus('ready');

        const detectLoop = () => {
          if (cancelled || !videoRef.current || !overlayRef.current) return;
          const video = videoRef.current;
          const canvas = overlayRef.current;
          const ctx = canvas.getContext('2d');
          if (ctx && video.readyState >= 2) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const result = handLandmarker.detectForVideo(video, performance.now());
            const landmarks = result.landmarks?.[0];
            if (landmarks && landmarks.length >= 21) {
              // Draw landmarks locally
              ctx.fillStyle = '#00E5FF';
              for (const lm of landmarks) {
                ctx.beginPath();
                ctx.arc((1 - lm.x) * canvas.width, lm.y * canvas.height, 4, 0, Math.PI * 2);
                ctx.fill();
              }

              const wrist = landmarks[0];
              const thumbTip = landmarks[4];
              const indexTip = landmarks[8];
              const middleTip = landmarks[12];
              const ringTip = landmarks[16];

              const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
              const avgTipDist =
                (Math.hypot(indexTip.x - wrist.x, indexTip.y - wrist.y) +
                  Math.hypot(middleTip.x - wrist.x, middleTip.y - wrist.y) +
                  Math.hypot(ringTip.x - wrist.x, ringTip.y - wrist.y)) /
                3;

              const nextGesture: GestureState = {
                palmOpen: avgTipDist > 0.36,
                fistClosed: avgTipDist < 0.2,
                handX: Math.max(0, Math.min(1, 1 - wrist.x)),
                handY: Math.max(0, Math.min(1, wrist.y)),
                pinch: Math.max(0.2, Math.min(1, pinchDist * 4.5)),
                confidence: 0.95,
              };
              setGesture(nextGesture);
              applyGestureToAudio(nextGesture);
            }
          }
          rafId = requestAnimationFrame(detectLoop);
        };
        rafId = requestAnimationFrame(detectLoop);
      } catch (err) {
        setModelStatus('fallback');
        setCameraError(
          err instanceof Error
            ? `Webcam unavailable (${err.message}). Use the interactive Touch/Keyboard Gesture Pad below.`
            : 'Webcam permission denied. Use the interactive Touch/Keyboard Gesture Pad below.'
        );
        setCameraActive(false);
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [cameraActive]);

  const handlePadPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1 && e.pointerType === 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const next: GestureState = {
      ...gesture,
      handX: x,
      handY: y,
      confidence: 1,
    };
    setGesture(next);
    applyGestureToAudio(next);
  };

  return (
    <div className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
            Air DJ Gesture Console
          </h1>
          <p className="text-sm text-[#9495A8]">
            Control filters, echo, crossfader, and Beat Drops hands-free via local webcam landmarks or the interactive touch XY pad. Frames never leave your device.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCameraActive((v) => !v)}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
            cameraActive
              ? 'bg-[#FF2D95] text-white'
              : 'bg-[#8B5CF6] hover:bg-[#7C3AED] text-white'
          }`}
        >
          {cameraActive ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
          {cameraActive ? 'Turn Camera Off' : 'Enable Webcam Air DJ'}
        </button>
      </div>

      {cameraError && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
          {cameraError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Webcam Viewport & Calibration */}
        <section className="rounded-2xl bg-[#141522] border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#F8FAFC] flex items-center gap-2">
              <Hand className="w-4 h-4 text-[#B6FF00]" />
              Local Hand Landmark Sensor
            </span>
            <span className="font-mono text-[#00E5FF]">
              {modelStatus === 'ready'
                ? 'Tracking Active'
                : modelStatus === 'loading'
                ? 'Loading MediaPipe...'
                : 'Touch / Key Mode'}
            </span>
          </div>

          <div className="relative aspect-video rounded-xl bg-[#080910] border border-white/10 overflow-hidden flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover -scale-x-100 ${cameraActive ? 'block' : 'hidden'}`}
            />
            <canvas
              ref={overlayRef}
              width={640}
              height={360}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
            {!cameraActive && (
              <div className="text-center p-6 space-y-2">
                <Camera className="w-8 h-8 text-[#9495A8] mx-auto" />
                <div className="text-sm font-medium text-[#F8FAFC]">Camera is Off</div>
                <p className="text-xs text-[#9495A8] max-w-xs">
                  Enable your webcam to track hand landmarks locally, or use the interactive XY Gesture Pad on the right.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/10 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between text-[#9495A8]">
                <span>Smoothing</span>
                <span className="font-mono text-[#F8FAFC]">{Math.round(smoothing * 100)}%</span>
              </div>
              <input
                type="range"
                aria-label="Gesture Smoothing"
                min={0.2}
                max={0.92}
                step={0.04}
                value={smoothing}
                onChange={(e) => setSmoothing(Number(e.target.value))}
                className="w-full vibe-slider"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[#9495A8]">
                <span>Confidence Threshold</span>
                <span className="font-mono text-[#F8FAFC]">{Math.round(minConfidence * 100)}%</span>
              </div>
              <input
                type="range"
                aria-label="Gesture Confidence"
                min={0.3}
                max={0.95}
                step={0.05}
                value={minConfidence}
                onChange={(e) => setMinConfidence(Number(e.target.value))}
                className="w-full vibe-slider"
              />
            </div>
          </div>
        </section>

        {/* Right: Touch/Pointer Fallback XY Pad & Gesture Triggers */}
        <section className="rounded-2xl bg-[#141522] border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#F8FAFC] flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#00E5FF]" />
              Interactive XY Gesture Pad (Touch / Mouse)
            </span>
            <span className="font-mono tabular-nums text-[#B6FF00]">
              Filter: {project.effects.lowpassHz} Hz
            </span>
          </div>

          <div
            role="application"
            aria-label="Air DJ XY Control Surface"
            onPointerDown={handlePadPointer}
            onPointerMove={handlePadPointer}
            className="relative h-56 rounded-xl bg-[#080910] border border-white/15 cursor-crosshair overflow-hidden select-none"
          >
            <div className="absolute inset-0 grid grid-cols-4 grid-rows-4 pointer-events-none">
              {Array.from({ length: 16 }).map((_, i) => (
                <div key={i} className="border border-white/5" />
              ))}
            </div>
            <div
              className="absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full bg-[#00E5FF]/30 border-2 border-[#00E5FF] pointer-events-none"
              style={{ left: `${gesture.handX * 100}%`, top: `${gesture.handY * 100}%` }}
            />
            <div className="absolute bottom-2 left-3 text-[11px] text-[#9495A8] pointer-events-none">
              X: Crossfader ({Math.round(gesture.handX * 100)}%) · Y: Low-Pass Intensity
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                const nextDelay = project.effects.delayWet > 0.25 ? 0.12 : 0.45;
                setEffects({ delayWet: nextDelay });
                addToast(`Open Palm Trigger: Echo ${nextDelay > 0.25 ? 'On' : 'Subtle'}`, 'info');
              }}
              className="py-3 px-3 rounded-xl bg-[#1C1D2A] hover:bg-[#25273A] border border-white/10 text-xs font-semibold text-[#F8FAFC]"
            >
              Open Palm: Toggle Echo FX
            </button>
            <button
              type="button"
              onClick={() => void forceBeatDrop()}
              className="inline-flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-[#FF2D95] hover:bg-[#E11D74] text-xs font-semibold text-white"
            >
              <Zap className="w-4 h-4" />
              Closed Fist: Beat Drop
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
