import Ionicons from '@expo/vector-icons/Ionicons';
import { LinkPressable, type LinkPressableProps } from './LinkPressable';

import { colors } from '@/theme/tokens';

type Variant = 'outline' | 'filled';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: LinkPressableProps['onPress'];
  onClick?: LinkPressableProps['onClick'];
  href?: string;
  variant?: Variant;
};

export function IconButton({ icon, label, onPress, onClick, href, variant = 'outline' }: Props) {
  return (
    <LinkPressable
      onPress={onPress}
      onClick={onClick}
      href={href}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      className={`h-11 w-11 items-center justify-center rounded-full active:opacity-70 ${
        variant === 'outline' ? 'border border-line bg-surface' : 'bg-ground'
      }`}>
      <Ionicons name={icon} size={20} color={colors.navy} />
    </LinkPressable>
  );
}
