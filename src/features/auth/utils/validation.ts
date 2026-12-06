export type SignInFields = { email: string; password: string };
export type SignUpFields = SignInFields & { name: string; studentId: string; faculty: string; confirm: string };
export type FieldErrors<T> = Partial<Record<keyof T, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;

export function validateSignIn({ email, password }: SignInFields): FieldErrors<SignInFields> {
  const errors: FieldErrors<SignInFields> = {};
  if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Enter your password.';
  return errors;
}

export function validateSignUp(fields: SignUpFields): FieldErrors<SignUpFields> {
  const errors: FieldErrors<SignUpFields> = {};
  const name = fields.name.trim();
  const faculty = fields.faculty.trim();
  if (name.length < 2 || name.length > 100) errors.name = 'Enter your full name.';
  if (!/^\d{6,12}$/.test(fields.studentId.trim())) errors.studentId = 'Student ID must contain 6–12 digits.';
  if (faculty.length < 2 || faculty.length > 120) errors.faculty = 'Enter your faculty.';
  if (!EMAIL.test(fields.email.trim())) errors.email = 'Enter a valid email address.';
  if (fields.password.length < MIN_PASSWORD || !/[A-Za-z]/.test(fields.password) || !/\d/.test(fields.password))
    errors.password = `Use at least ${MIN_PASSWORD} characters with a letter and a number.`;
  if (fields.confirm !== fields.password) errors.confirm = 'Passwords do not match.';
  return errors;
}

export function authErrorMessage(error: unknown) {
  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code: unknown }).code) : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'The email or password is incorrect.';
    case 'auth/email-already-in-use':
      return 'An account already uses this email. Log in instead.';
    case 'auth/weak-password':
      return 'Choose a stronger password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment and try again.';
    case 'auth/network-request-failed':
    case 'unavailable':
      return 'Seek could not reach the server. Check your connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email sign-in is turned off for this Firebase project.';
    case 'permission-denied':
      return 'Your student details were rejected. Check them and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}
