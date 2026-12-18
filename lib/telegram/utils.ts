export function validatePhone(value: string): string | null {
  const phone = value.trim();
  if (!/^\+?[0-9][0-9\s().-]{6,24}$/.test(phone)) return null;
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15 ? phone : null;
}

export function isAdminTelegramId(value: string | number): boolean {
  const candidate = String(value);
  return (process.env.ADMIN_TELEGRAM_IDS ?? "")
    .split(/[\s,;]+/)
    .filter((item) => /^\d+$/.test(item))
    .includes(candidate);
}

export function splitTelegramMessage(text: string, limit = 3900): string[] {
  if (text.length <= limit) return [text];
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > limit) {
    let cut = remaining.lastIndexOf("\n", limit);
    if (cut < Math.floor(limit * 0.5)) cut = limit;
    chunks.push(remaining.slice(0, cut));
    remaining = remaining.slice(cut);
    if (remaining.startsWith("\n")) remaining = remaining.slice(1);
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

export function safeTelegramId(value: number): string {
  if (!Number.isSafeInteger(value)) throw new Error("Invalid Telegram identifier");
  return String(value);
}

