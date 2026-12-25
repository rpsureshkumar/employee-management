import { initials } from '../format';

interface AvatarProps {
  firstName: string;
  lastName: string;
  size?: 'md' | 'lg' | 'xl';
}

// The tone comes from the name, so the same person always has the same colour.
function toneFor(name: string): number {
  let sum = 0;
  for (const char of name) sum += char.charCodeAt(0);
  return (sum % 5) + 1;
}

export function Avatar({ firstName, lastName, size = 'md' }: AvatarProps) {
  const sizeClass = size === 'md' ? '' : size;
  return (
    <span className={`avatar tone-${toneFor(firstName + lastName)} ${sizeClass}`} aria-hidden="true">
      {initials(firstName, lastName)}
    </span>
  );
}
