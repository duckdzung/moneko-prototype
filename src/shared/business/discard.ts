// Caller owns draft fingerprint and saving guard. Never use for destructive deletion.
export function allowDiscard(current: string, original: string, confirmDiscard: () => boolean = () => window.confirm('Bỏ thay đổi chưa lưu?')) {
  return current === original || confirmDiscard();
}
