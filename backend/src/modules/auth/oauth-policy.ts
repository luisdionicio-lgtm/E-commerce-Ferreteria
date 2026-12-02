// Esta asignación pertenece a la configuración privada del servidor, nunca al formulario.
export function staffRole(email: string): 'ADMIN' | 'EMPLOYEE' | null {
  const normalized = email.trim().toLowerCase();
  const admins = [process.env.OAUTH_ADMIN_EMAIL, process.env.OAUTH_ADMIN_EMAILS]
    .filter(Boolean)
    .flatMap((value) => value!.split(','))
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  const employee = process.env.OAUTH_EMPLOYEE_EMAIL?.trim().toLowerCase();
  if (admins.includes(normalized)) return 'ADMIN';
  if (employee && normalized === employee) return 'EMPLOYEE';
  return null;
}
