export type AuthFieldErrors = Record<string, string>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(email: string, password: string): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  if (!emailPattern.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Enter your password.';
  return errors;
}

export function validateRegistration(fields: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  if (!fields.firstName.trim()) errors.firstName = 'Enter your first name.';
  if (!fields.lastName.trim()) errors.lastName = 'Enter your last name.';
  if (!emailPattern.test(fields.email.trim())) errors.email = 'Enter a valid email address.';
  if (fields.phone.trim() && fields.phone.replace(/\D/g, '').length < 10) errors.phone = 'Enter a valid phone number.';
  if (fields.password.length < 8) errors.password = 'Use at least 8 characters.';
  return errors;
}
