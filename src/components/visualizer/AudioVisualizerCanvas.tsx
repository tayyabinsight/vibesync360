import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../../audio/engine/VibeAudioEngine';
import { VisualThemeId, VisualizerMode } from '../../types/music';

interface AudioVisualizerCanvasProps {
  mode: VisualizerMode;
  theme: VisualThemeId;
  intensity?: number;
  quality?: 'auto' | 'high' | 'medium';
  reducedMotion?: boolean;
  beatDropActive?: boolean;
  className?: string;
}

const THEME_PALETTES: Record<VisualThemeId, [string, string, string]> = {
  'violet-pulse': ['#8B5CF6', '#00E5FF', '#FF2D95'],
  'karachi-gold': ['#F59E0B', '#FF2D95', '#B6FF00'],
  'cyber-cyan': ['#00E5FF', '#8B5CF6', '#B6FF00'],
  'neon-magenta': ['#FF2D95', '#8B5CF6', '#00E5FF'],
  'lime-acid': ['#B6FF00', '#00E5FF', '#8B5CF6'],
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  hueIdx: number;
}

export const AudioVisualizerCanvas: React.FC<AudioVisualizerCanvasProps> = ({
  mode,
  theme,
  intensity = 0.85,
  quality = 'auto',
  reducedMotion = false,
  beatDropActive = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ mode, theme, intensity, quality, reducedMotion, beatDropActive });

  useEffect(() => {
    propsRef.current = { mode, theme, intensity, quality, reducedMotion, beatDropActive };
  }, [mode, theme, intensity, quality, reducedMotion, beatDropActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: Particle[] = Array.from({ length: 120 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.002,
      vy: (Math.random() - 0.5) * 0.002,
      size: 1.5 + Math.random() * 2.5,
      hueIdx: Math.floor(Math.random() * 3),
    }));

    let rafId = 0;
    let phase = 0;
    let prevBass = 0;
    let beatPulse = 0;
    let slowFrames = 0;
    let scaleFactor = 1;
    let lastTs = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(200, Math.floor(rect.width * dpr));
      canvas.height = Math.max(120, Math.floor(rect.height * dpr));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const {
        mode: activeMode,
        theme: activeTheme,
        intensity: intVal,
        quality: qual,
        reducedMotion: reduced,
        beatDropActive: dropActive,
      } = propsRef.current;

      if (qual === 'auto') {
        if (dt > 0.032) slowFrames++;
        else slowFrames = Math.max(0, slowFrames - 1);
        scaleFactor = slowFrames > 15 ? 0.55 : 1;
      } else {
        scaleFactor = qual === 'medium' ? 0.65 : 1;
      }

      const w = canvas.width;
      const h = canvas.height;
      const colors = THEME_PALETTES[activeTheme] ?? THEME_PALETTES['violet-pulse'];

      // Read live audio frequency & waveform arrays
      const bands = audioEngine.getFrequencyBands();
      const fft = audioEngine.getFftData();
      const wave = audioEngine.getWaveformData();

      // Beat onset detection from real bass band jump
      if (bands.bass - prevBass > 0.14 && bands.bass > 0.35) {
        beatPulse = 1;
      }
      prevBass = bands.bass;
      beatPulse = Math.max(0, beatPulse - dt * 3.5);

      const effectiveDrop = dropActive ? 1.45 : 1;
      const bass = Math.min(1.5, bands.bass * intVal * effectiveDrop);
      const mid = Math.min(1.5, bands.mid * intVal);
      const high = Math.min(1.5, bands.high * intVal);

      if (!reduced) {
        phase += dt * (0.8 + mid * 2.2);
      }

      // Background clear with subtle motion trail
      ctx.fillStyle = reduced ? '#080910' : 'rgba(8, 9, 16, 0.28)';
      ctx.fillRect(0, 0, w, h);

      if (dropActive) {
        ctx.fillStyle = 'rgba(0, 229, 255, 0.08)';
        ctx.fillRect(0, 0, w, h);
      }

      const cx = w / 2;
      const cy = h / 2;

      if (activeMode === 'particle-galaxy') {
        const count = Math.floor(particles.length * scaleFactor);
        for (let i = 0; i < count; i++) {
          const p = particles[i];
          if (!reduced) {
            const speedMult = 1 + mid * 4 + high * 3;
            p.x += p.vx * speedMult;
            p.y += p.vy * speedMult;
            if (p.x < 0 || p.x > 1) p.vx *= -1;
            if (p.y < 0 || p.y > 1) p.vy *= -1;
          }
          const px = p.x * w;
          const py = p.y * h;
          const radius = p.size * (1 + bass * 2.2 + beatPulse * 1.4);
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fillStyle = colors[p.hueIdx];
          ctx.fill();
        }
        // Central bass halo
        const coreR = Math.min(w, h) * (0.12 + bass * 0.18 + beatPulse * 0.05);
        ctx.beginPath();
        ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
        ctx.strokeStyle = colors[1];
        ctx.lineWidth = 2.5 + bass * 4;
        ctx.stroke();
      } else if (activeMode === 'radial-spectrum') {
        const bars = Math.floor(48 * scaleFactor);
        const baseR = Math.min(w, h) * (0.18 + bass * 0.06);
        for (let i = 0; i < bars; i++) {
          const binIdx = Math.floor((i / bars) * 48);
          const db = fft[binIdx] ?? -90;
          const mag = Math.max(0.05, Math.min(1, (db + 90) / 70)) * intVal;
          const angle = (i / bars) * Math.PI * 2 + phase * 0.25;
          const len = mag * Math.min(w, h) * 0.26;
          const x1 = cx + Math.cos(angle) * baseR;
          const y1 = cy + Math.sin(angle) * baseR;
          const x2 = cx + Math.cos(angle) * (baseR + len);
          const y2 = cy + Math.sin(angle) * (baseR + len);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = colors[i % 3];
          ctx.lineWidth = Math.max(2, (w / bars) * 0.35);
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      } else if (activeMode === 'neon-tunnel') {
        const rings = Math.floor(14 * scaleFactor);
        for (let i = 0; i < rings; i++) {
          const t = ((i / rings) + (reduced ? 0 : (phase * 0.22) % 1)) % 1;
          const radius = Math.pow(t, 1.8) * Math.max(w, h) * 0.72 * (1 + bass * 0.12);
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.strokeStyle = colors[i % 3];
          ctx.globalAlpha = Math.max(0.1, 1 - t * 0.75);
          ctx.lineWidth = 2 + beatPulse * 3;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (activeMode === 'waveform-mountains') {
        const layers = 3;
        for (let l = 0; l < layers; l++) {
          ctx.beginPath();
          const yOffset = h * (0.45 + l * 0.14);
          ctx.moveTo(0, h);
          for (let i = 0; i < wave.length; i++) {
            const x = (i / (wave.length - 1)) * w;
            const amp = (wave[i] ?? 0) * h * 0.28 * intVal + Math.sin(i * 0.18 + phase + l) * (10 + mid * 24);
            ctx.lineTo(x, yOffset - amp);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.strokeStyle = colors[l];
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = `${colors[l]}18`;
          ctx.fill();
        }
      } else if (activeMode === 'cyber-grid') {
        const horizonY = h * 0.44;
        ctx.strokeStyle = colors[0];
        ctx.lineWidth = 1.4;
        const cols = 14;
        for (let i = -cols; i <= cols; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 24, horizonY);
          ctx.lineTo(cx + i * 160, h);
          ctx.stroke();
        }
        for (let r = 0; r < 10; r++) {
          const z = ((r / 10) + (reduced ? 0 : (phase * 0.4) % 1)) % 1;
          const y = horizonY + Math.pow(z, 2) * (h - horizonY);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.strokeStyle = colors[1];
          ctx.stroke();
        }
        // Audio-reactive sun
        const sunR = Math.min(w, h) * (0.14 + bass * 0.08);
        ctx.beginPath();
        ctx.arc(cx, horizonY - sunR * 0.4, sunR, Math.PI, 0);
        ctx.fillStyle = colors[2];
        ctx.fill();
      } else if (activeMode === 'liquid-pulse') {
        const points = 64;
        for (let ring = 0; ring < 3; ring++) {
          ctx.beginPath();
          const baseR = Math.min(w, h) * (0.16 + ring * 0.08 + bass * 0.08);
          for (let i = 0; i <= points; i++) {
            const a = (i / points) * Math.PI * 2;
            const waveSample = wave[i % wave.length] ?? 0;
            const wobble = Math.sin(a * 4 + phase * (1 + ring * 0.4)) * (12 + mid * 30) + waveSample * 45 * intVal;
            const r = baseR + wobble;
            const x = cx + Math.cos(a) * r;
            const y = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.strokeStyle = colors[ring];
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      } else {
        // concert-stage
        const beamCount = 6;
        for (let b = 0; b < beamCount; b++) {
          const originX = (w / (beamCount + 1)) * (b + 1);
          const sway = Math.sin(phase * 1.2 + b) * (w * 0.14) * (0.5 + mid);
          ctx.beginPath();
          ctx.moveTo(originX, 0);
          ctx.lineTo(originX + sway - 70, h);
          ctx.lineTo(originX + sway + 70, h);
          ctx.closePath();
          ctx.fillStyle = `${colors[b % 3]}${beatPulse > 0.35 ? '30' : '16'}`;
          ctx.fill();
        }
        // Bottom EQ stage floor
        const bars = 32;
        const bw = w / bars;
        for (let i = 0; i < bars; i++) {
          const db = fft[i] ?? -90;
          const mag = Math.max(0.05, Math.min(1, (db + 90) / 70)) * intVal;
          const bh = mag * h * 0.35;
          ctx.fillStyle = colors[i % 3];
          ctx.fillRect(i * bw + 2, h - bh, bw - 4, bh);
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="audio-visualizer-canvas"
      className={`block w-full h-full ${className}`}
    />
  );
};
