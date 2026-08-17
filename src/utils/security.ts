/**
 * Security & Data Validation Utilities
 * - CPF algorithm verification (modulo 11 checksums)
 * - Email format validation
 * - Password strength assessment & complexity checks
 * - Sensitive data masking (Credit Card & CPF)
 * - Text sanitization for XSS prevention
 */

// Official Brazilian CPF validation (Modulo 11 algorithm with check-digit verification)
export function validateCPF(cpf: string): { isValid: boolean; message?: string } {
  if (!cpf) return { isValid: false, message: 'CPF é obrigatório.' };
  
  const clean = cpf.replace(/\D/g, '');
  
  if (clean.length !== 11) {
    return { isValid: false, message: 'CPF deve conter exatamente 11 dígitos numéricos.' };
  }

  // Reject known invalid sequences of identical numbers (e.g. 00000000000, 11111111111, etc.)
  if (/^(\d)\1{10}$/.test(clean)) {
    return { isValid: false, message: 'CPF inválido (sequência numérica repetida).' };
  }

  // Validate 1st check digit
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(clean.charAt(i), 10) * (10 - i);
  }
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(9), 10)) {
    return { isValid: false, message: 'Dígito verificador do CPF inválido.' };
  }

  // Validate 2nd check digit
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(clean.charAt(i), 10) * (11 - i);
  }
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(10), 10)) {
    return { isValid: false, message: 'Dígito verificador do CPF inválido.' };
  }

  return { isValid: true };
}

// Luhn Algorithm for Credit/Debit Card validation (ISO/IEC 7812)
export function validateLuhnCard(cardNumber: string): boolean {
  if (!cardNumber) return false;
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let isEven = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits.charAt(i), 10);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
}

// Strict email format validation
export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return regex.test(email.trim());
}

// Phone number validation (at least 10 numeric digits, max 11 digits)
export function validatePhone(phone: string): boolean {
  if (!phone) return false;
  const clean = phone.replace(/\D/g, '');
  return clean.length >= 10 && clean.length <= 11;
}

// Password strength calculation
export interface PasswordStrength {
  score: number; // 0 to 4
  label: 'Muito Fraca' | 'Fraca' | 'Média' | 'Forte' | 'Excelente';
  color: string;
  progressBarColor: string;
  feedback: string[];
}

export function calculatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return {
      score: 0,
      label: 'Muito Fraca',
      color: 'text-slate-400',
      progressBarColor: 'bg-slate-300',
      feedback: ['Digite uma senha']
    };
  }

  let score = 0;
  const feedback: string[] = [];

  // Length checks
  if (password.length >= 6) score += 1;
  else feedback.push('Mínimo de 6 caracteres');

  if (password.length >= 8) score += 1;
  
  // Complexity checks
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  if ((hasLower && hasUpper) || (hasLower && hasNumber) || (hasUpper && hasNumber)) {
    score += 1;
  } else {
    feedback.push('Use letras maiúsculas, minúsculas e números');
  }

  if (hasSpecial) {
    score += 1;
  } else {
    feedback.push('Adicione um caractere especial (!@#$%) para maior segurança');
  }

  const normalizedScore = Math.min(score, 4);

  const configs = [
    { label: 'Muito Fraca' as const, color: 'text-red-500', progressBarColor: 'bg-red-500' },
    { label: 'Fraca' as const, color: 'text-orange-500', progressBarColor: 'bg-orange-500' },
    { label: 'Média' as const, color: 'text-amber-500', progressBarColor: 'bg-amber-500' },
    { label: 'Forte' as const, color: 'text-blue-500', progressBarColor: 'bg-blue-500' },
    { label: 'Excelente' as const, color: 'text-emerald-500', progressBarColor: 'bg-emerald-500' },
  ];

  return {
    score: normalizedScore,
    label: configs[normalizedScore].label,
    color: configs[normalizedScore].color,
    progressBarColor: configs[normalizedScore].progressBarColor,
    feedback
  };
}

// XSS Sanitizer for input strings
export function sanitizeText(text: string): string {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

// Mask sensitive Card Number
export function maskCreditCard(cardNumber: string): string {
  const clean = cardNumber.replace(/\D/g, '');
  if (clean.length < 4) return '•••• •••• •••• ••••';
  const last4 = clean.slice(-4);
  return `•••• •••• •••• ${last4}`;
}

// Mask CPF for privacy
export function maskCPF(cpf: string): string {
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return '***.***.***-**';
  return `***.***.${clean.substring(6, 9)}-${clean.substring(9, 11)}`;
}
