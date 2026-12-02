// ทำให้เลขที่บิลเป็นรูปแบบเดียวกัน: ตัดช่องว่างหัวท้าย ยุบช่องว่างซ้อน เป็นตัวพิมพ์ใหญ่
export function normalizeBill(value: string) {
  return value.trim().replace(/\s+/g, " ").toUpperCase();
}