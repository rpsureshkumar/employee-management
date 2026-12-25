import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

function classes(variant: Variant, small?: boolean, icon?: boolean) {
  return ['btn', `btn-${variant}`, small && 'btn-sm', icon && 'icon-btn'].filter(Boolean).join(' ');
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  small?: boolean;
  icon?: boolean;
  children: ReactNode;
}

export function Button({ variant = 'secondary', small, icon, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={classes(variant, small, icon)} {...rest} />;
}

interface ButtonLinkProps extends LinkProps {
  variant?: Variant;
  small?: boolean;
  icon?: boolean;
}

export function ButtonLink({ variant = 'secondary', small, icon, className, ...rest }: ButtonLinkProps) {
  return <Link {...rest} className={`${classes(variant, small, icon)} ${className ?? ''}`.trim()} />;
}
