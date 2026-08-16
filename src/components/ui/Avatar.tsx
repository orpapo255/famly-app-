import { colorOf, initials } from '@/lib/colors';

interface AvatarProps {
  name: string;
  color: string;
  size?: number;
  ring?: boolean;
}

export function Avatar({ name, color, size = 44, ring = true }: AvatarProps) {
  const c = colorOf(color);
  return (
    <div
      className="grid place-items-center rounded-full font-bold shrink-0"
      style={{
        width: size,
        height: size,
        background: c.soft,
        color: c.text,
        fontSize: size * 0.38,
        boxShadow: ring ? `0 0 0 2px ${c.hex}` : undefined,
      }}
    >
      {initials(name)}
    </div>
  );
}
