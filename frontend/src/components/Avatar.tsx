import { initials, avatarColor } from '@/lib/utils';

export function Avatar({ name, size = 40 }: { name?: string | null; size?: number }) {
  const color = avatarColor(name || '?');
  return (
    <div
      className={`${color} rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials(name)}
    </div>
  );
}
