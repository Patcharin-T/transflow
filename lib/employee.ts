// รหัสพนักงาน: ตัดช่องว่าง เป็นตัวพิมพ์ใหญ่
export function normalizeEmployeeCode(value: string) {
  return value.replace(/\s+/g, "").toUpperCase();
}

// เบอร์โทร: เก็บเป็นตัวเลขล้วน และเปลี่ยน +66 เป็น 0
export function normalizePhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("66") && digits.length === 11) {
    digits = "0" + digits.slice(2);
  }
  return digits;
}

export function isValidPhone(digits: string) {
  return /^0\d{8,9}$/.test(digits);
}

// แสดงผลสวยงาม 0812345678 -> 081-234-5678
export function formatPhone(digits: string) {
  if (/^0\d{9}$/.test(digits)) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (/^0\d{8}$/.test(digits)) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
  }
  return digits;
}