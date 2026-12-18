import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  Language,
  Module1State,
  Module2State,
  Module3State,
  ModuleId,
} from './types/lab';
import { TRANSLATIONS } from './i18n/translations';
import { acousticAudio } from './utils/audio';
import { LeftControlDock } from './components/LeftControlDock';
import { RightTelemetryPanel } from './components/RightTelemetryPanel';
import { Module1Stage } from './components/Module1Stage';
import { Module2Stage } from './components/Module2Stage';
import { Module3Stage } from './components/Module3Stage';

const INITIAL_M1: Module1State = {
  frequency: 440,
  mediumId: 'air20',
  isPlayingAudio: false,
  isPaused: false,
  showWaveOverlay: true,
};

const INITIAL_M2: Module2State = {
  temperature: 20,
  humidity: 50,
  pulseTrigger: 0,
  autoPulse: true,
};

const INITIAL_M3: Module3State = {
  view: 'race',
  distance: 1000,
  raceTrigger: 0,
  raceRunning: true,
  slowMotion: true,
  pressureAtm: 1.0,
  bellAudioEnabled: false,
};

export default function App() {
  const [lang, setLang] = useState<Language>('bn');
  const [activeModule, setActiveModule] = useState<ModuleId>(1);
  const [m1, setM1] = useState<Module1State>(INITIAL_M1);
  const [m2, setM2] = useState<Module2State>(INITIAL_M2);
  const [m3, setM3] = useState<Module3State>(INITIAL_M3);

  const pumpAnimRef = useRef<number | null>(null);
  const t = TRANSLATIONS[lang];

  // Sync HTML lang attribute for optimal Bengali/Latin typography
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Keep Module 1 Web Audio frequency synced live
  useEffect(() => {
    if (activeModule === 1 && m1.isPlayingAudio) {
      acousticAudio.updateToneFrequency(m1.frequency);
    }
  }, [activeModule, m1.frequency, m1.isPlayingAudio]);

  // Keep Module 3 Bell Jar Audio pressure synced live
  useEffect(() => {
    if (activeModule === 3 && m3.view === 'belljar' && m3.bellAudioEnabled) {
      acousticAudio.updateBellPressure(m3.pressureAtm);
    }
  }, [activeModule, m3.view, m3.bellAudioEnabled, m3.pressureAtm]);

  // Stop active audio safely when switching modules or views or unmounting
  useEffect(() => {
    if (activeModule !== 1 && m1.isPlayingAudio) {
      acousticAudio.stopTone();
      setM1((prev) => ({ ...prev, isPlayingAudio: false }));
    }
    if ((activeModule !== 3 || m3.view !== 'belljar') && m3.bellAudioEnabled) {
      acousticAudio.stopBellRinging();
      setM3((prev) => ({ ...prev, bellAudioEnabled: false }));
    }
  }, [activeModule, m3.view, m1.isPlayingAudio, m3.bellAudioEnabled]);

  useEffect(() => {
    return () => {
      acousticAudio.stopAll();
      if (pumpAnimRef.current !== null) {
        cancelAnimationFrame(pumpAnimRef.current);
      }
    };
  }, []);

  const stopPumpAnim = () => {
    if (pumpAnimRef.current !== null) {
      cancelAnimationFrame(pumpAnimRef.current);
      pumpAnimRef.current = null;
    }
  };

  const handleToggleAudioM1 = () => {
    if (m1.isPlayingAudio) {
      acousticAudio.stopTone();
      setM1((prev) => ({ ...prev, isPlayingAudio: false }));
    } else {
      acousticAudio.startTone(m1.frequency);
      setM1((prev) => ({ ...prev, isPlayingAudio: true }));
    }
  };

  const handleToggleBellAudio = () => {
    if (m3.bellAudioEnabled) {
      acousticAudio.stopBellRinging();
      setM3((prev) => ({ ...prev, bellAudioEnabled: false }));
    } else {
      acousticAudio.startBellRinging(m3.pressureAtm);
      setM3((prev) => ({ ...prev, bellAudioEnabled: true }));
    }
  };

  const animatePressureTo = (target: number) => {
    stopPumpAnim();
    const startVal = m3.pressureAtm;
    const startTime = performance.now();
    const duration = 2200;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const u = Math.min(1, elapsed / duration);
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - u, 2.4);
      const next = Math.round((startVal + (target - startVal) * eased) * 100) / 100;
      setM3((prev) => ({ ...prev, pressureAtm: next }));
      if (u < 1) {
        pumpAnimRef.current = requestAnimationFrame(step);
      } else {
        pumpAnimRef.current = null;
      }
    };

    pumpAnimRef.current = requestAnimationFrame(step);
  };

  const handleReset = () => {
    stopPumpAnim();
    acousticAudio.stopAll();
    if (activeModule === 1) {
      setM1(INITIAL_M1);
    } else if (activeModule === 2) {
      setM2({ ...INITIAL_M2, pulseTrigger: m2.pulseTrigger + 1 });
    } else {
      setM3({ ...INITIAL_M3, view: m3.view, raceTrigger: m3.raceTrigger + 1 });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-sky-50 text-slate-950">
      {/* ================= TOP NAVIGATION & BRANDING BAR ================= */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-sky-200 px-4 lg:px-6 py-3">
        <div className="max-w-[1680px] mx-auto flex flex-wrap xl:flex-nowrap items-center justify-between gap-3 xl:gap-6">
          {/* Left: Dynamic Studio Title */}
          <div className="min-w-0 shrink">
            <h1 className="text-base sm:text-lg font-extrabold text-slate-950 tracking-tight truncate">
              {t.studioTitle}
            </h1>
          </div>

          {/* Center: 3 Interactive Lab Mode Tabs (Pill Navigation) */}
          <nav
            aria-label="Simulation Modules"
            className="order-3 xl:order-2 w-full xl:w-auto flex items-center gap-1 p-1 bg-sky-100/80 border border-sky-200/80 rounded-full overflow-x-auto"
          >
            {([1, 2, 3] as ModuleId[]).map((modId) => {
              const active = activeModule === modId;
              const label =
                modId === 1
                  ? t.tabs.m1Short
                  : modId === 2
                    ? t.tabs.m2Short
                    : t.tabs.m3Short;
              return (
                <button
                  key={modId}
                  type="button"
                  onClick={() => setActiveModule(modId)}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-white/60'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Right: Language Switcher, Reset Button & Bold Red Institution Badge */}
          <div className="order-2 xl:order-3 flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Instant Language Switcher */}
            <div
              role="group"
              aria-label="Language"
              className="flex items-center p-0.5 bg-sky-50 border border-sky-200 rounded-full"
            >
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  lang === 'bn'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                English
              </button>
            </div>

            {/* Reset Button */}
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-white text-slate-800 border border-sky-200 hover:bg-sky-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
              <span>{t.reset}</span>
            </button>

            {/* Bold Red Institution Badge */}
            <span className="bg-rose-50 border border-rose-300 text-rose-600 font-extrabold px-3 py-1 rounded-full text-sm whitespace-nowrap shrink-0">
              {t.institutionBadge}
            </span>
          </div>
        </div>
      </header>

      {/* ================= GLOBAL 3-COLUMN DASHBOARD LAYOUT ================= */}
      <main className="flex-1 w-full max-w-[1680px] mx-auto px-4 lg:px-6 py-4 lg:py-5 flex flex-col lg:flex-row items-stretch gap-4 lg:gap-5">
        {/* Left Control Dock (Fixed 340px on xl) */}
        <LeftControlDock
          activeModule={activeModule}
          lang={lang}
          t={t}
          m1={m1}
          m2={m2}
          m3={m3}
          onUpdateM1={(patch) => setM1((prev) => ({ ...prev, ...patch }))}
          onToggleAudioM1={handleToggleAudioM1}
          onUpdateM2={(patch) => setM2((prev) => ({ ...prev, ...patch }))}
          onSendPulseM2={() =>
            setM2((prev) => ({ ...prev, pulseTrigger: prev.pulseTrigger + 1 }))
          }
          onUpdateM3={(patch) => {
            if (patch.pressureAtm !== undefined) stopPumpAnim();
            setM3((prev) => ({
              ...prev,
              ...patch,
              raceTrigger:
                patch.distance !== undefined ? prev.raceTrigger + 1 : prev.raceTrigger,
            }));
          }}
          onLaunchRaceM3={() =>
            setM3((prev) => ({
              ...prev,
              raceRunning: true,
              raceTrigger: prev.raceTrigger + 1,
            }))
          }
          onEvacuateJar={() => animatePressureTo(0.0)}
          onRefillJar={() => animatePressureTo(1.0)}
          onToggleBellAudio={handleToggleBellAudio}
        />

        {/* Center Flexible 60 FPS High-DPI Canvas Stage */}
        <section
          aria-label="Simulation Stage"
          className="flex-1 min-w-0 flex flex-col"
        >
          {activeModule === 1 && (
            <Module1Stage
              lang={lang}
              t={t}
              state={m1}
              onFrequencyChange={(freq) =>
                setM1((prev) => ({ ...prev, frequency: freq }))
              }
            />
          )}
          {activeModule === 2 && (
            <Module2Stage
              lang={lang}
              t={t}
              state={m2}
              onTemperatureChange={(temp) =>
                setM2((prev) => ({ ...prev, temperature: temp }))
              }
            />
          )}
          {activeModule === 3 && (
            <Module3Stage lang={lang} t={t} state={m3} />
          )}
        </section>

        {/* Right Telemetry Panel (Fixed 330px on xl) */}
        <RightTelemetryPanel
          activeModule={activeModule}
          lang={lang}
          t={t}
          m1={m1}
          m2={m2}
          m3={m3}
        />
      </main>
    </div>
  );
}
