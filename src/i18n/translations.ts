import { Language } from '../types/lab';

export interface Translations {
  studioTitle: string;
  institutionBadge: string;
  reset: string;
  tabs: {
    m1Short: string;
    m1Full: string;
    m2Short: string;
    m2Full: string;
    m3Short: string;
    m3Full: string;
  };
  common: {
    controlDock: string;
    liveTelemetry: string;
    keyTakeaway: string;
    pause: string;
    resume: string;
  };
  m1: {
    stageTitle: string;
    spectrumTitle: string;
    spectrumHint: string;
    tunnelTitle: string;
    frequencyLabel: string;
    quickPresets: string;
    mediumSpeed: string;
    audioTitle: string;
    listenTone: string;
    stopTone: string;
    safeRangeNote: string;
    outOfSafeRange: string;
    waveOverlayToggle: string;
    compression: string;
    rarefaction: string;
    wavelengthBracket: string;
    bands: {
      infrasound: string;
      infrasoundDesc: string;
      audible: string;
      audibleDesc: string;
      ultrasound: string;
      ultrasoundDesc: string;
    };
    markers: {
      elephant: string;
      human: string;
      batSonar: string;
    };
    telemetry: {
      eqTitle: string;
      frequency: string;
      waveSpeed: string;
      wavelength: string;
      period: string;
      bandStatus: string;
      inverseRelation: string;
      takeaway: string;
    };
  };
  m2: {
    stageTitle: string;
    chamberTitle: string;
    graphTitle: string;
    graphHint: string;
    tempLabel: string;
    humidityLabel: string;
    dryAirTag: string;
    moistAirTag: string;
    sendPulse: string;
    autoPulseLabel: string;
    n2o2Legend: string;
    h2oLegend: string;
    pulseWavefront: string;
    dryCurve: string;
    humidCurve: string;
    linearCurve: string;
    telemetry: {
      eqTitle: string;
      absTemp: string;
      exactSpeed: string;
      linearSpeed: string;
      humidSpeed: string;
      airDensity: string;
      humidityBoost: string;
      molarMass: string;
      takeaway: string;
    };
  };
  m3: {
    stageTitleRace: string;
    stageTitleBell: string;
    viewSwitcher: string;
    viewRace: string;
    viewBellJar: string;
    distanceLabel: string;
    launchPulse: string;
    slowMotion: string;
    realTime: string;
    pressureLabel: string;
    evacuatePump: string;
    refillAir: string;
    bellAudioOn: string;
    bellAudioOff: string;
    noMediumBlocked: string;
    hammerStriking: string;
    audibleLevel: string;
    silentVacuum: string;
    arrivalRank1: string;
    arrivalRank2: string;
    arrivalRank3: string;
    noArrival: string;
    telemetry: {
      raceTableTitle: string;
      mediumCol: string;
      speedCol: string;
      timeCol: string;
      timeDiffTitle: string;
      timeDiffFormula: string;
      railwayInsight: string;
      bellTelemetryTitle: string;
      internalPressure: string;
      airMolecules: string;
      acousticIntensity: string;
      hammerState: string;
      hammerActive: string;
      bellTakeaway: string;
    };
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  bn: {
    studioTitle: 'তরঙ্গবেগ, শ্রাব্যতার পাল্লা ও শব্দের বেগের প্রভাব ল্যাব',
    institutionBadge: 'উদ্ভাস',
    reset: 'রিসেট',
    tabs: {
      m1Short: 'মডিউল ১: তরঙ্গবেগ ও শ্রাব্যতার পাল্লা',
      m1Full: 'মডিউল ১: তরঙ্গবেগ (v = fλ) ও শ্রাব্যতার পাল্লা',
      m2Short: 'মডিউল ২: তাপমাত্রা ও আর্দ্রতা',
      m2Full: 'মডিউল ২: তাপমাত্রা (v ∝ √T) ও আর্দ্রতার সাথে শব্দের বেগ',
      m3Short: 'মডিউল ৩: মাধ্যম ও বায়ুশূন্য পাত্র',
      m3Full: 'মডিউল ৩: বিভিন্ন মাধ্যমে শব্দের বেগ ও বায়ুশূন্য পাত্র',
    },
    common: {
      controlDock: 'নিয়ন্ত্রণ প্যানেল',
      liveTelemetry: 'লাইভ সমীকরণ ও বিশ্লেষণ',
      keyTakeaway: 'মূল পদার্থবিজ্ঞান পর্যবেক্ষণ',
      pause: 'বিরতি',
      resume: 'চালু করুন',
    },
    m1: {
      stageTitle: 'তরঙ্গবেগ ও শ্রাব্যতার পাল্লা সিমুলেশন',
      spectrumTitle: 'লগারিদমিক শ্রাব্যতার পাল্লা স্কেল (1 Hz — 100,000 Hz)',
      spectrumHint: 'কম্পাঙ্ক পরিবর্তন করতে স্কেলে ক্লিক বা ড্র্যাগ করুন',
      tunnelTitle: 'অনুদৈর্ঘ্য শব্দ তরঙ্গ সুড়ঙ্গ (ঘনীভবন ও প্রসারণ)',
      frequencyLabel: 'কম্পাঙ্ক (f)',
      quickPresets: 'দ্রুত কম্পাঙ্ক প্রিসেট',
      mediumSpeed: 'মাধ্যমের শব্দের বেগ (v)',
      audioTitle: 'ওয়েব অডিও টোন জেনারেটর',
      listenTone: 'শব্দ শুনুন (Web Audio)',
      stopTone: 'শব্দ বন্ধ করুন',
      safeRangeNote: 'নিরাপদ শ্রবণ পরিসীমা: 60 Hz – 8000 Hz (বিশুদ্ধ সাইন তরঙ্গ)',
      outOfSafeRange: 'নিরাপদ শ্রবণ সীমার বাইরে (নীরব)',
      waveOverlayToggle: 'চাপ-তরঙ্গ রেখা দেখান',
      compression: 'ঘনীভবন',
      rarefaction: 'প্রসারণ',
      wavelengthBracket: 'তরঙ্গদৈর্ঘ্য λ',
      bands: {
        infrasound: 'শব্দেতর তরঙ্গ (< 20 Hz)',
        infrasoundDesc: 'মানুষের শ্রবণসীমার নিচে — হাতি, তিমি ও ভূকম্পন সেন্সর শনাক্ত করে।',
        audible: 'শ্রাব্য শব্দ (20 Hz – 20 kHz)',
        audibleDesc: 'মানুষের কানের শ্রাব্যতার পাল্লা — নিম্ন স্বরে λ বড়, উচ্চ স্বরে λ ছোট।',
        ultrasound: 'শব্দোত্তর তরঙ্গ (> 20 kHz)',
        ultrasoundDesc: 'মানুষের শ্রবণসীমার ওপরে — বাদুড়, ডলফিন, সোনার ও আল্ট্রাসনোগ্রাফিতে ব্যবহৃত।',
      },
      markers: {
        elephant: 'হাতি / তিমি',
        human: 'মানুষের শ্রাব্যতা',
        batSonar: 'বাদুড় / সোনার',
      },
      telemetry: {
        eqTitle: 'তরঙ্গ সমীকরণ যাচাই (v = fλ)',
        frequency: 'কম্পাঙ্ক (f)',
        waveSpeed: 'তরঙ্গবেগ (v)',
        wavelength: 'তরঙ্গদৈর্ঘ্য (λ = v/f)',
        period: 'পর্যায়কাল (T = 1/f)',
        bandStatus: 'শব্দ তরঙ্গের শ্রেণি',
        inverseRelation: 'স্থির মাধ্যমে v ধ্রুবক → f বাড়লে λ সমানুপাতিক হারে কমে।',
        takeaway:
          'একই মাধ্যমে নির্দিষ্ট তাপমাত্রায় শব্দের বেগ v ধ্রুবক থাকে। তাই কম্পাঙ্ক f দ্বিগুণ হলে তরঙ্গদৈর্ঘ্য λ অর্ধেক হয়ে যায়।',
      },
    },
    m2: {
      stageTitle: 'বায়ুর তাপমাত্রা ও আর্দ্রতার আণবিক প্রভাব ল্যাব',
      chamberTitle: 'আণবিক বায়ু প্রকোষ্ঠ (তাপীয় সংঘর্ষ ও শব্দ স্পন্দন)',
      graphTitle: 'শব্দের বেগ বনাম সেলসিয়াস তাপমাত্রা (v বনাম θ)',
      graphHint: 'গ্রাফে ড্র্যাগ করে তাপমাত্রা পরিবর্তন করুন',
      tempLabel: 'বায়ুর তাপমাত্রা (θ)',
      humidityLabel: 'আপেক্ষিক আর্দ্রতা (RH)',
      dryAirTag: 'শুষ্ক বায়ু (0%)',
      moistAirTag: 'সম্পৃক্ত আর্দ্র বায়ু (100%)',
      sendPulse: 'শব্দ স্পন্দন পাঠান',
      autoPulseLabel: 'স্বয়ংক্রিয় স্পন্দন চালু',
      n2o2Legend: 'শুষ্ক বায়ু N₂/O₂ (29 g/mol)',
      h2oLegend: 'জলীয় বাষ্প H₂O (18 g/mol)',
      pulseWavefront: 'শব্দ তরঙ্গমুখ',
      dryCurve: 'শুষ্ক বায়ু v = 330√(T/273)',
      humidCurve: 'আর্দ্র বায়ু (বর্তমান RH)',
      linearCurve: 'রৈখিক আসন্ন মান (330 + 0.61θ)',
      telemetry: {
        eqTitle: 'তাপমাত্রা ও আর্দ্রতা সমীকরণ',
        absTemp: 'পরম তাপমাত্রা (T = θ + 273)',
        exactSpeed: 'শুষ্ক বায়ুতে বেগ v₀√(T/273)',
        linearSpeed: 'আসন্ন সূত্র (330 + 0.61θ)',
        humidSpeed: 'কার্যকর বেগ (আর্দ্রতাসহ)',
        airDensity: 'বায়ুর ঘনত্ব (ρ)',
        humidityBoost: 'আর্দ্রতাজনিত বেগ বৃদ্ধি (Δv)',
        molarMass: 'গড় মোলার ভর (M)',
        takeaway:
          'তাপমাত্রা বাড়লে অণুর গতিশক্তি বাড়ে (v ∝ √T)। আবার জলীয় বাষ্পের মোলার ভর (18) শুষ্ক বায়ুর (29) চেয়ে কম হওয়ায় আর্দ্র বায়ুর ঘনত্ব ρ কমে যায় ও শব্দের বেগ বাড়ে (v = √(γP/ρ))।',
      },
    },
    m3: {
      stageTitleRace: '৪-লেন বহু-মাধ্যম শব্দ তরঙ্গ প্রতিযোগিতা',
      stageTitleBell: 'বায়ুশূন্য পাত্রে বৈদ্যুতিক ঘণ্টার পরীক্ষা',
      viewSwitcher: 'পরীক্ষণ যন্ত্র নির্বাচন',
      viewRace: '৪-মাধ্যম শব্দ প্রতিযোগিতা',
      viewBellJar: 'বায়ুশূন্য পাত্র (Bell Jar)',
      distanceLabel: 'ট্র্যাকের দূরত্ব (d)',
      launchPulse: 'একসাথে শব্দ স্পন্দন ছাড়ুন',
      slowMotion: 'ধীর গতি (0.25×)',
      realTime: 'বাস্তব গতি (1×)',
      pressureLabel: 'পাত্রের ভেতরের বায়ুচাপ (P)',
      evacuatePump: 'বায়ু নিষ্কাশন পাম্প চালু',
      refillAir: 'পুনরায় বায়ু প্রবেশ করান',
      bellAudioOn: 'ঘণ্টার শব্দ চালু',
      bellAudioOff: 'ঘণ্টার শব্দ বন্ধ',
      noMediumBlocked: 'মাধ্যম নেই — তরঙ্গ অগ্রসর হতে পারে না',
      hammerStriking: 'হাতুড়ি অবিরত আঘাত করছে',
      audibleLevel: 'শ্রাব্য তীব্রতা',
      silentVacuum: 'সম্পূর্ণ নীরব (বায়ুশূন্য)',
      arrivalRank1: '১ম',
      arrivalRank2: '২য়',
      arrivalRank3: '৩য়',
      noArrival: 'পৌঁছায় না',
      telemetry: {
        raceTableTitle: 'মাধ্যমভেদে পৌঁছানোর সময় (t = d/v)',
        mediumCol: 'মাধ্যম',
        speedCol: 'বেগ (v)',
        timeCol: 'সময় (t)',
        timeDiffTitle: 'সময় পার্থক্য বিশ্লেষক (রেললাইন বনাম বায়ু)',
        timeDiffFormula: 'Δt = t(বায়ু) − t(ইস্পাত)',
        railwayInsight:
          'ইস্পাতে শব্দের বেগ বায়ুর প্রায় ১৫ গুণ। তাই রেললাইনে কান পাতলে দূরবর্তী ট্রেনের শব্দ বাতাসের চেয়ে অনেক আগেই শোনা যায়।',
        bellTelemetryTitle: 'বায়ুশূন্য পাত্রের পরিমাপ',
        internalPressure: 'অভ্যন্তরীণ বায়ুচাপ',
        airMolecules: 'বায়ু অণুর উপস্থিতি',
        acousticIntensity: 'শব্দের আপেক্ষিক তীব্রতা',
        hammerState: 'বৈদ্যুতিক হাতুড়ির অবস্থা',
        hammerActive: 'সক্রিয় (আঘাত করছে)',
        bellTakeaway:
          'বায়ুচাপ 0.00 atm হলে হাতুড়ি ঘণ্টায় আঘাত করা সত্ত্বেও কোনো শব্দ শোনা যায় না—যা প্রমাণ করে শব্দ সঞ্চালনের জন্য জড় মাধ্যম অপরিহার্য।',
      },
    },
  },
  en: {
    studioTitle: 'Wave Velocity, Audible Spectrum & Speed of Sound Studio',
    institutionBadge: 'উদ্ভাস',
    reset: 'Reset',
    tabs: {
      m1Short: 'Module 1: Wave Velocity & Spectrum',
      m1Full: 'Module 1: Wave Velocity (v = fλ) & Acoustic Spectrum',
      m2Short: 'Module 2: Temp & Humidity',
      m2Full: 'Module 2: Temperature (v ∝ √T) & Humidity Lab',
      m3Short: 'Module 3: Media Race & Bell Jar',
      m3Full: 'Module 3: Multi-Medium Race & Vacuum Bell Jar',
    },
    common: {
      controlDock: 'Control Dock',
      liveTelemetry: 'Live Equation & Telemetry',
      keyTakeaway: 'Key Physics Insight',
      pause: 'Pause',
      resume: 'Resume',
    },
    m1: {
      stageTitle: 'Wave Velocity & Acoustic Spectrum Simulation',
      spectrumTitle: 'Logarithmic Acoustic Spectrum Ruler (1 Hz — 100,000 Hz)',
      spectrumHint: 'Click or drag anywhere along the ruler to sweep frequency',
      tunnelTitle: 'Longitudinal Sound Wave Tunnel (Compressions & Rarefactions)',
      frequencyLabel: 'Frequency (f)',
      quickPresets: 'Quick Frequency Presets',
      mediumSpeed: 'Medium Sound Speed (v)',
      audioTitle: 'Web Audio Tone Generator',
      listenTone: 'Listen to Tone (Web Audio)',
      stopTone: 'Stop Tone',
      safeRangeNote: 'Comfortable listening band: 60 Hz – 8000 Hz (pure sine wave)',
      outOfSafeRange: 'Outside comfortable audio band (muted)',
      waveOverlayToggle: 'Show pressure-wave curve',
      compression: 'Compression',
      rarefaction: 'Rarefaction',
      wavelengthBracket: 'Wavelength λ',
      bands: {
        infrasound: 'Infrasound (< 20 Hz)',
        infrasoundDesc: 'Below human hearing threshold — detected by elephants, whales, and seismic sensors.',
        audible: 'Audible Sound (20 Hz – 20 kHz)',
        audibleDesc: 'Human hearing spectrum — low-pitch bass notes have long λ, high treble notes have short λ.',
        ultrasound: 'Ultrasound (> 20 kHz)',
        ultrasoundDesc: 'Above human hearing threshold — used by bats, dolphins, sonar, and medical imaging.',
      },
      markers: {
        elephant: 'Elephant / Whale',
        human: 'Human Hearing',
        batSonar: 'Bat / Medical Sonar',
      },
      telemetry: {
        eqTitle: 'Wave Equation Verifier (v = fλ)',
        frequency: 'Frequency (f)',
        waveSpeed: 'Wave Speed (v)',
        wavelength: 'Wavelength (λ = v/f)',
        period: 'Time Period (T = 1/f)',
        bandStatus: 'Acoustic Band',
        inverseRelation: 'Constant medium speed v → higher f proportionally shortens λ.',
        takeaway:
          'Inside a uniform medium at constant temperature, sound speed v stays fixed. Doubling frequency f cuts wavelength λ in half.',
      },
    },
    m2: {
      stageTitle: 'Air Temperature & Relative Humidity Acoustics Lab',
      chamberTitle: 'Microscopic Air-Molecule Relay Chamber',
      graphTitle: 'Sound Speed vs Celsius Temperature (v vs θ)',
      graphHint: 'Drag across the plot to adjust temperature',
      tempLabel: 'Air Temperature (θ)',
      humidityLabel: 'Relative Humidity (RH)',
      dryAirTag: 'Dry Air (0%)',
      moistAirTag: 'Saturated Moist Air (100%)',
      sendPulse: 'Send Sound Pulse',
      autoPulseLabel: 'Auto-repeat acoustic pulse',
      n2o2Legend: 'Dry Air N₂/O₂ (29 g/mol)',
      h2oLegend: 'Water Vapor H₂O (18 g/mol)',
      pulseWavefront: 'Acoustic Wavefront',
      dryCurve: 'Dry Air v = 330√(T/273)',
      humidCurve: 'Moist Air (Active RH)',
      linearCurve: 'Linear Approx (330 + 0.61θ)',
      telemetry: {
        eqTitle: 'Temperature & Humidity Solver',
        absTemp: 'Absolute Temp (T = θ + 273)',
        exactSpeed: 'Dry Exact v₀√(T/273)',
        linearSpeed: 'Linear Approx (330 + 0.61θ)',
        humidSpeed: 'Effective Speed (with RH)',
        airDensity: 'Air Density (ρ)',
        humidityBoost: 'Humidity Boost (Δv)',
        molarMass: 'Mean Molar Mass (M)',
        takeaway:
          'Higher temperature speeds up thermal collisions (v ∝ √T). Water vapor (18 g/mol) is lighter than dry air (29 g/mol), lowering air density ρ and boosting v = √(γP/ρ).',
      },
    },
    m3: {
      stageTitleRace: '4-Lane Multi-Medium Acoustic Pulse Race',
      stageTitleBell: 'Vacuum Bell-Jar Electric Hammer Experiment',
      viewSwitcher: 'Apparatus Selector',
      viewRace: '4-Medium Pulse Race',
      viewBellJar: 'Vacuum Bell-Jar Lab',
      distanceLabel: 'Track Distance (d)',
      launchPulse: 'Launch Simultaneous Pulses',
      slowMotion: 'Slow Motion (0.25×)',
      realTime: 'Real-Time (1×)',
      pressureLabel: 'Internal Air Pressure (P)',
      evacuatePump: 'Pump Out Air (Evacuate)',
      refillAir: 'Re-Admit Air (1.0 atm)',
      bellAudioOn: 'Bell Audio Active',
      bellAudioOff: 'Bell Audio Muted',
      noMediumBlocked: 'No medium — wave cannot propagate',
      hammerStriking: 'Hammer continuously striking gong',
      audibleLevel: 'Audible Intensity',
      silentVacuum: 'Complete Silence (Vacuum)',
      arrivalRank1: '1st',
      arrivalRank2: '2nd',
      arrivalRank3: '3rd',
      noArrival: 'Blocked',
      telemetry: {
        raceTableTitle: 'Live Arrival Time Comparator (t = d/v)',
        mediumCol: 'Medium',
        speedCol: 'Speed (v)',
        timeCol: 'Time (t)',
        timeDiffTitle: 'Arrival Delay Solver (Rail vs Air)',
        timeDiffFormula: 'Δt = t(Air) − t(Steel)',
        railwayInsight:
          'Sound travels nearly 15× faster in steel than in air—explaining why pressing an ear to a railway track detects an approaching train far earlier.',
        bellTelemetryTitle: 'Bell-Jar Chamber Readout',
        internalPressure: 'Internal Pressure',
        airMolecules: 'Air Molecule Density',
        acousticIntensity: 'Relative Sound Intensity',
        hammerState: 'Electric Hammer State',
        hammerActive: 'Oscillating & Striking',
        bellTakeaway:
          'At 0.00 atm, the hammer visibly keeps striking the brass gong while sound rings fade to zero—proving sound is a mechanical wave requiring a material medium.',
      },
    },
  },
};
