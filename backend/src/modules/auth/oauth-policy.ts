// Esta asignación pertenece a la configuración privada del servidor, nunca al formulario.
export function staffRole(email: string): 'ADMIN' | 'EMPLOYEE' | null {
  const normalized = email.trim().toLowerCase();
  const admin = process.env.OAUTH_ADMIN_EMAIL?.trim().toLowerCase();
  const employee = process.env.OAUTH_EMPLOYEE_EMAIL?.trim().toLowerCase();
  if (admin && normalized === admin) return 'ADMIN';
  if (employee && normalized === employee) return 'EMPLOYEE';
  return null;
}
