import React, { useEffect, useRef, useState } from 'react';
import { Language, Module2State } from '../types/lab';
import { Translations } from '../i18n/translations';
import { computeAirAcoustics, T0_KELVIN, V0_AIR } from '../utils/physics';

interface Module2StageProps {
  lang: Language;
  t: Translations;
  state: Module2State;
  onTemperatureChange: (temp: number) => void;
}

interface Molecule {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  vx: number; // base unit direction
  vy: number;
  speedMul: number;
  vaporRank: number; // 0..1 threshold to decide if this molecule becomes H2O when RH rises
}

function createMolecules(count: number): Molecule[] {
  const list: Molecule[] = [];
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    list.push({
      x: 0.08 + rand() * 0.86,
      y: 0.08 + rand() * 0.84,
      vx: Math.cos(angle),
      vy: Math.sin(angle),
      speedMul: 0.72 + rand() * 0.56,
      vaporRank: i / count,
    });
  }
  return list;
}

export const Module2Stage: React.FC<Module2StageProps> = ({
  lang,
  t,
  state,
  onTemperatureChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  const tRef = useRef(t);
  const langRef = useRef(lang);

  const moleculesRef = useRef<Molecule[]>(createMolecules(76));
  const pulseRef = useRef<{ active: boolean; progress: number; elapsed: number; lastDuration: number | null }>({
    active: true,
    progress: 0,
    elapsed: 0,
    lastDuration: null,
  });
  const lastTriggerRef = useRef(state.pulseTrigger);
  const graphRectRef = useRef({ x: 380, y: 60, w: 280, h: 320 });
  const draggingGraphRef = useRef(false);
  const [cursorStyle, setCursorStyle] = useState<'default' | 'ew-resize'>('default');

  useEffect(() => {
    stateRef.current = state;
    if (state.pulseTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = state.pulseTrigger;
      pulseRef.current = {
        active: true,
        progress: 0,
        elapsed: 0,
        lastDuration: pulseRef.current.lastDuration,
      };
    }
  }, [state]);

  useEffect(() => {
    tRef.current = t;
    langRef.current = lang;
  }, [t, lang]);

  const updateTempFromClientX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const gr = graphRectRef.current;
    const norm = Math.max(0, Math.min(1, (x - gr.x) / gr.w));
    const nextTemp = Math.round(-20 + norm * 70);
    onTemperatureChange(nextTemp);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const gr = graphRectRef.current;
    if (x >= gr.x - 10 && x <= gr.x + gr.w + 10 && y >= gr.y - 10 && y <= gr.y + gr.h + 24) {
      draggingGraphRef.current = true;
      canvas.setPointerCapture(e.pointerId);
      updateTempFromClientX(e.clientX);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const gr = graphRectRef.current;

    if (draggingGraphRef.current) {
      updateTempFromClientX(e.clientX);
      return;
    }

    const overGraph = x >= gr.x - 8 && x <= gr.x + gr.w + 8 && y >= gr.y - 8 && y <= gr.y + gr.h + 20;
    setCursorStyle(overGraph ? 'ew-resize' : 'default');
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingGraphRef.current) {
      draggingGraphRef.current = false;
      try {
        canvasRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // already released
      }
    }
  };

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
    let autoCooldown = 0;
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

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const tr = tRef.current;
      const acoustics = computeAirAcoustics(s.temperature, s.humidity);
      const isStacked = width < 640;

      // Update thermal molecules
      // Thermal velocity scales with sqrt(T / 273), exaggerated slightly so visual speed delta from -20°C to +50°C is unmistakable
      const tempNorm = (s.temperature + 20) / 70; // 0..1
      const thermalSpeedBase = 0.13 + Math.sqrt(acoustics.kelvin / T0_KELVIN) * 0.22 * (0.68 + tempNorm * 0.72);
      // Visual water vapor fraction (up to 42% of displayed molecules at 100% RH so learners clearly see lighter H2O molecules!)
      const visualVaporFrac = (s.humidity / 100) * 0.42;

      // Update acoustic pulse across chamber (representing 100 m scaled cleanly)
      // At 317 m/s -> takes ~1.65s visual time; at 365 m/s -> takes ~1.18s visual time (amplified visually so faster speed is clearly perceptible)
      const pulse = pulseRef.current;
      if (pulse.active) {
        const speedNorm = (acoustics.vHumid - 315) / 55; // ~0.04 at -20C to ~0.9 at +50C humid
        const visualRate = 0.48 + Math.max(0, speedNorm) * 0.48;
        pulse.progress += dt * visualRate;
        pulse.elapsed += dt;
        if (pulse.progress >= 1.04) {
          pulse.active = false;
          pulse.progress = 1.04;
          pulse.lastDuration = 100 / acoustics.vHumid; // exact physical transit time for 100 m in seconds
          autoCooldown = 0.85;
        }
      } else if (s.autoPulse) {
        autoCooldown -= dt;
        if (autoCooldown <= 0) {
          pulse.active = true;
          pulse.progress = 0;
          pulse.elapsed = 0;
        }
      }

      const mols = moleculesRef.current;
      for (let i = 0; i < mols.length; i++) {
        const m = mols[i];
        const isVapor = m.vaporRank < visualVaporFrac;
        // Lighter H2O molecules move sqrt(29/18) ≈ 1.27x faster thermally
        const massBoost = isVapor ? 1.27 : 1.0;
        const step = thermalSpeedBase * m.speedMul * massBoost * dt;

        m.x += m.vx * step;
        m.y += m.vy * step;

        if (m.x < 0.05) {
          m.x = 0.05;
          m.vx = Math.abs(m.vx);
        } else if (m.x > 0.96) {
          m.x = 0.96;
          m.vx = -Math.abs(m.vx);
        }

        if (m.y < 0.05) {
          m.y = 0.05;
          m.vy = Math.abs(m.vy);
        } else if (m.y > 0.95) {
          m.y = 0.95;
          m.vy = -Math.abs(m.vy);
        }
      }

      // Begin rendering
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      const pad = 20;
      const gap = 22;

      const leftX = pad;
      const leftY = pad;
      const leftW = isStacked ? width - pad * 2 : (width - pad * 2 - gap) * 0.49;
      const leftH = isStacked ? (height - pad * 2 - gap) * 0.48 : height - pad * 2;

      const rightX = isStacked ? pad : leftX + leftW + gap;
      const rightY = isStacked ? leftY + leftH + gap : pad;
      const rightW = isStacked ? width - pad * 2 : width - pad - rightX;
      const rightH = isStacked ? height - rightY - pad : height - pad * 2;

      // ============================================================
      // LEFT HALF: MICROSCOPIC AIR-MOLECULE RELAY CHAMBER
      // ============================================================
      ctx.fillStyle = '#020617';
      ctx.font = '700 13px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(tr.m2.chamberTitle, leftX, leftY);

      const chamberY = leftY + 28;
      const chamberH = Math.max(180, leftH - 76);
      const chamberW = leftW;

      // Subtle temperature-responsive chamber fill
      ctx.save();
      drawRoundedRect(leftX, chamberY, chamberW, chamberH, 14);
      const bgGrad = ctx.createLinearGradient(leftX, chamberY, leftX, chamberY + chamberH);
      if (s.temperature < 5) {
        bgGrad.addColorStop(0, '#eff6ff');
        bgGrad.addColorStop(1, '#f0f9ff');
      } else if (s.temperature > 32) {
        bgGrad.addColorStop(0, '#fffbeb');
        bgGrad.addColorStop(1, '#f8fafc');
      } else {
        bgGrad.addColorStop(0, '#f0f9ff');
        bgGrad.addColorStop(1, '#f8fafc');
      }
      ctx.fillStyle = bgGrad;
      ctx.fill();
      ctx.clip();

      // Subtle coordinate grid inside chamber
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < chamberW; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(leftX + gx, chamberY);
        ctx.lineTo(leftX + gx, chamberY + chamberH);
        ctx.stroke();
      }
      for (let gy = 40; gy < chamberH; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(leftX, chamberY + gy);
        ctx.lineTo(leftX + chamberW, chamberY + gy);
        ctx.stroke();
      }

      // Acoustic Piston on Left Wall
      const pistonKick = pulse.active && pulse.progress < 0.12 ? Math.sin((pulse.progress / 0.12) * Math.PI) * 10 : 0;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(leftX, chamberY + 12, 9 + pistonKick, chamberH - 24);
      ctx.fillStyle = '#059669';
      ctx.fillRect(leftX + 7 + pistonKick, chamberY + 12, 3.5, chamberH - 24);

      // Right acoustic receiver plate
      const receiverHit = pulse.active && pulse.progress > 0.94;
      ctx.fillStyle = receiverHit ? '#059669' : '#cbd5e1';
      ctx.fillRect(leftX + chamberW - 6, chamberY + 12, 6, chamberH - 24);

      // Moving Compression Wavefront Band
      const pulseXNorm = pulse.active ? pulse.progress : -1;
      if (pulse.active && pulse.progress <= 1.02) {
        const wfX = leftX + 12 + pulse.progress * (chamberW - 22);
        const bandW = 46;
        const wfGrad = ctx.createLinearGradient(wfX - bandW, chamberY, wfX + bandW * 0.5, chamberY);
        wfGrad.addColorStop(0, 'rgba(5, 150, 105, 0)');
        wfGrad.addColorStop(0.6, 'rgba(5, 150, 105, 0.24)');
        wfGrad.addColorStop(0.85, 'rgba(5, 150, 105, 0.42)');
        wfGrad.addColorStop(1, 'rgba(5, 150, 105, 0)');
        ctx.fillStyle = wfGrad;
        ctx.fillRect(wfX - bandW, chamberY, bandW * 1.5, chamberH);

        // Crisp leading edge line
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wfX, chamberY + 6);
        ctx.lineTo(wfX, chamberY + chamberH - 6);
        ctx.stroke();

        // Wavefront label
        ctx.fillStyle = '#065f46';
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${acoustics.vHumid.toFixed(1)} m/s`, Math.max(leftX + 44, Math.min(leftX + chamberW - 44, wfX)), chamberY + 10);
      }

      // Draw Molecules (N2/O2 Sky Blue vs H2O Emerald Green)
      for (let i = 0; i < mols.length; i++) {
        const m = mols[i];
        const isVapor = m.vaporRank < visualVaporFrac;

        // Slight longitudinal kick when compression wavefront passes
        let kickX = 0;
        let excited = false;
        if (pulseXNorm >= 0) {
          const dist = m.x - pulseXNorm;
          if (Math.abs(dist) < 0.09) {
            const strength = 1 - Math.abs(dist) / 0.09;
            kickX = strength * 8.5;
            excited = true;
          }
        }

        const drawX = leftX + 12 + m.x * (chamberW - 24) + kickX;
        const drawY = chamberY + 10 + m.y * (chamberH - 20);
        const radius = isVapor ? 4.4 : 5.6;

        // Soft kinetic trail when warm or excited
        if (excited || s.temperature > 25) {
          ctx.strokeStyle = isVapor ? 'rgba(5, 150, 105, 0.28)' : 'rgba(2, 132, 199, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(drawX, drawY);
          ctx.lineTo(drawX - m.vx * (excited ? 10 : 6), drawY - m.vy * (excited ? 10 : 6));
          ctx.stroke();
        }

        // Molecule body
        ctx.beginPath();
        ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
        if (isVapor) {
          ctx.fillStyle = excited ? '#047857' : '#10b981';
        } else {
          ctx.fillStyle = excited ? '#0369a1' : '#0ea5e9';
        }
        ctx.fill();

        // Crisp specular dot
        ctx.beginPath();
        ctx.arc(drawX - radius * 0.28, drawY - radius * 0.28, radius * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fill();
      }

      // Top-right chamber status readout (Temperature + RH + Density)
      const badgeStr = `${s.temperature >= 0 ? '+' : ''}${s.temperature}°C · ${s.humidity}% RH · ρ=${acoustics.densityHumid.toFixed(3)}`;
      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      const bw = ctx.measureText(badgeStr).width + 16;
      drawRoundedRect(leftX + chamberW - bw - 10, chamberY + chamberH - 28, bw, 20, 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeStr, leftX + chamberW - bw / 2 - 10, chamberY + chamberH - 18);

      ctx.restore();

      // Chamber Border
      drawRoundedRect(leftX, chamberY, chamberW, chamberH, 14);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Chamber Legend Row Below
      const legY = chamberY + chamberH + 14;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      // Sky blue dot
      ctx.beginPath();
      ctx.arc(leftX + 7, legY + 6, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0ea5e9';
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.font = '600 11px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(tr.m2.n2o2Legend, leftX + 18, legY + 6);

      // Emerald dot
      const secondLegY = legY + 23;
      ctx.beginPath();
      ctx.arc(leftX + 7, secondLegY + 4, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#10b981';
      ctx.fill();
      ctx.fillStyle = '#065f46';
      ctx.fillText(tr.m2.h2oLegend, leftX + 18, secondLegY + 4);

      // ============================================================
      // RIGHT HALF: LIVE SOUND SPEED vs CELSIUS TEMPERATURE GRAPH
      // ============================================================
      ctx.fillStyle = '#020617';
      ctx.font = '700 13px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(tr.m2.graphTitle, rightX, rightY);

      ctx.fillStyle = '#64748b';
      ctx.font = '500 11px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(tr.m2.graphHint, rightX, rightY + 17);

      const plotPadL = 48;
      const plotPadR = 16;
      const plotPadT = 40;
      const plotPadB = 64;
      const plotX = rightX + plotPadL;
      const plotY = rightY + plotPadT;
      const plotW = Math.max(140, rightW - plotPadL - plotPadR);
      const plotH = Math.max(160, rightH - plotPadT - plotPadB);

      graphRectRef.current = { x: plotX, y: plotY, w: plotW, h: plotH };

      const minTemp = -20;
      const maxTemp = 50;
      const minV = 310;
      const maxV = 370;

      const mapTempX = (theta: number) => plotX + ((theta - minTemp) / (maxTemp - minTemp)) * plotW;
      const mapVelY = (vel: number) => plotY + plotH - ((vel - minV) / (maxV - minV)) * plotH;

      // Graph Panel Backdrop
      drawRoundedRect(plotX, plotY, plotW, plotH, 10);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Grid lines & Axis Ticks
      ctx.font = '500 10.5px "IBM Plex Mono", monospace';
      // Horizontal velocity ticks (310 to 370 step 10)
      for (let vTick = 310; vTick <= 370; vTick += 10) {
        const ty = mapVelY(vTick);
        ctx.strokeStyle = vTick === 330 ? 'rgba(2, 132, 199, 0.28)' : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = vTick === 330 ? 1.2 : 1;
        ctx.beginPath();
        ctx.moveTo(plotX, ty);
        ctx.lineTo(plotX + plotW, ty);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${vTick}`, plotX - 7, ty);
      }

      // Vertical temperature ticks (-20 to +50 step 10)
      for (let tTick = -20; tTick <= 50; tTick += 10) {
        const tx = mapTempX(tTick);
        ctx.strokeStyle = tTick === 0 ? 'rgba(15, 23, 42, 0.28)' : 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = tTick === 0 ? 1.2 : 1;
        ctx.beginPath();
        ctx.moveTo(tx, plotY);
        ctx.lineTo(tx, plotY + plotH);
        ctx.stroke();

        ctx.fillStyle = tTick === 0 ? '#0f172a' : '#475569';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${tTick}°`, tx, plotY + plotH + 7);
      }

      // Axis Titles
      ctx.save();
      ctx.translate(rightX + 11, plotY + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#334155';
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('v (m/s)', 0, 0);
      ctx.restore();

      ctx.fillStyle = '#334155';
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('θ (°C)', plotX + plotW / 2, plotY + plotH + 24);

      // Clip Curves to Plot Area
      ctx.save();
      drawRoundedRect(plotX + 1, plotY + 1, plotW - 2, plotH - 2, 9);
      ctx.clip();

      // Shaded Humidity Boost Ribbon between Dry Air & Humid Air Curves
      if (s.humidity > 0) {
        ctx.beginPath();
        for (let theta = minTemp; theta <= maxTemp; theta += 1) {
          const res = computeAirAcoustics(theta, s.humidity);
          const cx = mapTempX(theta);
          const cy = mapVelY(res.vHumid);
          if (theta === minTemp) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        }
        for (let theta = maxTemp; theta >= minTemp; theta -= 1) {
          const vDry = V0_AIR * Math.sqrt((theta + T0_KELVIN) / T0_KELVIN);
          ctx.lineTo(mapTempX(theta), mapVelY(vDry));
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
        ctx.fill();
      }

      // Curve 1: Linear Approx Dashed Line (330 + 0.61θ)
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      for (let theta = minTemp; theta <= maxTemp; theta += 2) {
        const cx = mapTempX(theta);
        const cy = mapVelY(V0_AIR + 0.61 * theta);
        if (theta === minTemp) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.setLineDash([]);

      // Curve 2: Dry Air Exact Curve v = 330 * sqrt((273 + θ)/273)
      ctx.beginPath();
      for (let theta = minTemp; theta <= maxTemp; theta += 1) {
        const vDry = V0_AIR * Math.sqrt((theta + T0_KELVIN) / T0_KELVIN);
        const cx = mapTempX(theta);
        const cy = mapVelY(vDry);
        if (theta === minTemp) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Curve 3: Moist Air Curve (at Active Relative Humidity)
      ctx.beginPath();
      for (let theta = minTemp; theta <= maxTemp; theta += 1) {
        const res = computeAirAcoustics(theta, s.humidity);
        const cx = mapTempX(theta);
        const cy = mapVelY(res.vHumid);
        if (theta === minTemp) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Active Interactive Crosshair & Point
      const activeX = mapTempX(s.temperature);
      const activeYDry = mapVelY(acoustics.vDryExact);
      const activeYHumid = mapVelY(acoustics.vHumid);

      ctx.strokeStyle = 'rgba(5, 150, 105, 0.45)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(activeX, plotY);
      ctx.lineTo(activeX, plotY + plotH);
      ctx.moveTo(plotX, activeYHumid);
      ctx.lineTo(plotX + plotW, activeYHumid);
      ctx.stroke();
      ctx.setLineDash([]);

      // Dry Air Point Dot
      ctx.beginPath();
      ctx.arc(activeX, activeYDry, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0284c7';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Humid Active Point Dot (Larger Emerald Focus)
      ctx.beginPath();
      ctx.arc(activeX, activeYHumid, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#059669';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Floating Coordinate Callout Box inside plot
      const calloutText = `${s.temperature}°C → ${acoustics.vHumid.toFixed(2)} m/s`;
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      const cw = ctx.measureText(calloutText).width + 14;
      const cxPos = activeX + cw + 14 < plotX + plotW ? activeX + 10 : activeX - cw - 10;
      const cyPos = Math.max(plotY + 8, Math.min(plotY + plotH - 30, activeYHumid - 28));

      drawRoundedRect(cxPos, cyPos, cw, 22, 6);
      ctx.fillStyle = '#020617';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(calloutText, cxPos + cw / 2, cyPos + 11);

      ctx.restore();

      // Graph Legend below X-axis
      const gLegY = plotY + plotH + 46;
      ctx.font = '600 10.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      // Dry curve swatch
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(plotX, gLegY);
      ctx.lineTo(plotX + 14, gLegY);
      ctx.stroke();
      ctx.fillStyle = '#0369a1';
      ctx.fillText(langRef.current === 'bn' ? 'শুষ্ক বায়ু' : 'Dry Air', plotX + 19, gLegY);

      // Humid curve swatch
      const secondX = plotX + (plotW > 220 ? 94 : 78);
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(secondX, gLegY);
      ctx.lineTo(secondX + 14, gLegY);
      ctx.stroke();
      ctx.fillStyle = '#065f46';
      ctx.fillText(
        langRef.current === 'bn' ? `আর্দ্র (${s.humidity}%)` : `Moist (${s.humidity}%)`,
        secondX + 19,
        gLegY
      );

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
