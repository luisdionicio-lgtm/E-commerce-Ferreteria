import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
export function ControlHeader({
  title,
  subtitle,
  Icon,
  message,
  image,
}: {
  title: string;
  subtitle: string;
  Icon: LucideIcon;
  message: string;
  image: string;
}) {
  return (
    <header className="control-hero">
      <div>
        <span className="control-eyebrow">GESTIÓN Y CONTROL</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div
        className="control-banner"
        style={{
          backgroundImage: `linear-gradient(90deg, #111 0%, #111b 65%, #1115), url('${image}')`,
        }}
      >
        <span>
          <Icon size={40} />
        </span>
        <strong>{message}</strong>
      </div>
    </header>
  );
}
export function ControlStats({
  items,
}: {
  items: { label: string; value: ReactNode; Icon: LucideIcon; tone?: string }[];
}) {
  return (
    <div className="control-stats">
      {items.map(({ label, value, Icon, tone }) => (
        <article className={'control-stat ' + (tone || '')} key={label}>
          <span>
            <Icon size={25} />
          </span>
          <div>
            <small>{label}</small>
            <strong>{value}</strong>
          </div>
        </article>
      ))}
    </div>
  );
}
export function ControlTabs({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="control-tabs" role="group" aria-label="Filtrar registros">
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          aria-pressed={value === option.value}
          className={value === option.value ? 'active' : ''}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
