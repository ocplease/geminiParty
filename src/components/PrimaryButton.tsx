import type { ReactNode } from 'react';

type Props = {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  ariaLabel?: string;
};

export function PrimaryButton({
  children,
  onClick,
  disabled = false,
  type = 'button',
  className,
  ariaLabel,
}: Props) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={className ? `primary-button ${className}` : 'primary-button'}
    >
      {children}
    </button>
  );
}
