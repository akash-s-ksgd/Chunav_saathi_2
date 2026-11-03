const epicPattern = /^[A-Z]{3}[0-9]{7}$/;
const epicLikePattern = /\b[A-Z]{3}[\s-]?[0-9]{7}\b/i;

export function normalizeEpic(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidEpic(value: unknown): value is string {
  return typeof value === 'string' && epicPattern.test(value);
}

export function containsEpicLikeNumber(value: string): boolean {
  return epicLikePattern.test(value);
}

export function maskEpic(value: string): string {
  return `${value.slice(0, 3)}*******`;
}
