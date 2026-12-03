/**
 * StudyFlow Centralized 12-Hour Time Utilities
 * Handles user-facing 12-hour (AM/PM) time input, display, and parsing
 * while preserving internal ISO/UTC and 24-hour (HH:mm) database compatibility.
 */

/**
 * Format any time string (HH:mm or HH:mm:ss or ISO datetime or Date) to "h:mm AM/PM"
 * Examples:
 *   "00:00" -> "12:00 AM"
 *   "07:30" -> "7:30 AM"
 *   "12:00" -> "12:00 PM"
 *   "19:30" -> "7:30 PM"
 *   "23:59" -> "11:59 PM"
 * 
 * @param {string|Date|null|undefined} timeInput
 * @param {boolean} [padHour=false] - whether to pad single-digit hour with leading zero (e.g. "07:30 AM")
 * @returns {string}
 */
export function formatTime12Hour(timeInput, padHour = false) {
  if (!timeInput) return '';

  let hours = 0;
  let minutes = 0;

  if (timeInput instanceof Date) {
    hours = timeInput.getHours();
    minutes = timeInput.getMinutes();
  } else if (typeof timeInput === 'string') {
    const str = timeInput.trim();
    if (!str) return '';

    // Check if ISO string (contains 'T' or '-')
    if (str.includes('T')) {
      const d = new Date(str);
      if (!isNaN(d.getTime())) {
        hours = d.getHours();
        minutes = d.getMinutes();
      } else {
        return str;
      }
    } else {
      // Format: "HH:mm" or "HH:mm:ss"
      const parts = str.split(':');
      if (parts.length >= 2) {
        hours = parseInt(parts[0], 10);
        minutes = parseInt(parts[1], 10);
      } else {
        return str;
      }
    }
  } else {
    return '';
  }

  if (isNaN(hours) || isNaN(minutes)) return '';

  const period = hours >= 12 ? 'PM' : 'AM';
  let displayHour = hours % 12;
  if (displayHour === 0) displayHour = 12;

  const hourStr = padHour ? String(displayHour).padStart(2, '0') : String(displayHour);
  const minStr = String(minutes).padStart(2, '0');

  return `${hourStr}:${minStr} ${period}`;
}

/**
 * Parses a 24-hour "HH:mm" string into 12-hour object components:
 * { hour: "01".."12", minute: "00".."59", period: "AM"|"PM" }
 * 
 * @param {string} time24Str
 * @returns {{ hour: string, minute: string, period: 'AM'|'PM' }}
 */
export function parse24To12(time24Str) {
  if (!time24Str || typeof time24Str !== 'string') {
    return { hour: '12', minute: '00', period: 'PM' };
  }

  const parts = time24Str.trim().split(':');
  if (parts.length < 2) {
    return { hour: '12', minute: '00', period: 'PM' };
  }

  let h = parseInt(parts[0], 10);
  let m = parseInt(parts[1], 10);

  if (isNaN(h)) h = 12;
  if (isNaN(m)) m = 0;

  const period = h >= 12 ? 'PM' : 'AM';
  let displayHour = h % 12;
  if (displayHour === 0) displayHour = 12;

  return {
    hour: String(displayHour).padStart(2, '0'),
    minute: String(m).padStart(2, '0'),
    period
  };
}

/**
 * Converts 12-hour components into a standard 24-hour "HH:mm" string for database storage.
 * 
 * @param {string|number} hour - 1 to 12
 * @param {string|number} minute - 0 to 59
 * @param {'AM'|'PM'|string} period - 'AM' or 'PM'
 * @returns {string} - "HH:mm"
 */
export function format12To24(hour, minute, period) {
  let h = parseInt(hour, 10);
  let m = parseInt(minute, 10);
  const p = (period || 'AM').toUpperCase();

  if (isNaN(h) || h < 1 || h > 12) h = 12;
  if (isNaN(m) || m < 0 || m > 59) m = 0;

  let h24 = h;
  if (p === 'AM') {
    h24 = h === 12 ? 0 : h;
  } else {
    h24 = h === 12 ? 12 : h + 12;
  }

  return `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Format date & time nicely for cards (e.g. "Today · 7:30 PM", "Tomorrow · 9:00 AM", "18 Aug · 10:00 AM")
 * 
 * @param {string} dueDate - "YYYY-MM-DD"
 * @param {string} [dueTime] - "HH:mm"
 * @returns {string}
 */
export function formatDueDateTime(dueDate, dueTime) {
  if (!dueDate) return '';

  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  let datePrefix = dueDate;
  if (dueDate === todayStr) {
    datePrefix = 'Today';
  } else if (dueDate === tomorrowStr) {
    datePrefix = 'Tomorrow';
  } else {
    // Format "18 Aug" or "18 Aug 2026"
    const [y, m, d] = dueDate.split('-');
    if (y && m && d) {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthIdx = parseInt(m, 10) - 1;
      const thisYear = new Date().getFullYear();
      if (parseInt(y, 10) === thisYear) {
        datePrefix = `${parseInt(d, 10)} ${monthNames[monthIdx] || m}`;
      } else {
        datePrefix = `${parseInt(d, 10)} ${monthNames[monthIdx] || m} ${y}`;
      }
    }
  }

  if (dueTime) {
    const formattedTime = formatTime12Hour(dueTime);
    return `${datePrefix} · ${formattedTime}`;
  }

  return datePrefix;
}
