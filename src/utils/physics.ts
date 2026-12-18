import { AcousticBand, FrequencyPreset, MediumPreset, MediumPresetId } from '../types/lab';

export const FREQ_MIN = 5;
export const FREQ_MAX = 50000;
export const SPECTRUM_MIN = 1;
export const SPECTRUM_MAX = 100000;
export const AUDIO_SAFE_MIN = 60;
export const AUDIO_SAFE_MAX = 8000;

export const MEDIUM_PRESETS: Record<MediumPresetId, MediumPreset> = {
  air0: {
    id: 'air0',
    speed: 330,
    labelBn: 'বায়ু (0°C) — 330 m/s',
    labelEn: 'Air (0°C) — 330 m/s',
    shortBn: 'বায়ু (0°C)',
    shortEn: 'Air (0°C)',
  },
  air20: {
    id: 'air20',
    speed: 343,
    labelBn: 'বায়ু (20°C) — 343 m/s',
    labelEn: 'Air (20°C) — 343 m/s',
    shortBn: 'বায়ু (20°C)',
    shortEn: 'Air (20°C)',
  },
  water: {
    id: 'water',
    speed: 1493,
    labelBn: 'বিশুদ্ধ পানি — 1493 m/s',
    labelEn: 'Pure Water — 1493 m/s',
    shortBn: 'পানি',
    shortEn: 'Water',
  },
};

export const FREQUENCY_PRESETS: FrequencyPreset[] = [
  {
    id: 'infra10',
    frequency: 10,
    labelBn: 'শব্দেতর 10 Hz',
    labelEn: 'Infrasound 10 Hz',
    band: 'infrasound',
  },
  {
    id: 'fork256',
    frequency: 256,
    labelBn: 'সুরশলাকা 256 Hz',
    labelEn: 'Tuning Fork 256 Hz',
    band: 'audible',
  },
  {
    id: 'concert440',
    frequency: 440,
    labelBn: 'কনসার্ট A 440 Hz',
    labelEn: 'Concert A 440 Hz',
    band: 'audible',
  },
  {
    id: 'high4000',
    frequency: 4000,
    labelBn: 'উচ্চ কম্পাঙ্ক 4000 Hz',
    labelEn: 'High Pitch 4000 Hz',
    band: 'audible',
  },
  {
    id: 'ultra40k',
    frequency: 40000,
    labelBn: 'শব্দোত্তর 40 kHz',
    labelEn: 'Ultrasound 40 kHz',
    band: 'ultrasound',
  },
];

export function freqToSliderNorm(freq: number): number {
  const clamped = Math.max(FREQ_MIN, Math.min(FREQ_MAX, freq));
  return (Math.log10(clamped) - Math.log10(FREQ_MIN)) / (Math.log10(FREQ_MAX) - Math.log10(FREQ_MIN));
}

export function sliderNormToFreq(norm: number): number {
  const clamped = Math.max(0, Math.min(1, norm));
  const raw = Math.pow(10, Math.log10(FREQ_MIN) + clamped * (Math.log10(FREQ_MAX) - Math.log10(FREQ_MIN)));
  if (raw < 20) return Math.round(raw * 10) / 10;
  if (raw < 1000) return Math.round(raw);
  if (raw < 10000) return Math.round(raw / 10) * 10;
  return Math.round(raw / 100) * 100;
}

export function freqToSpectrumNorm(freq: number): number {
  const clamped = Math.max(SPECTRUM_MIN, Math.min(SPECTRUM_MAX, freq));
  return (Math.log10(clamped) - Math.log10(SPECTRUM_MIN)) / (Math.log10(SPECTRUM_MAX) - Math.log10(SPECTRUM_MIN));
}

export function spectrumNormToFreq(norm: number): number {
  const clamped = Math.max(0, Math.min(1, norm));
  const raw = Math.pow(10, Math.log10(SPECTRUM_MIN) + clamped * (Math.log10(SPECTRUM_MAX) - Math.log10(SPECTRUM_MIN)));
  return Math.max(FREQ_MIN, Math.min(FREQ_MAX, raw < 20 ? Math.round(raw * 10) / 10 : Math.round(raw)));
}

export function getAcousticBand(freq: number): AcousticBand {
  if (freq < 20) return 'infrasound';
  if (freq <= 20000) return 'audible';
  return 'ultrasound';
}

export function formatFrequency(freq: number): string {
  if (freq >= 1000) {
    const khz = freq / 1000;
    return `${khz % 1 === 0 ? khz.toFixed(0) : khz.toFixed(2)} kHz`;
  }
  return `${freq % 1 === 0 ? freq.toFixed(0) : freq.toFixed(1)} Hz`;
}

export function formatWavelength(lambdaMeters: number): string {
  if (lambdaMeters >= 1) {
    return `${lambdaMeters.toFixed(2)} m`;
  }
  if (lambdaMeters >= 0.01) {
    return `${(lambdaMeters * 100).toFixed(2)} cm`;
  }
  return `${(lambdaMeters * 1000).toFixed(2)} mm`;
}

export function formatPeriod(periodSeconds: number): string {
  if (periodSeconds >= 0.1) {
    return `${periodSeconds.toFixed(3)} s`;
  }
  if (periodSeconds >= 0.001) {
    return `${(periodSeconds * 1000).toFixed(2)} ms`;
  }
  return `${(periodSeconds * 1_000_000).toFixed(1)} µs`;
}

// --- MODULE 2: Temperature & Humidity Sound Speed Physics ---

