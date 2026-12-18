import React, { useEffect, useRef, useState } from 'react';
import { Language, Module1State } from '../types/lab';
import { Translations } from '../i18n/translations';
import {
  formatFrequency,
  formatWavelength,
  freqToSpectrumNorm,
  getAcousticBand,
  MEDIUM_PRESETS,
  spectrumNormToFreq,
} from '../utils/physics';

interface Module1StageProps {
  lang: Language;
  t: Translations;
  state: Module1State;
  onFrequencyChange: (freq: number) => void;
}

interface ParticleSeed {
  rx: number; // 0..1 base horizontal
  ry: number; // 0..1 vertical
  size: number;
  phaseJitter: number;
}

function createParticleSeeds(count: number): ParticleSeed[] {
  const seeds: ParticleSeed[] = [];
  const cols = 38;
  const rows = Math.ceil(count / cols);
  let s = 1337;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (seeds.length >= count) break;
      const baseRx = (c + 0.5 + (rand() - 0.5) * 0.55) / cols;
      const baseRy = (r + 0.5 + (rand() - 0.5) * 0.58) / rows;
      seeds.push({
        rx: Math.max(0.015, Math.min(0.985, baseRx)),
        ry: Math.max(0.06, Math.min(0.94, baseRy)),
        size: 2.3 + rand() * 1.4,
        phaseJitter: rand() * Math.PI * 2,
      });
    }
  }
  return seeds;
}

const PARTICLE_SEEDS = createParticleSeeds(380);

