import React, { useEffect, useRef } from 'react';
import { Language, Module3State } from '../types/lab';
import { Translations } from '../i18n/translations';
import { computeArrivalTime, formatTimeSeconds, RACE_MEDIA } from '../utils/physics';

interface Module3StageProps {
  lang: Language;
  t: Translations;
  state: Module3State;
  onRaceFinish?: () => void;
}

interface JarMolecule {
  angle: number;
  radiusFrac: number;
  yFrac: number; // 0 (top dome) to 1 (base)
  vx: number;
  vy: number;
  threshold: number; // 0..1 visible if pressureAtm >= threshold
}

interface SoundRing {
  radius: number;
  maxRadius: number;
  strength: number; // snapshot of pressureAtm when emitted
}

function createJarMolecules(count: number): JarMolecule[] {
  const arr: JarMolecule[] = [];
  let s = 9001;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const dir = rand() * Math.PI * 2;
    arr.push({
      angle: rand() * Math.PI * 2,
      radiusFrac: (rand() - 0.5) * 1.78, // -0.89..+0.89 of jar half-width
      yFrac: 0.14 + rand() * 0.82,
      vx: Math.cos(dir) * (0.25 + rand() * 0.3),
      vy: Math.sin(dir) * (0.25 + rand() * 0.3),
      threshold: (i + 0.5) / count,
    });
  }
  return arr;
}

