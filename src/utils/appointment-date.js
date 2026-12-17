import {
  BOOKING_HORIZON_DAYS,
  SALON_TIME_ZONE,
} from "../constants/appointment-slots.js";

const DATE_STRING_RE = /^\d{4}-\d{2}-\d{2}$/;

export const isDateString = (value) =>
  typeof value === "string" && DATE_STRING_RE.test(value);

export const isRealCalendarDate = (value) => {
  if (!isDateString(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

export const getSalonTodayString = (now = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: SALON_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const part = (type) => parts.find((entry) => entry.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
};

export const addDaysToDateString = (dateString, days) => {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day) + days * 86_400_000);
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

export const getBookingWindow = (now = new Date()) => {
  const today = getSalonTodayString(now);
  return {
    today,
    maxDate: addDaysToDateString(today, BOOKING_HORIZON_DAYS),
  };
};

export const validateBookingDate = (value, now = new Date()) => {
  if (!isRealCalendarDate(value)) {
    return "Appointment date must be a valid YYYY-MM-DD date.";
  }
  const { today, maxDate } = getBookingWindow(now);
  if (value < today) return "Appointment date cannot be in the past.";
  if (value > maxDate) {
    return `Appointment date must be within the next ${BOOKING_HORIZON_DAYS} days.`;
  }
  return null;
};
