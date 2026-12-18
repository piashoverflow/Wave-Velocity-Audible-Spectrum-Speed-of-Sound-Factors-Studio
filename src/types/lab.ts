export type Language = 'bn' | 'en';

export type ModuleId = 1 | 2 | 3;

export type MediumPresetId = 'air0' | 'air20' | 'water';

export type AcousticBand = 'infrasound' | 'audible' | 'ultrasound';

export type Module3View = 'race' | 'belljar';

export interface MediumPreset {
  id: MediumPresetId;
  speed: number; // m/s
  labelBn: string;
  labelEn: string;
  shortBn: string;
  shortEn: string;
}

export interface FrequencyPreset {
  id: string;
  frequency: number; // Hz
  labelBn: string;
  labelEn: string;
  band: AcousticBand;
}

export interface Module1State {
  frequency: number; // 5 Hz to 50000 Hz
  mediumId: MediumPresetId;
  isPlayingAudio: boolean;
  isPaused: boolean;
  showWaveOverlay: boolean;
}

export interface Module2State {
  temperature: number; // -20 to +50 °C
  humidity: number; // 0 to 100 %
  pulseTrigger: number; // increments to fire a pulse
  autoPulse: boolean;
}

export interface Module3State {
  view: Module3View;
  distance: number; // 100 to 2000 m
  raceTrigger: number; // increments to restart race
  raceRunning: boolean;
  slowMotion: boolean;
  pressureAtm: number; // 0.00 to 1.00 atm
  bellAudioEnabled: boolean;
}
