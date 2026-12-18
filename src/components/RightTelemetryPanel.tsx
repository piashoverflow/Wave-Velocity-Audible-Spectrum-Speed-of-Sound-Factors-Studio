import React from 'react';
import {
  Language,
  Module1State,
  Module2State,
  Module3State,
  ModuleId,
} from '../types/lab';
import { Translations } from '../i18n/translations';
import {
  computeAirAcoustics,
  computeArrivalTime,
  formatFrequency,
  formatPeriod,
  formatTimeSeconds,
  formatWavelength,
  getAcousticBand,
  MEDIUM_PRESETS,
  RACE_MEDIA,
} from '../utils/physics';

interface RightTelemetryPanelProps {
  activeModule: ModuleId;
  lang: Language;
  t: Translations;
  m1: Module1State;
  m2: Module2State;
  m3: Module3State;
}

export const RightTelemetryPanel: React.FC<RightTelemetryPanelProps> = ({
  activeModule,
  lang,
  t,
  m1,
  m2,
  m3,
}) => {
  const isBn = lang === 'bn';

  // Module 1 calculations
  const m1Medium = MEDIUM_PRESETS[m1.mediumId];
  const m1V = m1Medium.speed;
  const m1F = m1.frequency;
  const m1Lambda = m1V / m1F;
  const m1Period = 1 / m1F;
  const m1Band = getAcousticBand(m1F);

  // Module 2 calculations
  const m2Air = computeAirAcoustics(m2.temperature, m2.humidity);

  // Module 3 calculations
  const tSteel = computeArrivalTime(m3.distance, 5130) ?? 0;
  const tAir = computeArrivalTime(m3.distance, 343) ?? 0;
  const deltaTAirSteel = tAir - tSteel;

  return (
    <aside className="w-full lg:w-[300px] xl:w-[330px] shrink-0 bg-white/95 border border-sky-200 shadow-sm rounded-2xl p-5 flex flex-col gap-5 studio-scroll lg:max-h-[calc(100vh-112px)] lg:overflow-y-auto">
      <div className="flex items-center justify-between border-b border-sky-100 pb-3">
        <h2 className="text-base font-bold text-slate-950 tracking-tight">
          {t.common.liveTelemetry}
        </h2>
      </div>

      {/* ================= MODULE 1 TELEMETRY ================= */}
      {activeModule === 1 && (
        <div className="flex flex-col gap-4">
          {/* Live Equation Substitution Block */}
          <div className="bg-sky-50/80 border border-sky-200/80 rounded-xl p-3.5 space-y-2">
            <div className="text-xs font-bold text-sky-900">
              {t.m1.telemetry.eqTitle}
            </div>
            <div className="font-mono-tabular text-sm font-bold text-slate-950">
              v = f × λ
            </div>
            <div className="font-mono-tabular text-xs text-slate-700 leading-relaxed">
              {m1V} m/s = {formatFrequency(m1F)} ×{' '}
              <span className="font-bold text-emerald-700">
                {formatWavelength(m1Lambda)}
              </span>
            </div>
            <div className="text-[11.5px] text-slate-600 pt-1 border-t border-sky-200/60">
              {t.m1.telemetry.inverseRelation}
            </div>
          </div>

          {/* Tabular Readout List */}
          <div className="divide-y divide-sky-100 text-sm">
            <div className="py-2.5 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 font-medium">{t.m1.telemetry.frequency}</span>
              <span className="font-mono-tabular font-bold text-slate-950">
                {formatFrequency(m1F)}
              </span>
            </div>
            <div className="py-2.5 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 font-medium">{t.m1.telemetry.waveSpeed}</span>
              <span className="font-mono-tabular font-bold text-sky-700">
                {m1V} m/s
              </span>
            </div>
            <div className="py-2.5 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 font-medium">{t.m1.telemetry.wavelength}</span>
              <span className="font-mono-tabular font-bold text-emerald-700">
                {formatWavelength(m1Lambda)}
              </span>
            </div>
            <div className="py-2.5 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 font-medium">{t.m1.telemetry.period}</span>
              <span className="font-mono-tabular font-bold text-slate-900">
                {formatPeriod(m1Period)}
              </span>
            </div>
          </div>

          {/* Acoustic Band Classification */}
          <div
            className={`rounded-xl p-3.5 border space-y-1 ${
              m1Band === 'infrasound'
                ? 'bg-amber-50/90 border-amber-200 text-amber-950'
                : m1Band === 'audible'
                  ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                  : 'bg-sky-50/90 border-sky-200 text-sky-950'
            }`}
          >
            <div className="text-[11px] font-semibold opacity-75">
              {t.m1.telemetry.bandStatus}
            </div>
            <div className="text-sm font-bold">
              {m1Band === 'infrasound'
                ? t.m1.bands.infrasound
                : m1Band === 'audible'
                  ? t.m1.bands.audible
                  : t.m1.bands.ultrasound}
            </div>
            <p className="text-xs leading-relaxed opacity-90">
              {m1Band === 'infrasound'
                ? t.m1.bands.infrasoundDesc
                : m1Band === 'audible'
                  ? t.m1.bands.audibleDesc
                  : t.m1.bands.ultrasoundDesc}
            </p>
          </div>

          {/* Key Physics Insight */}
          <div className="pt-3 border-t border-sky-100 space-y-1.5">
            <div className="text-xs font-bold text-slate-900">{t.common.keyTakeaway}</div>
            <p className="text-xs leading-relaxed text-slate-600">
              {t.m1.telemetry.takeaway}
            </p>
          </div>
        </div>
      )}

      {/* ================= MODULE 2 TELEMETRY ================= */}
      {activeModule === 2 && (
        <div className="flex flex-col gap-4">
          {/* Exact Formula Substitution */}
          <div className="bg-sky-50/80 border border-sky-200/80 rounded-xl p-3.5 space-y-2">
            <div className="text-xs font-bold text-sky-900">
              {t.m2.telemetry.eqTitle}
            </div>
            <div className="font-mono-tabular text-xs font-semibold text-slate-800">
              v = v₀√(T / 273) = 330√({m2Air.kelvin} / 273)
            </div>
            <div className="flex items-baseline justify-between pt-1 border-t border-sky-200/60">
              <span className="text-xs font-semibold text-slate-600">
                {t.m2.telemetry.humidSpeed}
              </span>
              <span className="font-mono-tabular text-lg font-extrabold text-emerald-700">
                {m2Air.vHumid.toFixed(2)} m/s
              </span>
            </div>
          </div>

          {/* Tabular Quantitative Metrics */}
          <div className="divide-y divide-sky-100 text-sm">
            <div className="py-2 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 text-xs font-medium">{t.m2.telemetry.absTemp}</span>
              <span className="font-mono-tabular text-sm font-bold text-slate-950">
                {m2Air.kelvin} K
              </span>
            </div>
            <div className="py-2 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 text-xs font-medium">{t.m2.telemetry.exactSpeed}</span>
              <span className="font-mono-tabular text-sm font-bold text-sky-700">
                {m2Air.vDryExact.toFixed(2)} m/s
              </span>
            </div>
            <div className="py-2 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 text-xs font-medium">{t.m2.telemetry.linearSpeed}</span>
              <span className="font-mono-tabular text-sm font-semibold text-slate-700">
                {m2Air.vLinearApprox.toFixed(2)} m/s
              </span>
            </div>
            <div className="py-2 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 text-xs font-medium">{t.m2.telemetry.humidityBoost}</span>
              <span className="font-mono-tabular text-sm font-bold text-emerald-700">
                +{m2Air.humidityBoost.toFixed(2)} m/s
              </span>
            </div>
            <div className="py-2 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 text-xs font-medium">{t.m2.telemetry.airDensity}</span>
              <span className="font-mono-tabular text-sm font-bold text-slate-900">
                {m2Air.densityHumid.toFixed(4)} kg/m³
              </span>
            </div>
            <div className="py-2 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 text-xs font-medium">{t.m2.telemetry.molarMass}</span>
              <span className="font-mono-tabular text-sm font-semibold text-slate-800">
                {m2Air.molarMassMix.toFixed(2)} g/mol
              </span>
            </div>
          </div>

          {/* Pedagogical Explanation */}
          <div className="pt-3 border-t border-sky-100 space-y-1.5">
            <div className="text-xs font-bold text-slate-900">{t.common.keyTakeaway}</div>
            <p className="text-xs leading-relaxed text-slate-600">
              {t.m2.telemetry.takeaway}
            </p>
          </div>
        </div>
      )}

      {/* ================= MODULE 3 TELEMETRY ================= */}
      {activeModule === 3 && m3.view === 'race' && (
        <div className="flex flex-col gap-4">
          <div className="text-xs font-bold text-slate-900">
            {t.m3.telemetry.raceTableTitle}
          </div>

          {/* Crisp Tabular Arrival Time Table */}
          <div className="overflow-hidden rounded-xl border border-sky-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-sky-50 text-[11px] font-bold text-slate-700 border-b border-sky-200">
                  <th className="py-2 px-2.5">{t.m3.telemetry.mediumCol}</th>
                  <th className="py-2 px-2 text-right">{t.m3.telemetry.speedCol}</th>
                  <th className="py-2 px-2.5 text-right">{t.m3.telemetry.timeCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100 text-xs">
                {RACE_MEDIA.map((med) => {
                  const arr = computeArrivalTime(m3.distance, med.speed);
                  return (
                    <tr key={med.id} className="bg-white">
                      <td className="py-2.5 px-2.5 font-semibold text-slate-900">
                        {isBn ? med.stateBn : med.stateEn}
                        <span className="block text-[10.5px] font-normal text-slate-500">
                          {isBn ? med.nameBn.split(' ')[0] : med.nameEn.split(' ')[0]}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-tabular text-slate-700">
                        {med.speed} m/s
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-mono-tabular font-bold ${
                          med.id === 'steel'
                            ? 'text-emerald-700'
                            : med.id === 'vacuum'
                              ? 'text-rose-600'
                              : 'text-slate-950'
                        }`}
                      >
                        {formatTimeSeconds(arr)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Time Difference Solver Card */}
          <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 space-y-1.5">
            <div className="text-xs font-bold text-emerald-950">
              {t.m3.telemetry.timeDiffTitle}
            </div>
            <div className="font-mono-tabular text-xs text-emerald-900">
              {t.m3.telemetry.timeDiffFormula}
            </div>
            <div className="font-mono-tabular text-xs text-slate-700">
              = {tAir.toFixed(3)} s − {tSteel.toFixed(3)} s
            </div>
            <div className="font-mono-tabular text-lg font-extrabold text-emerald-700 pt-0.5">
              Δt = {deltaTAirSteel.toFixed(3)} s
            </div>
          </div>

          {/* Railway Insight */}
          <div className="pt-2 border-t border-sky-100 space-y-1.5">
            <div className="text-xs font-bold text-slate-900">{t.common.keyTakeaway}</div>
            <p className="text-xs leading-relaxed text-slate-600">
              {t.m3.telemetry.railwayInsight}
            </p>
          </div>
        </div>
      )}

      {activeModule === 3 && m3.view === 'belljar' && (
        <div className="flex flex-col gap-4">
          <div className="bg-sky-50/80 border border-sky-200/80 rounded-xl p-3.5 space-y-1.5">
            <div className="text-xs font-bold text-sky-900">
              {t.m3.telemetry.bellTelemetryTitle}
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-600">{t.m3.telemetry.internalPressure}</span>
              <span
                className={`font-mono-tabular text-lg font-extrabold ${
                  m3.pressureAtm < 0.05 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {m3.pressureAtm.toFixed(2)} atm
              </span>
            </div>
          </div>

          <div className="divide-y divide-sky-100 text-sm">
            <div className="py-2.5 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 text-xs font-medium">
                {t.m3.telemetry.airMolecules}
              </span>
              <span className="font-mono-tabular text-sm font-bold text-sky-700">
                {Math.round(m3.pressureAtm * 100)}%
              </span>
            </div>
            <div className="py-2.5 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 text-xs font-medium">
                {t.m3.telemetry.acousticIntensity}
              </span>
              <span
                className={`font-mono-tabular text-sm font-bold ${
                  m3.pressureAtm < 0.05 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {m3.pressureAtm < 0.02 ? '0% (0 dB)' : `${Math.round(m3.pressureAtm * 100)}%`}
              </span>
            </div>
            <div className="py-2.5 flex items-baseline justify-between gap-2">
              <span className="text-slate-600 text-xs font-medium">
                {t.m3.telemetry.hammerState}
              </span>
              <span className="text-xs font-bold text-amber-700">
                {t.m3.telemetry.hammerActive}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-sky-100 space-y-1.5">
            <div className="text-xs font-bold text-slate-900">{t.common.keyTakeaway}</div>
            <p className="text-xs leading-relaxed text-slate-600">
              {t.m3.telemetry.bellTakeaway}
            </p>
          </div>
        </div>
      )}
    </aside>
  );
};
