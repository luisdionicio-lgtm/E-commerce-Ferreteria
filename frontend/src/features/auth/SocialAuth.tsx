import { Github } from 'lucide-react';
import { useSearchParams } from '../../state/navigation';

const errors: Record<string, string> = {
  cancelled: 'Cancelaste el acceso. Puedes intentarlo de nuevo.',
  unavailable: 'Este proveedor todavía no está disponible.',
  existing_account: 'Este correo ya tiene una cuenta. Usa tu método de acceso original.',
  failed: 'No se pudo completar el acceso. Vuelve a intentarlo.',
};
export function SocialAuth({
  returnTo,
  staff = false,
}: {
  returnTo?: string | null;
  staff?: boolean;
}) {
  const [params] = useSearchParams();
  const error = errors[params.get('oauth_error') || ''];
  const query = new URLSearchParams();
  if (returnTo) query.set('volver', returnTo);
  if (staff) query.set('entry', 'staff');
  const suffix = query.size ? '?' + query.toString() : '';
  return (
    <>
      <div className="social-auth" aria-label="Acceso con tu cuenta">
        <a className="social-auth-button" href={'/api/auth/oauth/google' + suffix}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.33 2.98-7.36Z"
            />
            <path
              fill="#34A853"
              d="M12 22c2.7 0 4.96-.9 6.61-2.41l-3.24-2.51c-.9.6-2.04.97-3.37.97-2.6 0-4.81-1.76-5.6-4.12H3.05v2.59A10 10 0 0 0 12 22Z"
            />
            <path
              fill="#FBBC05"
              d="M6.4 13.93a6 6 0 0 1 0-3.86V7.48H3.05a10 10 0 0 0 0 9.04l3.35-2.59Z"
            />
            <path
              fill="#EA4335"
              d="M12 5.95c1.47 0 2.79.51 3.83 1.51l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.95 5.48l3.35 2.59C7.19 7.71 9.4 5.95 12 5.95Z"
            />
          </svg>
          Continuar con Google
        </a>
        <a className="social-auth-button" href={'/api/auth/oauth/github' + suffix}>
          <Github size={20} aria-hidden="true" />
          Continuar con GitHub
        </a>
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="social-auth-divider">
        <span>o continúa con tu correo</span>
      </div>
    </>
  );
}
