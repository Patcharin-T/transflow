import { randomBytes, randomInt, scryptSync, timingSafeEqual } from "crypto";

// สุ่ม PIN 6 หลัก (ขึ้นต้นด้วย 0 ได้)
export function generatePin() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

// แฮช PIN ด้วย scrypt + salt สุ่ม เก็บในรูป "scrypt$<salt>$<hash>"
export function hashPin(pin: string) {
  const salt = randomBytes(16);
  const hash = scryptSync(pin, salt, 32);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

// ตรวจ PIN กับค่าแฮชที่เก็บไว้ (ใช้ในขั้นถัดไป)
export function verifyPin(pin: string, stored: string) {
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(pin, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}