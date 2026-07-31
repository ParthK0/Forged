// Edge-compatible session helper

function simpleHash(str: string): string {
  let hash1 = 5381;
  let hash2 = 52711;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash1 = (hash1 * 33) ^ char;
    hash2 = (hash2 * 33) ^ char;
  }
  return (hash1 >>> 0).toString(16) + (hash2 >>> 0).toString(16);
}

export function getExpectedSessionToken(): string {
  const secret = process.env.FORGED_PIN || "forged-default-secret-pin-key";
  return simpleHash(`forged_session_v1_${secret}_authenticated`);
}

function timingSafeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

export function isValidSession(tokenValue: string | undefined): boolean {
  if (!tokenValue) return false;
  const expected = getExpectedSessionToken();
  return timingSafeCompare(tokenValue, expected);
}
