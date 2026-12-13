import { AppError } from '../middleware/errorHandler';

const CARD_DIGITS_REGEX = /^[0-9]{13,19}$/;
const EXPIRY_REGEX = /^(0[1-9]|1[0-2])\/([0-9]{2})$/;

function passesLuhn(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = digits.charCodeAt(i) - 48;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

// In-memory mock card validation only; card numbers and CVV are never logged or stored
export function validateMockCard(cardNumber: unknown, expiryDate: unknown): void {
  if (typeof cardNumber !== 'string' || typeof expiryDate !== 'string') {
    throw new AppError('Credit card number and expiry date are required', 400);
  }

  const normalizedDigits = cardNumber.replace(/[\s-]/g, '');
  if (!CARD_DIGITS_REGEX.test(normalizedDigits) || !passesLuhn(normalizedDigits)) {
    throw new AppError('Invalid credit card number', 400);
  }

  const expiryMatch = EXPIRY_REGEX.exec(expiryDate.trim());
  if (!expiryMatch) {
    throw new AppError('Expiry date must be in MM/YY format', 400);
  }

  const expMonth = Number(expiryMatch[1]);
  const expYear = 2000 + Number(expiryMatch[2]);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
    throw new AppError('Credit card is expired', 400);
  }
}
