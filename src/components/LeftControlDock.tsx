import React from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  Send,
  Wind,
  RotateCcw,
  Gauge,
} from 'lucide-react';
import {
  Language,
  MediumPresetId,
  Module1State,
  Module2State,
  Module3State,
  Module3View,
  ModuleId,
} from '../types/lab';
import { Translations } from '../i18n/translations';
import {
  AUDIO_SAFE_MAX,
  AUDIO_SAFE_MIN,
  formatFrequency,
  FREQUENCY_PRESETS,
  freqToSliderNorm,
  MEDIUM_PRESETS,
  sliderNormToFreq,
} from '../utils/physics';
import { GreenSlider } from './GreenSlider';

interface LeftControlDockProps {
  activeModule: ModuleId;
  lang: Language;
  t: Translations;
  m1: Module1State;
  m2: Module2State;
  m3: Module3State;
  onUpdateM1: (patch: Partial<Module1State>) => void;
  onToggleAudioM1: () => void;
  onUpdateM2: (patch: Partial<Module2State>) => void;
  onSendPulseM2: () => void;
  onUpdateM3: (patch: Partial<Module3State>) => void;
  onLaunchRaceM3: () => void;
  onEvacuateJar: () => void;
  onRefillJar: () => void;
  onToggleBellAudio: () => void;
}

