// แปลง "2026-11-17" เป็น "17 พ.ย. 2569"
export function formatDate(date: string) {
  return new Date(date).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
// แปลงเวลาเช่น "2026-11-17T08:30:00+00:00" เป็น "17 พ.ย. 2569 15:30" (เวลาไทย)
export function formatDateTime(value: string) {
  return new Date(value).toLocaleString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Bangkok",
  });
}