export const Module1Stage: React.FC<Module1StageProps> = ({
  lang,
  t,
  state,
  onFrequencyChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  const tRef = useRef(t);
  const langRef = useRef(lang);
  const draggingRef = useRef(false);
  const spectrumRectRef = useRef({ x: 40, y: 46, w: 600, h: 66 });
  const [cursorStyle, setCursorStyle] = useState<'default' | 'ew-resize'>('default');

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    tRef.current = t;
    langRef.current = lang;
  }, [t, lang]);

  const updateFreqFromClientX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const sr = spectrumRectRef.current;
    const norm = Math.max(0, Math.min(1, (x - sr.x) / sr.w));
    const nextFreq = spectrumNormToFreq(norm);
    onFrequencyChange(nextFreq);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const sr = spectrumRectRef.current;
    if (x >= sr.x - 12 && x <= sr.x + sr.w + 12 && y >= sr.y - 18 && y <= sr.y + sr.h + 26) {
      draggingRef.current = true;
      canvas.setPointerCapture(e.pointerId);
      updateFreqFromClientX(e.clientX);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const sr = spectrumRectRef.current;

    if (draggingRef.current) {
      updateFreqFromClientX(e.clientX);
      return;
    }

    const overSpectrum =
      x >= sr.x - 10 && x <= sr.x + sr.w + 10 && y >= sr.y - 16 && y <= sr.y + sr.h + 24;
    setCursorStyle(overSpectrum ? 'ew-resize' : 'default');
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingRef.current) {
      draggingRef.current = false;
      try {
        canvasRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || 720;
    let height = container.clientHeight || 560;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(320, container.clientWidth);
      height = Math.max(480, container.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let phase = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    };

    const formatRulerTick = (meters: number): string => {
      if (meters === 0) return '0';
      if (meters >= 10) return `${meters.toFixed(0)} m`;
      if (meters >= 1) return `${meters.toFixed(2)} m`;
      if (meters >= 0.01) return `${(meters * 100).toFixed(1)} cm`;
      return `${(meters * 1000).toFixed(1)} mm`;
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const tr = tRef.current;
      const medium = MEDIUM_PRESETS[s.mediumId];
      const v = medium.speed;
      const f = s.frequency;
      const lambda = v / f;
      const band = getAcousticBand(f);

      // Visual wave propagation speed scales naturally with medium speed and frequency
      const logF = Math.log10(f);
      const visualOmega = 2.6 + ((logF - Math.log10(5)) / 4) * 9.5;
      if (!s.isPaused) {
        phase += dt * visualOmega;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Clean white scientific canvas stage backdrop
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      const padX = Math.max(20, Math.min(34, width * 0.04));

      // ============================================================
      // TOP STRIP: LOGARITHMIC ACOUSTIC SPECTRUM BAR (1 Hz - 100 kHz)
      // ============================================================
      const topY = 20;
      ctx.fillStyle = '#020617';
      ctx.font = `700 13px "Hind Siliguri", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(tr.m1.spectrumTitle, padX, topY);

      ctx.fillStyle = '#64748b';
      ctx.font = `500 11.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(tr.m1.spectrumHint, width - padX, topY + 1);

      const barX = padX;
      const barY = topY + 28;
      const barW = width - padX * 2;
      const barH = 62;
      spectrumRectRef.current = { x: barX, y: barY, w: barW, h: barH };

      const x20 = barX + freqToSpectrumNorm(20) * barW;
      const x20k = barX + freqToSpectrumNorm(20000) * barW;

      // Clipped rounded spectrum strip
      ctx.save();
      drawRoundedRect(barX, barY, barW, barH, 12);
      ctx.clip();

      // Zone 1: Infrasound (1 - 20 Hz) — Amber
      const infraGrad = ctx.createLinearGradient(barX, barY, x20, barY);
      infraGrad.addColorStop(0, '#fef3c7');
      infraGrad.addColorStop(1, '#fde68a');
      ctx.fillStyle = infraGrad;
      ctx.fillRect(barX, barY, x20 - barX, barH);

      // Zone 2: Audible (20 - 20,000 Hz) — Emerald Green
      const audGrad = ctx.createLinearGradient(x20, barY, x20k, barY);
      audGrad.addColorStop(0, '#d1fae5');
      audGrad.addColorStop(0.5, '#a7f3d0');
      audGrad.addColorStop(1, '#6ee7b7');
      ctx.fillStyle = audGrad;
      ctx.fillRect(x20, barY, x20k - x20, barH);

      // Zone 3: Ultrasound (20,000 - 100,000 Hz) — Sky Blue
      const ultraGrad = ctx.createLinearGradient(x20k, barY, barX + barW, barY);
      ultraGrad.addColorStop(0, '#bae6fd');
      ultraGrad.addColorStop(1, '#7dd3fc');
      ctx.fillStyle = ultraGrad;
      ctx.fillRect(x20k, barY, barX + barW - x20k, barH);

      // Crisp zone dividers at 20 Hz and 20 kHz
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x20, barY);
      ctx.lineTo(x20, barY + barH);
      ctx.moveTo(x20k, barY);
      ctx.lineTo(x20k, barY + barH);
      ctx.stroke();
      ctx.setLineDash([]);

      // Zone Titles & Animal/Application Markers inside bar
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Infrasound zone text
      const infraCenter = (barX + x20) / 2;
      ctx.fillStyle = '#92400e';
      ctx.font = `700 11.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(langRef.current === 'bn' ? 'শব্দেতর' : 'Infrasound', infraCenter, barY + 21);
      ctx.font = `500 10.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(tr.m1.markers.elephant, infraCenter, barY + 41);

      // Audible zone text
      const audCenter = (x20 + x20k) / 2;
      ctx.fillStyle = '#065f46';
      ctx.font = `700 12.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(
        langRef.current === 'bn' ? 'শ্রাব্য শব্দ (20 Hz – 20 kHz)' : 'Audible Range (20 Hz – 20 kHz)',
        audCenter,
        barY + 21
      );
      ctx.font = `500 11px "Hind Siliguri", "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(
        langRef.current === 'bn'
          ? 'মানুষের কণ্ঠস্বর · সুরশলাকা · সংগীত'
          : 'Human Voice · Tuning Fork · Music',
        audCenter,
        barY + 42
      );

      // Ultrasound zone text
      const ultraCenter = (x20k + barX + barW) / 2;
      ctx.fillStyle = '#075985';
      ctx.font = `700 11.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(langRef.current === 'bn' ? 'শব্দোত্তর' : 'Ultrasound', ultraCenter, barY + 21);
      ctx.font = `500 10.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(tr.m1.markers.batSonar, ultraCenter, barY + 41);

      ctx.restore();

      // Spectrum Outer Frame
      drawRoundedRect(barX, barY, barW, barH, 12);
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Logarithmic Scale Ticks below bar
      const ticks = [
        { val: 1, label: '1 Hz' },
        { val: 10, label: '10' },
        { val: 20, label: '20 Hz', emphasis: true },
        { val: 100, label: '100' },
        { val: 1000, label: '1 kHz' },
        { val: 10000, label: '10 kHz' },
        { val: 20000, label: '20 kHz', emphasis: true },
        { val: 100000, label: '100 kHz' },
      ];

      ticks.forEach((tk) => {
        const tx = barX + freqToSpectrumNorm(tk.val) * barW;
        ctx.strokeStyle = tk.emphasis ? '#0f172a' : '#94a3b8';
        ctx.lineWidth = tk.emphasis ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(tx, barY + barH);
        ctx.lineTo(tx, barY + barH + (tk.emphasis ? 7 : 5));
        ctx.stroke();

        ctx.fillStyle = tk.emphasis ? '#020617' : '#64748b';
        ctx.font = `${tk.emphasis ? '700' : '500'} 10.5px "IBM Plex Mono", monospace`;
        ctx.textAlign = tk.val === 1 ? 'left' : tk.val === 100000 ? 'right' : 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(tk.label, tx, barY + barH + 9);
      });

      // Draggable Frequency Cursor on Spectrum Bar
      const cursorX = barX + freqToSpectrumNorm(f) * barW;
      const bandColor =
        band === 'infrasound' ? '#d97706' : band === 'audible' ? '#059669' : '#0284c7';

      ctx.save();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cursorX, barY - 6);
      ctx.lineTo(cursorX, barY + barH + 5);
      ctx.stroke();

      // Top pointer diamond/knob
      ctx.fillStyle = bandColor;
      ctx.beginPath();
      ctx.arc(cursorX, barY - 7, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Floating numeric readout pill centered on cursor (clamped inside bar)
      const pillText = formatFrequency(f);
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      const pillW = ctx.measureText(pillText).width + 16;
      const pillX = Math.max(barX, Math.min(barX + barW - pillW, cursorX - pillW / 2));
      const pillY = barY + barH - 22;

      drawRoundedRect(pillX, pillY, pillW, 20, 6);
      ctx.fillStyle = '#020617';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillText, pillX + pillW / 2, pillY + 10.5);
      ctx.restore();

      // ============================================================
      // BOTTOM MAIN STAGE: LONGITUDINAL SOUND WAVE TUNNEL
      // ============================================================
      const sectionTop = barY + barH + 38;

      // Subtle section hairline
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, sectionTop - 10);
      ctx.lineTo(width - padX, sectionTop - 10);
      ctx.stroke();

      // Tunnel Heading & Active Medium Callout
      ctx.fillStyle = '#020617';
      ctx.font = `700 13.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(tr.m1.tunnelTitle, padX, sectionTop + 2);

      const mediumReadout = `v = ${v} m/s · λ = ${formatWavelength(lambda)}`;
      ctx.fillStyle = '#059669';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(mediumReadout, width - padX, sectionTop + 3);

      // Compute Tunnel Geometry
      const speakerW = 54;
      const tunnelX = padX + speakerW + 10;
      const tunnelW = Math.max(220, width - padX - tunnelX);
      const tunnelY = sectionTop + 62;
      const tunnelH = Math.max(175, Math.min(275, height - tunnelY - 72));

      // Map physical wavelength lambda smoothly to visual cycles in tunnel
      // Shorter lambda -> more waves packed tightly; longer lambda -> fewer, wider waves.
      const logLambda = Math.log10(Math.max(0.004, Math.min(400, lambda)));
      // logLambda ranges from ~ -2.2 (6.6mm) to ~ 2.48 (300m)
      const normShortness = Math.max(0, Math.min(1, (2.3 - logLambda) / 4.5));
      const visualCycles = 1.45 + normShortness * 5.2; // 1.45 cycles up to 6.65 cycles
      const lambdaPx = tunnelW / visualCycles;
      const tunnelPhysicalMeters = visualCycles * lambda;

      // Speaker Housing & Oscillating Diaphragm on the Left
      const speakerY = tunnelY + 12;
      const speakerH = tunnelH - 24;
      const diaphragmShift = Math.cos(-phase) * 7;

      // Speaker magnet back box
      drawRoundedRect(padX, speakerY + speakerH * 0.24, 24, speakerH * 0.52, 6);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Speaker cone trapezoid
      ctx.beginPath();
      ctx.moveTo(padX + 24, speakerY + speakerH * 0.28);
      ctx.lineTo(padX + speakerW - 4 + diaphragmShift, speakerY + 4);
      ctx.lineTo(padX + speakerW - 4 + diaphragmShift, speakerY + speakerH - 4);
      ctx.lineTo(padX + 24, speakerY + speakerH * 0.72);
      ctx.closePath();
      const coneGrad = ctx.createLinearGradient(padX + 24, speakerY, padX + speakerW, speakerY);
      coneGrad.addColorStop(0, '#475569');
      coneGrad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = coneGrad;
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Speaker active vibrating membrane line
      ctx.strokeStyle = bandColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(padX + speakerW - 3 + diaphragmShift, speakerY + 4);
      ctx.lineTo(padX + speakerW - 3 + diaphragmShift, speakerY + speakerH - 4);
      ctx.stroke();

      // Wave Tunnel Container
      ctx.save();
      drawRoundedRect(tunnelX, tunnelY, tunnelW, tunnelH, 14);
      ctx.fillStyle = s.mediumId === 'water' ? '#f0f9ff' : '#f8fafc';
      ctx.fill();
      ctx.clip();

      // Pressure-Density Shimmer Bands (Compression highlights & Rarefaction calm)
      const k = (Math.PI * 2) / lambdaPx;
      const bandSteps = 90;
      const stepW = tunnelW / bandSteps;
      for (let i = 0; i < bandSteps; i++) {
        const px = i * stepW;
        // Displacement u = A sin(kx - phase) => compression (-du/dx) proportional to -cos(kx - phase)
        // Let compression peak where cos(kx - phase) = +1 so we define u = -A sin(kx - phase)
        const pressure = Math.cos(k * px - phase); // +1 compression, -1 rarefaction
        if (pressure > 0) {
          const alpha = pressure * 0.16;
          ctx.fillStyle =
            band === 'infrasound'
              ? `rgba(217, 119, 6, ${alpha})`
              : band === 'audible'
                ? `rgba(5, 150, 105, ${alpha})`
                : `rgba(2, 132, 199, ${alpha})`;
          ctx.fillRect(tunnelX + px, tunnelY, stepW + 1, tunnelH);
        }
      }

      // Subtle centerline reference
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(tunnelX, tunnelY + tunnelH / 2);
      ctx.lineTo(tunnelX + tunnelW, tunnelY + tunnelH / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Animated Air/Water Particles (Longitudinal Oscillation)
      const maxAmp = Math.min(20, lambdaPx * 0.23);
      for (let i = 0; i < PARTICLE_SEEDS.length; i++) {
        const p = PARTICLE_SEEDS[i];
        const eqX = p.rx * tunnelW;
        // u(x,t) = -A * sin(kx - phase) -> -du/dx = A*k*cos(kx - phase) => max density at cos = +1!
        const disp = -maxAmp * Math.sin(k * eqX - phase);
        const densityFactor = Math.cos(k * eqX - phase); // +1 at compression, -1 at rarefaction

        const drawX = tunnelX + eqX + disp;
        const drawY = tunnelY + p.ry * tunnelH + Math.sin(phase * 0.35 + p.phaseJitter) * 1.1;

        if (drawX < tunnelX + 3 || drawX > tunnelX + tunnelW - 3) continue;

        const isCompressed = densityFactor > 0.35;
        ctx.beginPath();
        ctx.arc(drawX, drawY, p.size + (isCompressed ? 0.45 : 0), 0, Math.PI * 2);
        if (isCompressed) {
          ctx.fillStyle =
            band === 'infrasound'
              ? '#b45309'
              : band === 'audible'
                ? '#047857'
                : '#0369a1';
        } else if (densityFactor < -0.35) {
          ctx.fillStyle = s.mediumId === 'water' ? '#7dd3fc' : '#94a3b8';
        } else {
          ctx.fillStyle = s.mediumId === 'water' ? '#0284c7' : '#475569';
        }
        ctx.fill();
      }

      // Optional Smooth Pressure-Wave Sine Overlay
      if (s.showWaveOverlay) {
        ctx.beginPath();
        const midY = tunnelY + tunnelH / 2;
        const waveAmpY = tunnelH * 0.34;
        for (let px = 0; px <= tunnelW; px += 3) {
          const pressure = Math.cos(k * px - phase);
          const wy = midY - pressure * waveAmpY;
          if (px === 0) ctx.moveTo(tunnelX + px, wy);
          else ctx.lineTo(tunnelX + px, wy);
        }
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.78)';
        ctx.lineWidth = 2.25;
        ctx.stroke();
      }

      ctx.restore();

      // Tunnel Glass Border
      drawRoundedRect(tunnelX, tunnelY, tunnelW, tunnelH, 14);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.stroke();

      // ============================================================
      // LIVE WAVELENGTH (λ) DIMENSION BRACKET ABOVE TUNNEL
      // ============================================================
      // Find two consecutive compression peaks (where k*x - phase = 2*pi*n) inside the tunnel
      const phaseMod = ((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      let firstPeakX = (phaseMod / (Math.PI * 2)) * lambdaPx;
      if (firstPeakX < 26 && firstPeakX + lambdaPx * 2 < tunnelW - 10) {
        firstPeakX += lambdaPx;
      }
      const secondPeakX = firstPeakX + lambdaPx;

      // Also locate a rarefaction trough between the two peaks
      const troughX = firstPeakX + lambdaPx / 2;

      if (secondPeakX <= tunnelW - 8) {
        const bx1 = tunnelX + firstPeakX;
        const bx2 = tunnelX + secondPeakX;
        const bracketY = tunnelY - 22;

        // Vertical guide stems down to tunnel top
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(bx1, bracketY);
        ctx.lineTo(bx1, tunnelY + 6);
        ctx.moveTo(bx2, bracketY);
        ctx.lineTo(bx2, tunnelY + 6);
        ctx.stroke();
        ctx.setLineDash([]);

        // Main horizontal bracket arrow
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(bx1, bracketY);
        ctx.lineTo(bx2, bracketY);
        // Left arrowhead
        ctx.moveTo(bx1 + 7, bracketY - 4.5);
        ctx.lineTo(bx1, bracketY);
        ctx.lineTo(bx1 + 7, bracketY + 4.5);
        // Right arrowhead
        ctx.moveTo(bx2 - 7, bracketY - 4.5);
        ctx.lineTo(bx2, bracketY);
        ctx.lineTo(bx2 - 7, bracketY + 4.5);
        ctx.stroke();

        // Crisp λ value badge centered on bracket
        const lamLabel = `λ = ${formatWavelength(lambda)}`;
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        const lWidth = ctx.measureText(lamLabel).width + 16;
        const lMid = (bx1 + bx2) / 2;
        drawRoundedRect(lMid - lWidth / 2, bracketY - 12, lWidth, 22, 6);
        ctx.fillStyle = '#059669';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lamLabel, lMid, bracketY - 0.5);

        // Compression & Rarefaction micro-markers inside tunnel top edge
        ctx.font = '700 10.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#065f46';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(tr.m1.compression, bx1, tunnelY + 8);

        if (troughX > 36 && troughX < tunnelW - 36) {
          ctx.fillStyle = '#64748b';
          ctx.fillText(tr.m1.rarefaction, tunnelX + troughX, tunnelY + 8);
        }
      }

      // ============================================================
      // CALIBRATED METRIC RULER BELOW TUNNEL
      // ============================================================
      const rulerY = tunnelY + tunnelH + 14;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tunnelX, rulerY);
      ctx.lineTo(tunnelX + tunnelW, rulerY);
      ctx.stroke();

      const majorDivs = 5;
      const minorPerMajor = 4;
      for (let i = 0; i <= majorDivs * minorPerMajor; i++) {
        const frac = i / (majorDivs * minorPerMajor);
        const rx = tunnelX + frac * tunnelW;
        const isMajor = i % minorPerMajor === 0;
        ctx.strokeStyle = isMajor ? '#0f172a' : '#94a3b8';
        ctx.lineWidth = isMajor ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(rx, rulerY);
        ctx.lineTo(rx, rulerY + (isMajor ? 10 : 5));
        ctx.stroke();

        if (isMajor) {
          const distMeters = frac * tunnelPhysicalMeters;
          ctx.fillStyle = '#334155';
          ctx.font = '600 10.5px "IBM Plex Mono", monospace';
          ctx.textAlign = i === 0 ? 'left' : i === majorDivs * minorPerMajor ? 'right' : 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(formatRulerTick(distMeters), rx, rulerY + 13);
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-[500px] lg:min-h-[580px] rounded-2xl overflow-hidden bg-white border border-sky-200 shadow-sm"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ cursor: cursorStyle, touchAction: 'none' }}
        className="block w-full h-full"
      />
    </div>
  );
};