export const LeftControlDock: React.FC<LeftControlDockProps> = ({
  activeModule,
  lang,
  t,
  m1,
  m2,
  m3,
  onUpdateM1,
  onToggleAudioM1,
  onUpdateM2,
  onSendPulseM2,
  onUpdateM3,
  onLaunchRaceM3,
  onEvacuateJar,
  onRefillJar,
  onToggleBellAudio,
}) => {
  const isBn = lang === 'bn';
  const freqNorm = freqToSliderNorm(m1.frequency);
  const inAudioRange = m1.frequency >= AUDIO_SAFE_MIN && m1.frequency <= AUDIO_SAFE_MAX;

  return (
    <aside className="w-full lg:w-[310px] xl:w-[340px] shrink-0 bg-white/95 border border-sky-200 shadow-sm rounded-2xl p-5 flex flex-col gap-5 studio-scroll lg:max-h-[calc(100vh-112px)] lg:overflow-y-auto">
      <div className="flex items-center justify-between border-b border-sky-100 pb-3">
        <h2 className="text-base font-bold text-slate-950 tracking-tight">
          {t.common.controlDock}
        </h2>
        <span className="text-xs font-medium text-slate-500">
          {activeModule === 1
            ? isBn
              ? 'মডিউল ১'
              : 'Module 1'
            : activeModule === 2
              ? isBn
                ? 'মডিউল ২'
                : 'Module 2'
              : isBn
                ? 'মডিউল ৩'
                : 'Module 3'}
        </span>
      </div>

      {/* ================= MODULE 1 CONTROLS ================= */}
      {activeModule === 1 && (
        <div className="flex flex-col gap-5">
          {/* Logarithmic Frequency Slider */}
          <GreenSlider
            id="m1-freq-slider"
            label={t.m1.frequencyLabel}
            valueDisplay={formatFrequency(m1.frequency)}
            min={0}
            max={1}
            step={0.001}
            value={freqNorm}
            onChange={(norm) => onUpdateM1({ frequency: sliderNormToFreq(norm) })}
            leftTick="5 Hz"
            midTick="500 Hz"
            rightTick="50 kHz"
          />

          {/* Quick Frequency Presets */}
          <div className="space-y-2.5 pt-4 border-t border-sky-100">
            <div className="text-xs font-semibold text-slate-600">
              {t.m1.quickPresets}
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {FREQUENCY_PRESETS.map((preset) => {
                const isActive = Math.abs(m1.frequency - preset.frequency) < 0.5;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onUpdateM1({ frequency: preset.frequency })}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-sky-50/70 text-slate-800 hover:bg-sky-100/80 border border-sky-200/70'
                    }`}
                  >
                    <span className="truncate">{isBn ? preset.labelBn : preset.labelEn}</span>
                    <span
                      className={`font-mono-tabular text-[11px] shrink-0 ml-2 ${
                        isActive ? 'text-emerald-100' : 'text-slate-500'
                      }`}
                    >
                      {formatFrequency(preset.frequency)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Medium Speed Preset */}
          <div className="space-y-2.5 pt-4 border-t border-sky-100">
            <div className="text-xs font-semibold text-slate-600">
              {t.m1.mediumSpeed}
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {(Object.keys(MEDIUM_PRESETS) as MediumPresetId[]).map((medId) => {
                const med = MEDIUM_PRESETS[medId];
                const selected = m1.mediumId === medId;
                return (
                  <button
                    key={medId}
                    type="button"
                    onClick={() => onUpdateM1({ mediumId: medId })}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-slate-50 text-slate-800 hover:bg-sky-50 border border-sky-200/70'
                    }`}
                  >
                    <span className="truncate">{isBn ? med.shortBn : med.shortEn}</span>
                    <span
                      className={`font-mono-tabular shrink-0 ml-2 ${
                        selected ? 'text-sky-100' : 'text-slate-600'
                      }`}
                    >
                      {med.speed} m/s
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Web Audio Tone Generator + Playback Controls */}
          <div className="space-y-3 pt-4 border-t border-sky-100">
            <div className="text-xs font-semibold text-slate-600">
              {t.m1.audioTitle}
            </div>
            <button
              type="button"
              onClick={onToggleAudioM1}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                m1.isPlayingAudio
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {m1.isPlayingAudio ? (
                <>
                  <VolumeX className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">{t.m1.stopTone}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">{t.m1.listenTone}</span>
                </>
              )}
            </button>
            <p className="text-[11.5px] leading-snug text-slate-600">
              {inAudioRange ? t.m1.safeRangeNote : t.m1.outOfSafeRange}
            </p>

            {/* Wave Overlay Toggle & Pause */}
            <div className="flex items-center justify-between gap-2 pt-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={m1.showWaveOverlay}
                  onChange={(e) => onUpdateM1({ showWaveOverlay: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
                <span>{t.m1.waveOverlayToggle}</span>
              </label>

              <button
                type="button"
                onClick={() => onUpdateM1({ isPaused: !m1.isPaused })}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-50 text-slate-800 border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer shrink-0"
              >
                {m1.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{m1.isPaused ? t.common.resume : t.common.pause}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODULE 2 CONTROLS ================= */}
      {activeModule === 2 && (
        <div className="flex flex-col gap-5">
          {/* Air Temperature Slider */}
          <GreenSlider
            id="m2-temp-slider"
            label={t.m2.tempLabel}
            valueDisplay={`${m2.temperature >= 0 ? '+' : ''}${m2.temperature}°C`}
            min={-20}
            max={50}
            step={1}
            value={m2.temperature}
            onChange={(val) => onUpdateM2({ temperature: val })}
            leftTick="-20°C"
            midTick="0°C / 20°C"
            rightTick="+50°C"
          />

          {/* Quick Temperature Benchmarks */}
          <div className="grid grid-cols-4 gap-1.5">
            {[-10, 0, 20, 40].map((tempPreset) => (
              <button
                key={tempPreset}
                type="button"
                onClick={() => onUpdateM2({ temperature: tempPreset })}
                className={`py-1.5 rounded-lg font-mono-tabular text-xs font-semibold transition-colors cursor-pointer ${
                  m2.temperature === tempPreset
                    ? 'bg-emerald-600 text-white'
                    : 'bg-sky-50 text-slate-700 border border-sky-200 hover:bg-sky-100'
                }`}
              >
                {tempPreset}°C
              </button>
            ))}
          </div>

          {/* Relative Humidity Slider */}
          <div className="pt-4 border-t border-sky-100 space-y-3">
            <GreenSlider
              id="m2-rh-slider"
              label={t.m2.humidityLabel}
              valueDisplay={`${m2.humidity}%`}
              min={0}
              max={100}
              step={1}
              value={m2.humidity}
              onChange={(val) => onUpdateM2({ humidity: val })}
              leftTick="0%"
              midTick="50%"
              rightTick="100%"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateM2({ humidity: 0 })}
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  m2.humidity === 0
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-50 text-slate-700 border border-sky-200 hover:bg-sky-50'
                }`}
              >
                {t.m2.dryAirTag}
              </button>
              <button
                type="button"
                onClick={() => onUpdateM2({ humidity: 100 })}
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  m2.humidity === 100
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-50 text-slate-700 border border-sky-200 hover:bg-sky-50'
                }`}
              >
                {t.m2.moistAirTag}
              </button>
            </div>
          </div>

          {/* Acoustic Pulse Launcher */}
          <div className="pt-4 border-t border-sky-100 space-y-3">
            <button
              type="button"
              onClick={onSendPulseM2}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">{t.m2.sendPulse}</span>
            </button>

            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={m2.autoPulse}
                onChange={(e) => onUpdateM2({ autoPulse: e.target.checked })}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
              />
              <span>{t.m2.autoPulseLabel}</span>
            </label>
          </div>
        </div>
      )}

      {/* ================= MODULE 3 CONTROLS ================= */}
      {activeModule === 3 && (
        <div className="flex flex-col gap-5">
          {/* Apparatus View Switcher */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600">
              {t.m3.viewSwitcher}
            </div>
            <div className="grid grid-cols-1 gap-1.5 p-1 bg-sky-50 rounded-xl border border-sky-200">
              {(['race', 'belljar'] as Module3View[]).map((v) => {
                const active = m3.view === v;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => onUpdateM3({ view: v })}
                    className={`w-full px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer text-left flex items-center justify-between ${
                      active
                        ? 'bg-white text-slate-950 shadow-xs border border-sky-200/80'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <span className="truncate">
                      {v === 'race' ? t.m3.viewRace : t.m3.viewBellJar}
                    </span>
                    <Gauge className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {m3.view === 'race' ? (
            <div className="flex flex-col gap-5 pt-4 border-t border-sky-100">
              {/* Track Distance Slider */}
              <GreenSlider
                id="m3-distance-slider"
                label={t.m3.distanceLabel}
                valueDisplay={`${m3.distance} m`}
                min={100}
                max={2000}
                step={50}
                value={m3.distance}
                onChange={(val) => onUpdateM3({ distance: val })}
                leftTick="100 m"
                midTick="1000 m"
                rightTick="2000 m"
              />

              {/* Quick Distance Presets */}
              <div className="grid grid-cols-4 gap-1.5">
                {[250, 500, 1000, 2000].map((dist) => (
                  <button
                    key={dist}
                    type="button"
                    onClick={() => onUpdateM3({ distance: dist })}
                    className={`py-1.5 rounded-lg font-mono-tabular text-xs font-semibold transition-colors cursor-pointer ${
                      m3.distance === dist
                        ? 'bg-emerald-600 text-white'
                        : 'bg-sky-50 text-slate-700 border border-sky-200 hover:bg-sky-100'
                    }`}
                  >
                    {dist}m
                  </button>
                ))}
              </div>

              {/* Launch Simultaneous Pulses CTA */}
              <button
                type="button"
                onClick={onLaunchRaceM3}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">{t.m3.launchPulse}</span>
              </button>

              {/* Playback Time Scale */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => onUpdateM3({ slowMotion: true })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    m3.slowMotion ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.m3.slowMotion}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateM3({ slowMotion: false })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    !m3.slowMotion ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.m3.realTime}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5 pt-4 border-t border-sky-100">
              {/* Air Pressure Slider (1.00 atm down to 0.00 atm) */}
              <GreenSlider
                id="m3-pressure-slider"
                label={t.m3.pressureLabel}
                valueDisplay={`${m3.pressureAtm.toFixed(2)} atm`}
                min={0}
                max={1}
                step={0.01}
                value={m3.pressureAtm}
                onChange={(val) => onUpdateM3({ pressureAtm: val })}
                leftTick="0.00 atm"
                midTick="0.50 atm"
                rightTick="1.00 atm"
              />

              {/* Vacuum Pump Action Buttons */}
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={onEvacuateJar}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  <Wind className="w-4 h-4 shrink-0" />
                  <span>{t.m3.evacuatePump}</span>
                </button>
                <button
                  type="button"
                  onClick={onRefillJar}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-sky-50 text-slate-800 border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.m3.refillAir}</span>
                </button>
              </div>

              {/* Optional Pressure-Scaled Electric Bell Audio */}
              <div className="pt-3 border-t border-sky-100">
                <button
                  type="button"
                  onClick={onToggleBellAudio}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    m3.bellAudioEnabled
                      ? 'bg-sky-600 text-white hover:bg-sky-700'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                  }`}
                >
                  {m3.bellAudioEnabled ? (
                    <>
                      <Volume2 className="w-4 h-4 shrink-0" />
                      <span>{t.m3.bellAudioOn}</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-4 h-4 shrink-0" />
                      <span>{t.m3.bellAudioOff}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
