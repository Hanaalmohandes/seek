export function validateProfile(profile: { name: string; studentId: string; email: string; faculty: string }, signedIn = true): string | null {
  const email = profile.email.trim();
  const faculty = profile.faculty.trim();
  if (profile.name.trim().length < 2) return 'Enter your full name.';
  if (!/^\d{6,12}$/.test(profile.studentId.trim())) return 'Student ID must contain 6–12 digits.';
  if ((signedIn || email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.';
  if ((signedIn || faculty) && faculty.length < 2) return 'Enter your faculty.';
  return null;
}
