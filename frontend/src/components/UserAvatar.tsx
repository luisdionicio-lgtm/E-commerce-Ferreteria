import { useState } from 'react';

type Profile = { name: string; avatarUrl?: string | null };
export default function UserAvatar({
  user,
  className = '',
}: {
  user: Profile;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState('');
  const initials =
    user.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase() || 'F';
  return (
    <span className={'user-avatar ' + className} role="img" aria-label={'Perfil de ' + user.name}>
      {user.avatarUrl && failedUrl !== user.avatarUrl ? (
        <img
          src={user.avatarUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(user.avatarUrl || '')}
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}
