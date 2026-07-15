/** TCKN checksum validation — mirrors backend/app/core/tckn.py. */
export function isValidTckn(value: string): boolean {
  if (!/^[1-9]\d{10}$/.test(value)) return false
  const digits = value.split('').map(Number)
  const odd = digits[0] + digits[2] + digits[4] + digits[6] + digits[8]
  const even = digits[1] + digits[3] + digits[5] + digits[7]
  const d10 = (odd * 7 - even) % 10
  const d11 = digits.slice(0, 10).reduce((sum, d) => sum + d, 0) % 10
  return digits[9] === d10 && digits[10] === d11
}
