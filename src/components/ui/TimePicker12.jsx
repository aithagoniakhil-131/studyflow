import React, { useState, useEffect } from 'react';
import { parse24To12, format12To24 } from '../../utils/timeFormat';
import { Clock, X } from 'lucide-react';

export default function TimePicker12({
  value = '',
  onChange,
  className = '',
  allowClear = true,
  ariaLabel = 'Time'
}) {
  const parsed = parse24To12(value);
  const [hour, setHour] = useState(parsed.hour);
  const [minute, setMinute] = useState(parsed.minute);
  const [period, setPeriod] = useState(parsed.period);

  useEffect(() => {
    if (value) {
      const p = parse24To12(value);
      setHour(p.hour);
      setMinute(p.minute);
      setPeriod(p.period);
    }
  }, [value]);

  const updateTime = (newHour, newMinute, newPeriod) => {
    setHour(newHour);
    setMinute(newMinute);
    setPeriod(newPeriod);

    const time24 = format12To24(newHour, newMinute, newPeriod);
    if (onChange) {
      onChange(time24);
    }
  };

  const handleHourChange = (e) => {
    const val = e.target.value;
    updateTime(val, minute, period);
  };

  const handleMinuteChange = (e) => {
    const val = e.target.value;
    updateTime(hour, val, period);
  };

  const handlePeriodToggle = (newPeriod) => {
    if (newPeriod !== period) {
      updateTime(hour, minute, newPeriod);
    }
  };

  const handleClear = () => {
    if (onChange) {
      onChange('');
    }
  };

  const hoursList = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
  // Generate 5-minute intervals + specific minute support
  const minutesList = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];
  if (!minutesList.includes(minute)) {
    minutesList.push(minute);
    minutesList.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  }

  return (
    <div className={`flex items-center gap-1.5 sm:gap-2 ${className}`}>
      {/* Time Box: Hour : Minute */}
      <div className="flex items-center bg-zinc-900/90 border border-border-card/60 rounded-xl px-2 py-1.5 focus-within:border-brand-purple transition-all min-h-[44px]">
        <Clock className="w-3.5 h-3.5 text-text-muted mr-1.5 flex-shrink-0 hidden xs:block" />
        
        {/* Hour Dropdown */}
        <select
          value={hour}
          onChange={handleHourChange}
          className="bg-transparent text-text-primary text-xs font-bold font-mono focus:outline-none cursor-pointer py-1 px-0.5"
          aria-label={`${ariaLabel} Hour`}
        >
          {hoursList.map(h => (
            <option key={h} value={h} className="bg-zinc-950 text-white">
              {h}
            </option>
          ))}
        </select>

        <span className="text-text-muted font-bold px-0.5 select-none">:</span>

        {/* Minute Dropdown */}
        <select
          value={minute}
          onChange={handleMinuteChange}
          className="bg-transparent text-text-primary text-xs font-bold font-mono focus:outline-none cursor-pointer py-1 px-0.5"
          aria-label={`${ariaLabel} Minute`}
        >
          {minutesList.map(m => (
            <option key={m} value={m} className="bg-zinc-950 text-white">
              {m}
            </option>
          ))}
        </select>
      </div>

      {/* AM / PM Segmented Toggle Switch */}
      <div className="flex items-center bg-zinc-900/90 border border-border-card/60 rounded-xl p-0.5 min-h-[44px] flex-shrink-0">
        <button
          type="button"
          onClick={() => handlePeriodToggle('AM')}
          className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer min-h-[36px] active:scale-95 ${
            period === 'AM'
              ? 'bg-brand-purple text-white shadow-sm shadow-brand-purple/30'
              : 'text-text-muted hover:text-text-primary'
          }`}
          aria-label="Select AM"
        >
          AM
        </button>
        <button
          type="button"
          onClick={() => handlePeriodToggle('PM')}
          className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer min-h-[36px] active:scale-95 ${
            period === 'PM'
              ? 'bg-brand-purple text-white shadow-sm shadow-brand-purple/30'
              : 'text-text-muted hover:text-text-primary'
          }`}
          aria-label="Select PM"
        >
          PM
        </button>
      </div>

      {/* Clear Button (Optional) */}
      {allowClear && value && (
        <button
          type="button"
          onClick={handleClear}
          className="p-2 text-text-muted hover:text-rose-400 bg-zinc-900/60 border border-border-card/40 rounded-xl transition-all cursor-pointer min-h-[44px] min-w-[36px] flex items-center justify-center active:scale-95"
          title="Clear time"
          aria-label="Clear time"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