export const V0_AIR = 330; // m/s at 0 °C
export const T0_KELVIN = 273; // standard textbook 0 °C in K

export interface AirAcousticsResult {
  celsius: number;
  kelvin: number;
  vDryExact: number;
  vLinearApprox: number;
  vHumid: number;
  humidityBoost: number;
  densityDry: number; // kg/m^3
  densityHumid: number; // kg/m^3
  molarMassMix: number; // g/mol
  waterVaporMoleFraction: number;
}

/**
 * Computes dry & humid air sound speed and density.
 * Uses v_dry = 330 * sqrt((273 + θ) / 273), linear approx 330 + 0.61*θ,
 * and thermodynamic vapor-pressure adjustment for water vapor (18.015 g/mol vs dry air 28.965 g/mol).
 */
export function computeAirAcoustics(celsius: number, relativeHumidity: number): AirAcousticsResult {
  const T = celsius + T0_KELVIN;
  const vDryExact = V0_AIR * Math.sqrt(T / T0_KELVIN);
  const vLinearApprox = V0_AIR + 0.61 * celsius;

  // Saturation vapor pressure in Pascals (Tetens / Magnus formula)
  const pSatPa = 610.94 * Math.exp((17.625 * celsius) / (celsius + 243.04));
  const pAtm = 101325; // Pa
  const rh = Math.max(0, Math.min(100, relativeHumidity)) / 100;
  const pVapor = Math.min(rh * pSatPa, pAtm * 0.45);
  const xw = pVapor / pAtm; // mole fraction of H2O

  const M_DRY = 28.965; // g/mol
  const M_H2O = 18.015; // g/mol
  const GAMMA_DRY = 1.4;
  const GAMMA_H2O = 1.33;
  const R_UNIVERSAL = 8.31446; // J/(mol*K)

  const molarMassMix = (1 - xw) * M_DRY + xw * M_H2O;
  // Mixture adiabatic index gamma_mix via weighted molar heat capacity
  const cvDry = 1 / (GAMMA_DRY - 1);
  const cvH2o = 1 / (GAMMA_H2O - 1);
  const cvMix = (1 - xw) * cvDry + xw * cvH2o;
  const gammaMix = 1 + 1 / cvMix;

  // Air densities (kg/m^3) using T_real = celsius + 273.15
  const TReal = celsius + 273.15;
  const densityDry = (pAtm * (M_DRY / 1000)) / (R_UNIVERSAL * TReal);
  const densityHumid = (pAtm * (molarMassMix / 1000)) / (R_UNIVERSAL * TReal);

  // Speed ratio from v = sqrt(gamma * R * T / M)
  const humidityFactor = Math.sqrt((gammaMix / molarMassMix) / (GAMMA_DRY / M_DRY));
  const vHumid = vDryExact * humidityFactor;
  const humidityBoost = vHumid - vDryExact;

  return {
    celsius,
    kelvin: T,
    vDryExact,
    vLinearApprox,
    vHumid,
    humidityBoost,
    densityDry,
    densityHumid,
    molarMassMix,
    waterVaporMoleFraction: xw,
  };
}

// --- MODULE 3: Multi-Medium Pulse Race & Vacuum Bell Jar ---

export interface RaceMediumSpec {
  id: 'steel' | 'water' | 'air' | 'vacuum';
  speed: number; // m/s
  nameBn: string;
  nameEn: string;
  stateBn: string;
  stateEn: string;
  modulusLabel: string;
  accentColor: string;
  trackBg: string;
}

export const RACE_MEDIA: RaceMediumSpec[] = [
  {
    id: 'steel',
    speed: 5130,
    nameBn: 'ইস্পাত / লোহার রেললাইন',
    nameEn: 'Steel / Iron Rail',
    stateBn: 'কঠিন',
    stateEn: 'Solid',
    modulusLabel: 'E ≈ 200 GPa',
    accentColor: '#059669',
    trackBg: '#ecfdf5',
  },
  {
    id: 'water',
    speed: 1493,
    nameBn: 'বিশুদ্ধ পানি',
    nameEn: 'Pure Water',
    stateBn: 'তরল',
    stateEn: 'Liquid',
    modulusLabel: 'K ≈ 2.2 GPa',
    accentColor: '#0284c7',
    trackBg: '#f0f9ff',
  },
  {
    id: 'air',
    speed: 343,
    nameBn: 'বায়ু (20°C)',
    nameEn: 'Air (20°C)',
    stateBn: 'বায়বীয়',
    stateEn: 'Gas',
    modulusLabel: 'K ≈ 0.00014 GPa',
    accentColor: '#d97706',
    trackBg: '#fffbeb',
  },
  {
    id: 'vacuum',
    speed: 0,
    nameBn: 'শূন্যস্থান (Vacuum)',
    nameEn: 'Vacuum',
    stateBn: 'মাধ্যমবিহীন',
    stateEn: 'No Medium',
    modulusLabel: 'ρ = 0 kg/m³',
    accentColor: '#e11d48',
    trackBg: '#fff1f2',
  },
];

export function computeArrivalTime(distanceMeters: number, speedMs: number): number | null {
  if (speedMs <= 0) return null;
  return distanceMeters / speedMs;
}

export function formatTimeSeconds(seconds: number | null): string {
  if (seconds === null) return '∞';
  if (seconds < 1) {
    return `${(seconds * 1000).toFixed(1)} ms`;
  }
  return `${seconds.toFixed(3)} s`;
}
