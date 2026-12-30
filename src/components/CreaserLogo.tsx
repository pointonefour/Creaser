import lightLogo from '../assets/brand/logo-light.webp';
import darkLogo from '../assets/brand/logo-dark.webp';

interface CreaserLogoProps {
  className?: string;
  decorative?: boolean;
  label?: string;
}

export function CreaserLogo({ className = 'w-7 h-7', decorative = false, label = 'Creaser' }: CreaserLogoProps) {
  return (
    <span className={`creaser-logo ${className}`} role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : label} aria-hidden={decorative || undefined}>
      <img src={lightLogo} alt="" className="logo-light" />
      <img src={darkLogo} alt="" className="logo-dark" />
    </span>
  );
}
