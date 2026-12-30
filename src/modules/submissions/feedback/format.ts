const DAY: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
};

const dayFormat = new Intl.DateTimeFormat("vi-VN", DAY);
const timeFormat = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", timeZone: DAY.timeZone });

/** dd/mm/yyyy theo giờ Việt Nam. */
export function formatDay(date: Date): string {
  return dayFormat.format(date);
}

/** Hạn có giờ phút, ví dụ "23:59 ngày 31/03/2027". */
export function formatDeadline(date: Date): string {
  return `${timeFormat.format(date)} ngày ${formatDay(date)}`;
}
