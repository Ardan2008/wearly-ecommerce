const SHORT_TOKEN_MAX_LENGTH = 2;

function splitTokens(value: string): string[] {
  return value
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

function splitWords(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function matchesToken(fields: string[], token: string): boolean {
  // Kode ukuran pendek (S, M, L, XL, XS, ...) tidak boleh cocok sebagai substring
  // bebas di field lain, misalnya "m" pada "Hitam", "MANUAL", atau catatan/actor.
  if (token.length <= SHORT_TOKEN_MAX_LENGTH) {
    return fields.some((field) => splitWords(field).includes(token));
  }

  return fields.some((field) => field.toLowerCase().includes(token));
}

export function matchesInventorySearch(
  fields: string[],
  keyword: string,
): boolean {
  return splitTokens(keyword).every((token) => matchesToken(fields, token));
}
