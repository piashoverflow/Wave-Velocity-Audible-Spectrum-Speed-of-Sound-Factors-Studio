import React from 'react';

interface GreenSliderProps {
  id: string;
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  leftTick?: string;
  midTick?: string;
  rightTick?: string;
  ariaLabel?: string;
}

export const GreenSlider: React.FC<GreenSliderProps> = ({
  id,
  label,
  valueDisplay,
  min,
  max,
  step = 1,
  value,
  onChange,
  leftTick,
  midTick,
  rightTick,
  ariaLabel,
}) => {
  const percent = Math.max(0, Math.min(100, ((value - min) / (max - min || 1)) * 100));

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-slate-900">
          {label}
        </label>
        <span className="font-mono-tabular text-sm font-bold text-emerald-700 whitespace-nowrap">
          {valueDisplay}
        </span>
      </div>

      <div className="relative flex items-center py-1.5">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={ariaLabel || label}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="green-slider"
          style={{
            background: `linear-gradient(to right, #059669 0%, #059669 ${percent}%, #d1fae5 ${percent}%, #d1fae5 100%)`,
          }}
        />
      </div>

      {(leftTick || midTick || rightTick) && (
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 font-mono-tabular">
          <span>{leftTick}</span>
          {midTick && <span>{midTick}</span>}
          <span>{rightTick}</span>
        </div>
      )}
    </div>
  );
};