export const Module3Stage: React.FC<Module3StageProps> = ({ lang, t, state }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  const tRef = useRef(t);
  const langRef = useRef(lang);

  const raceTimeRef = useRef(0);
  const raceActiveRef = useRef(true);
  const lastTriggerRef = useRef(state.raceTrigger);

  const jarMoleculesRef = useRef<JarMolecule[]>(createJarMolecules(90));
  const ringsRef = useRef<SoundRing[]>([]);
  const lastPressureRef = useRef(state.pressureAtm);

  useEffect(() => {
    stateRef.current = state;
    if (state.raceTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = state.raceTrigger;
      raceTimeRef.current = 0;
      raceActiveRef.current = true;
    }
  }, [state]);

  useEffect(() => {
    tRef.current = t;
    langRef.current = lang;
  }, [t, lang]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || 740;
    let height = container.clientHeight || 560;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(320, container.clientWidth);
      height = Math.max(500, container.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let lastTime = performance.now();
    let bellClock = 0;
    let ringEmitAccum = 0;
    let rafId = 0;

    const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    };

    const drawRaceView = (dt: number) => {
      const s = stateRef.current;
      const tr = tRef.current;
      const isBn = langRef.current === 'bn';

      const maxTimeNeeded = s.distance / 343; // Air finishes last
      const timeScale = s.slowMotion ? 0.25 : 1.0;

      if (raceActiveRef.current) {
        raceTimeRef.current += dt * timeScale;
        if (raceTimeRef.current >= maxTimeNeeded + 0.15) {
          raceTimeRef.current = maxTimeNeeded;
          raceActiveRef.current = false;
        }
      }

      const simT = raceTimeRef.current;
      const padX = Math.max(18, Math.min(30, width * 0.038));

      // Header Row inside Canvas
      ctx.fillStyle = '#020617';
      ctx.font = '700 13.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(tr.m3.stageTitleRace, padX, 18);

      // Live Stopwatch Readout
      const clockText = `t = ${simT.toFixed(3)} s  ·  d = ${s.distance} m`;
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      const cw = ctx.measureText(clockText).width + 20;
      drawRoundedRect(width - padX - cw, 13, cw, 26, 8);
      ctx.fillStyle = '#f0f9ff';
      ctx.fill();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#0369a1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(clockText, width - padX - cw / 2, 26);

      // Distance scale bar across top of tracks
      const trackStartX = padX + 26;
      const trackEndX = width - padX - 24;
      const trackW = Math.max(180, trackEndX - trackStartX);
      const rulerY = 56;

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(trackStartX, rulerY);
      ctx.lineTo(trackEndX, rulerY);
      ctx.stroke();

      for (let i = 0; i <= 4; i++) {
        const frac = i / 4;
        const rx = trackStartX + frac * trackW;
        ctx.strokeStyle = '#64748b';
        ctx.beginPath();
        ctx.moveTo(rx, rulerY - 4);
        ctx.lineTo(rx, rulerY + 4);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = '600 10.5px "IBM Plex Mono", monospace';
        ctx.textAlign = i === 0 ? 'left' : i === 4 ? 'right' : 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${Math.round(frac * s.distance)} m`, rx, rulerY - 6);
      }

      // 4 Parallel Material Lanes
      const lanesTop = 74;
      const availableH = height - lanesTop - 22;
      const laneGap = 14;
      const laneH = Math.max(82, (availableH - laneGap * 3) / 4);

      const rankLabels = [tr.m3.arrivalRank1, tr.m3.arrivalRank2, tr.m3.arrivalRank3, tr.m3.noArrival];

      RACE_MEDIA.forEach((med, idx) => {
        const ly = lanesTop + idx * (laneH + laneGap);
        const arrival = computeArrivalTime(s.distance, med.speed);
        const progress = med.speed > 0 ? Math.min(1, (med.speed * simT) / s.distance) : 0;
        const arrived = arrival !== null && simT >= arrival - 0.0005;

        // Lane Card Container
        drawRoundedRect(padX, ly, width - padX * 2, laneH, 12);
        ctx.fillStyle = med.id === 'vacuum' ? '#0f172a' : '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = arrived ? med.accentColor : med.id === 'vacuum' ? '#334155' : '#bae6fd';
        ctx.lineWidth = arrived ? 2 : 1.3;
        ctx.stroke();

        // Top Metadata Strip inside Lane
        const titleColor = med.id === 'vacuum' ? '#f8fafc' : '#020617';
        const subColor = med.id === 'vacuum' ? '#94a3b8' : '#475569';

        ctx.fillStyle = titleColor;
        ctx.font = '700 12.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const medName = isBn ? med.nameBn : med.nameEn;
        const medState = isBn ? med.stateBn : med.stateEn;
        ctx.fillText(`${medName}  (${medState})`, padX + 14, ly + 9);

        // Right-aligned speed + live arrival status
        ctx.textAlign = 'right';
        ctx.font = '700 11.5px "IBM Plex Mono", monospace';
        if (med.id === 'vacuum') {
          ctx.fillStyle = '#fb7185';
          ctx.fillText(`v = 0 m/s  ·  ${rankLabels[3]}`, width - padX - 14, ly + 10);
        } else if (arrived) {
          ctx.fillStyle = med.accentColor;
          ctx.fillText(
            `${rankLabels[idx]}  ·  t = ${formatTimeSeconds(arrival)}  (v = ${med.speed} m/s)`,
            width - padX - 14,
            ly + 10
          );
        } else {
          ctx.fillStyle = subColor;
          ctx.fillText(`v = ${med.speed} m/s  ·  ${med.modulusLabel}`, width - padX - 14, ly + 10);
        }

        // Physical Track Strip inside Lane
        const stripY = ly + 35;
        const stripH = Math.max(34, laneH - 46);
        const stripX = trackStartX;
        const stripW = trackW;

        ctx.save();
        drawRoundedRect(stripX, stripY, stripW, stripH, 8);
        if (med.id === 'steel') {
          const g = ctx.createLinearGradient(stripX, stripY, stripX, stripY + stripH);
          g.addColorStop(0, '#cbd5e1');
          g.addColorStop(0.5, '#f1f5f9');
          g.addColorStop(1, '#94a3b8');
          ctx.fillStyle = g;
        } else if (med.id === 'water') {
          const g = ctx.createLinearGradient(stripX, stripY, stripX, stripY + stripH);
          g.addColorStop(0, '#bae6fd');
          g.addColorStop(1, '#e0f2fe');
          ctx.fillStyle = g;
        } else if (med.id === 'air') {
          ctx.fillStyle = '#fffbeb';
        } else {
          ctx.fillStyle = '#020617';
        }
        ctx.fill();
        ctx.clip();

        const pulsePx = stripX + progress * stripW;

        // Swept trail behind acoustic wavefront
        if (med.speed > 0 && progress > 0) {
          ctx.fillStyle =
            med.id === 'steel'
              ? 'rgba(5, 150, 105, 0.2)'
              : med.id === 'water'
                ? 'rgba(2, 132, 199, 0.22)'
                : 'rgba(217, 119, 6, 0.22)';
          ctx.fillRect(stripX, stripY, pulsePx - stripX, stripH);
        }

        // Medium Microscopic Texture (Lattice Atoms / Liquid Particles / Sparse Gas / Empty Vacuum)
        if (med.id === 'steel') {
          const cols = Math.floor(stripW / 14);
          for (let c = 0; c <= cols; c++) {
            const ax = stripX + 7 + c * 14;
            const distToPulse = Math.abs(ax - pulsePx);
            const excite = !arrived && distToPulse < 26 ? (1 - distToPulse / 26) : 0;
            const jitterX = excite * Math.sin(bellClock * 45 + c) * 3.5;
            for (let r = 0; r < 2; r++) {
              const ay = stripY + (r === 0 ? stripH * 0.33 : stripH * 0.67);
              ctx.beginPath();
              ctx.arc(ax + jitterX, ay, excite > 0.2 ? 3.2 : 2.5, 0, Math.PI * 2);
              ctx.fillStyle = excite > 0.2 ? '#047857' : '#475569';
              ctx.fill();
            }
          }
        } else if (med.id === 'water') {
          const cols = Math.floor(stripW / 20);
          for (let c = 0; c <= cols; c++) {
            const ax = stripX + 10 + c * 20;
            const distToPulse = Math.abs(ax - pulsePx);
            const excite = !arrived && distToPulse < 28 ? (1 - distToPulse / 28) : 0;
            const wobble = Math.sin(bellClock * 4 + c * 1.7) * 2 + excite * 4;
            const ay = stripY + stripH * (c % 2 === 0 ? 0.36 : 0.64) + Math.cos(bellClock * 3 + c) * 2;
            ctx.beginPath();
            ctx.arc(ax + wobble, ay, excite > 0.2 ? 3.4 : 2.6, 0, Math.PI * 2);
            ctx.fillStyle = excite > 0.2 ? '#0369a1' : '#0284c7';
            ctx.fill();
          }
        } else if (med.id === 'air') {
          const cols = Math.floor(stripW / 32);
          for (let c = 0; c <= cols; c++) {
            const ax = stripX + 14 + c * 32;
            const distToPulse = Math.abs(ax - pulsePx);
            const excite = !arrived && distToPulse < 32 ? (1 - distToPulse / 32) : 0;
            const driftX = Math.sin(bellClock * 2.5 + c * 2.3) * 4 + excite * 6;
            const ay = stripY + stripH * (0.28 + ((c * 37) % 10) * 0.045);
            ctx.beginPath();
            ctx.arc(ax + driftX, ay, excite > 0.2 ? 3.3 : 2.3, 0, Math.PI * 2);
            ctx.fillStyle = excite > 0.2 ? '#b45309' : '#d97706';
            ctx.fill();
          }
        } else {
          // Vacuum: Empty void with clear text notice
          ctx.fillStyle = '#94a3b8';
          ctx.font = '600 11.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tr.m3.noMediumBlocked, stripX + stripW / 2, stripY + stripH / 2);
        }

        // Travelling Acoustic Wavefront Pulse Head
        if (med.speed > 0) {
          const pulseGrad = ctx.createLinearGradient(pulsePx - 22, stripY, pulsePx + 8, stripY);
          pulseGrad.addColorStop(0, 'rgba(255,255,255,0)');
          pulseGrad.addColorStop(0.75, med.accentColor);
          pulseGrad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = pulseGrad;
          ctx.fillRect(pulsePx - 22, stripY, 30, stripH);

          ctx.strokeStyle = med.accentColor;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(pulsePx, stripY);
          ctx.lineTo(pulsePx, stripY + stripH);
          ctx.stroke();
        } else {
          // Blocked X pulse at start of Vacuum lane
          const blockPulse = 0.5 + 0.5 * Math.sin(bellClock * 8);
          ctx.strokeStyle = `rgba(244, 63, 94, ${0.55 + blockPulse * 0.45})`;
          ctx.lineWidth = 2.5;
          const bx = stripX + 16;
          const by = stripY + stripH / 2;
          ctx.beginPath();
          ctx.moveTo(bx - 6, by - 6);
          ctx.lineTo(bx + 6, by + 6);
          ctx.moveTo(bx + 6, by - 6);
          ctx.lineTo(bx - 6, by + 6);
          ctx.stroke();
        }

        ctx.restore();

        // Start Emitter Dot & Finish Receiver Sensor
        ctx.beginPath();
        ctx.arc(stripX - 9, stripY + stripH / 2, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = med.accentColor;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(stripX + stripW + 9, stripY + stripH / 2, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = arrived ? med.accentColor : med.id === 'vacuum' ? '#1e293b' : '#e2e8f0';
        ctx.fill();
        ctx.strokeStyle = arrived ? '#ffffff' : '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    };

    const drawBellJarView = (dt: number) => {
      const s = stateRef.current;
      const tr = tRef.current;
      const isBn = langRef.current === 'bn';

      const pressure = Math.max(0, Math.min(1, s.pressureAtm));
      const isEvacuating = pressure < lastPressureRef.current - 0.001;
      lastPressureRef.current = pressure;

      // Header inside Canvas
      const padX = 24;
      ctx.fillStyle = '#020617';
      ctx.font = '700 13.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(tr.m3.stageTitleBell, padX, 18);

      // Right status text (no decorative dot)
      ctx.textAlign = 'right';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = pressure < 0.05 ? '#e11d48' : '#059669';
      ctx.fillText(
        `P = ${pressure.toFixed(2)} atm  ·  ${
          pressure < 0.05 ? tr.m3.silentVacuum : `${Math.round(pressure * 100)}% ${tr.m3.audibleLevel}`
        }`,
        width - padX,
        19
      );

      // Geometry of Bell Jar Centerpiece
      const centerX = width * 0.43;
      const jarW = Math.min(270, width * 0.42);
      const jarR = jarW / 2;
      const baseTopY = Math.min(height - 96, height * 0.78);
      const jarStraightH = Math.min(195, height * 0.36);
      const domeCenterY = baseTopY - jarStraightH;
      const jarTopY = domeCenterY - jarR;

      // Emit acoustic wave rings from gong whenever hammer strikes (~4.2 Hz)
      ringEmitAccum += dt;
      if (ringEmitAccum >= 0.24) {
        ringEmitAccum = 0;
        if (pressure > 0.015) {
          ringsRef.current.push({
            radius: 20,
            maxRadius: 65 + pressure * Math.min(210, width * 0.32),
            strength: pressure,
          });
        }
      }

      // Advance & filter sound rings
      ringsRef.current = ringsRef.current
        .map((r) => ({ ...r, radius: r.radius + dt * 135 }))
        .filter((r) => r.radius < r.maxRadius);

      // Gong position inside jar
      const gongX = centerX;
      const gongY = domeCenterY + jarStraightH * 0.38;

      // 1. Draw Concentric Expanding Sound Waves (behind jar glass highlight, radiating outward!)
      ringsRef.current.forEach((r) => {
        const lifeFrac = 1 - r.radius / r.maxRadius;
        const alpha = Math.max(0, lifeFrac * r.strength * 0.75);
        if (alpha <= 0.01) return;
        ctx.beginPath();
        ctx.arc(gongX, gongY, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(5, 150, 105, ${alpha})`;
        ctx.lineWidth = 1.5 + r.strength * 2.2;
        ctx.stroke();
      });

      // 2. Bell Jar Interior Background & Clipped Air Molecules
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(centerX - jarR, baseTopY);
      ctx.lineTo(centerX - jarR, domeCenterY);
      ctx.arc(centerX, domeCenterY, jarR, Math.PI, 0, false);
      ctx.lineTo(centerX + jarR, baseTopY);
      ctx.closePath();

      // Subtle atmospheric sky tint fades to ultra-clean void white/slate as air leaves
      const jarFill = ctx.createLinearGradient(centerX - jarR, jarTopY, centerX + jarR, baseTopY);
      jarFill.addColorStop(0, `rgba(224, 242, 254, ${0.15 + pressure * 0.45})`);
      jarFill.addColorStop(1, `rgba(240, 249, 255, ${0.08 + pressure * 0.32})`);
      ctx.fillStyle = jarFill;
      ctx.fill();
      ctx.clip();

      // Update & Render Air Molecules inside the Bell Jar
      const mols = jarMoleculesRef.current;
      for (let i = 0; i < mols.length; i++) {
        const m = mols[i];
        if (pressure < m.threshold) continue;

        // Move molecule
        m.radiusFrac += m.vx * dt;
        m.yFrac += (m.vy + (isEvacuating ? 0.55 : 0)) * dt;

        if (m.radiusFrac < -0.88) {
          m.radiusFrac = -0.88;
          m.vx = Math.abs(m.vx);
        } else if (m.radiusFrac > 0.88) {
          m.radiusFrac = 0.88;
          m.vx = -Math.abs(m.vx);
        }
        if (m.yFrac < 0.14) {
          m.yFrac = 0.14;
          m.vy = Math.abs(m.vy);
        } else if (m.yFrac > 0.96) {
          m.yFrac = 0.96;
          m.vy = -Math.abs(m.vy);
        }

        const mx = centerX + m.radiusFrac * (jarR - 10);
        const my = jarTopY + 18 + m.yFrac * (baseTopY - jarTopY - 26);

        ctx.beginPath();
        ctx.arc(mx, my, 2.7, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(2, 132, 199, 0.55)';
        ctx.fill();
      }

      // 3. Electric Bell Apparatus Suspended Inside Jar
      // Rubber cork stopper at top of dome
      ctx.fillStyle = '#334155';
      drawRoundedRect(centerX - 18, jarTopY - 2, 36, 22, 4);
      ctx.fill();

      // Twin insulated power wires hanging down
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(centerX - 6, jarTopY + 20);
      ctx.lineTo(centerX - 6, gongY - 56);
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(centerX + 6, jarTopY + 20);
      ctx.lineTo(centerX + 6, gongY - 56);
      ctx.stroke();

      // Electromagnet mounting block & coils
      drawRoundedRect(centerX - 28, gongY - 60, 56, 34, 6);
      ctx.fillStyle = '#475569';
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Copper electromagnet windings
      ctx.fillStyle = '#d97706';
      drawRoundedRect(centerX - 22, gongY - 54, 16, 22, 3);
      ctx.fill();
      drawRoundedRect(centerX + 6, gongY - 54, 16, 22, 3);
      ctx.fill();

      // Oscillating Hammer Arm (ALWAYS keeps striking, even at 0.00 atm!)
      const strikeOsc = Math.abs(Math.sin(bellClock * Math.PI * 4.2));
      const isImpact = strikeOsc > 0.88;
      const armAngle = -0.34 + strikeOsc * 0.34; // swings cleanly into the gong rim

      // Brass Bell Gong Dome (vibrates visibly on impact)
      const gongShake = isImpact ? Math.sin(bellClock * 90) * 1.8 : 0;
      const gongGrad = ctx.createRadialGradient(
        gongX - 10 + gongShake,
        gongY - 10,
        4,
        gongX + gongShake,
        gongY,
        36
      );
      gongGrad.addColorStop(0, '#fef08a');
      gongGrad.addColorStop(0.55, '#eab308');
      gongGrad.addColorStop(1, '#a16207');
      ctx.beginPath();
      ctx.arc(gongX + gongShake, gongY + 12, 34, 0, Math.PI * 2);
      ctx.fillStyle = gongGrad;
      ctx.fill();
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Center brass bolt on gong
      ctx.beginPath();
      ctx.arc(gongX + gongShake, gongY + 12, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#713f12';
      ctx.fill();

      // Striker Arm + Hammer Head on Right Side of Gong
      const pivotX = centerX + 36;
      const pivotY = gongY - 38;
      const hammerLen = 54;
      const hammerX = pivotX - Math.sin(armAngle + 0.08) * hammerLen;
      const hammerY = pivotY + Math.cos(armAngle + 0.08) * hammerLen;

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(hammerX, hammerY);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(hammerX, hammerY, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tiny visual impact spark when hammer strikes gong (proves physical striking continues in vacuum!)
      if (isImpact) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        const ix = gongX + 33;
        const iy = gongY + 12;
        for (let sp = -1; sp <= 1; sp++) {
          ctx.beginPath();
          ctx.moveTo(ix + 2, iy + sp * 4);
          ctx.lineTo(ix + 10, iy + sp * 9);
          ctx.stroke();
        }
      }

      ctx.restore();

      // 4. Outer Glass Bell Jar Outline & Specular Reflection
      ctx.beginPath();
      ctx.moveTo(centerX - jarR, baseTopY);
      ctx.lineTo(centerX - jarR, domeCenterY);
      ctx.arc(centerX, domeCenterY, jarR, Math.PI, 0, false);
      ctx.lineTo(centerX + jarR, baseTopY);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Glass curved reflection arc on left interior
      ctx.beginPath();
      ctx.arc(centerX, domeCenterY, jarR - 10, Math.PI * 1.08, Math.PI * 1.38, false);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.lineCap = 'butt';

      // 5. Heavy Vacuum Base Plate & Exhaust Pump Tube
      drawRoundedRect(centerX - jarR - 22, baseTopY, jarW + 44, 22, 6);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Rubber vacuum seal gasket
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(centerX - jarR - 4, baseTopY - 3, jarW + 8, 5);

      // Exhaust pipe going down to pump valve
      ctx.fillStyle = '#64748b';
      ctx.fillRect(centerX - 11, baseTopY + 22, 22, 42);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(centerX - 11, baseTopY + 22, 22, 42);

      // Suction arrow indicator inside pipe when below 1 atm
      if (pressure < 0.99) {
        ctx.fillStyle = '#e0f2fe';
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('↓', centerX, baseTopY + 43);
      }

      // Label beneath vacuum pump port
      ctx.fillStyle = '#334155';
      ctx.font = '600 11.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        isBn ? 'বায়ু নিষ্কাশন পাম্প সংযোগ' : 'To Vacuum Pump',
        centerX,
        baseTopY + 68
      );

      // 6. Right-Side Instrument Column: Analog Pressure Gauge + Audibility Bar
      const rightPanelX = Math.max(centerX + jarR + 36, width - 190);
      const rightPanelW = Math.min(165, width - rightPanelX - 20);

      if (rightPanelW >= 100) {
        // Analog Pressure Gauge Dial
        const gaugeCx = rightPanelX + rightPanelW / 2;
        const gaugeCy = domeCenterY + 12;
        const gaugeR = Math.min(54, rightPanelW * 0.42);

        ctx.beginPath();
        ctx.arc(gaugeCx, gaugeCy, gaugeR, 0, Math.PI * 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Gauge scale arc (-210° to +30°)
        const startA = Math.PI * 0.75;
        const endA = Math.PI * 2.25;
        ctx.beginPath();
        ctx.arc(gaugeCx, gaugeCy, gaugeR - 9, startA, endA, false);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 6;
        ctx.stroke();

        // Active pressure arc
        const activeEndA = startA + pressure * (endA - startA);
        ctx.beginPath();
        ctx.arc(gaugeCx, gaugeCy, gaugeR - 9, startA, activeEndA, false);
        ctx.strokeStyle = pressure < 0.08 ? '#e11d48' : '#059669';
        ctx.lineWidth = 6;
        ctx.stroke();

        // Gauge needle
        const needleA = activeEndA;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(gaugeCx, gaugeCy);
        ctx.lineTo(
          gaugeCx + Math.cos(needleA) * (gaugeR - 15),
          gaugeCy + Math.sin(needleA) * (gaugeR - 15)
        );
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(gaugeCx, gaugeCy, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();

        // Digital pressure under dial center
        ctx.fillStyle = '#020617';
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${pressure.toFixed(2)} atm`, gaugeCx, gaugeCy + 16);

        ctx.fillStyle = '#64748b';
        ctx.font = '600 10.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
        ctx.fillText(isBn ? 'বায়ুচাপ মিটার' : 'Pressure Gauge', gaugeCx, gaugeCy + gaugeR + 8);

        // Vertical Audibility Intensity Meter Bar below Gauge
        const meterTop = gaugeCy + gaugeR + 38;
        const meterH = Math.max(95, baseTopY - meterTop);
        const meterW = 28;
        const meterX = gaugeCx - meterW / 2;

        drawRoundedRect(meterX, meterTop, meterW, meterH, 8);
        ctx.fillStyle = '#f1f5f9';
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Filled intensity level
        const fillH = Math.max(0, pressure * (meterH - 6));
        if (fillH > 1) {
          const barGrad = ctx.createLinearGradient(meterX, meterTop + meterH, meterX, meterTop);
          barGrad.addColorStop(0, '#0284c7');
          barGrad.addColorStop(1, '#059669');
          drawRoundedRect(meterX + 3, meterTop + meterH - 3 - fillH, meterW - 6, fillH, 5);
          ctx.fillStyle = barGrad;
          ctx.fill();
        }

        // Meter Label & Status
        ctx.fillStyle = '#020617';
        ctx.font = '700 11.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${Math.round(pressure * 100)}%`, gaugeCx, meterTop + meterH + 8);

        ctx.fillStyle = pressure < 0.05 ? '#e11d48' : '#065f46';
        ctx.font = '600 10.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
        ctx.fillText(
          pressure < 0.05 ? (isBn ? 'নীরব' : 'Silent') : tr.m3.audibleLevel,
          gaugeCx,
          meterTop + meterH + 25
        );
      }

      // Subtle caption inside bottom-left showing hammer keeps striking
      ctx.fillStyle = '#334155';
      ctx.font = '600 11.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`• ${tr.m3.hammerStriking}`, padX, height - 16);
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      bellClock += dt;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      if (stateRef.current.view === 'race') {
        drawRaceView(dt);
      } else {
        drawBellJarView(dt);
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
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};
