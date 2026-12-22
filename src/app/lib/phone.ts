// Turns a phone number typed by a person into plain digits that are safe
// to put in call and WhatsApp links. Returns null if it doesn't look like
// a real number, so we never build a link from odd text.
//
//   "081 123 4567"     -> "264811234567"
//   "+264 81 123 4567" -> "264811234567"
//   "81 123 4567"      -> "264811234567"
//
// Numbers from other countries are kept as typed when they start with
// "+" or "00".
export function toInternationalDigits(
  raw: string | null | undefined
): string | null {
  if (!raw) return null

  const hasPlus = raw.trim().startsWith('+')
  let digits = raw.replace(/\D/g, '')

  if (!digits) return null

  if (hasPlus) {
    // already international
  } else if (digits.startsWith('00')) {
    digits = digits.slice(2)
  } else if (digits.startsWith('0')) {
    digits = '264' + digits.slice(1)
  } else if (!digits.startsWith('264') && digits.length <= 9) {
    digits = '264' + digits
  }

  if (digits.length < 9 || digits.length > 15) return null

  return digits
}

// "264811234567" -> "+264 81 123 4567" (Namibian numbers only, otherwise
// just a plus sign and the digits)
export function formatPhone(digits: string): string {
  if (digits.startsWith('264') && digits.length === 12) {
    return `+264 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
  }

  return `+${digits}`
}
