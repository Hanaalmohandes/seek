import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { LinkPressable, type LinkPressableProps } from './LinkPressable';

type Variant = 'surface' | 'muted';

type Props = PropsWithChildren<{
  variant?: Variant;
  onPress?: LinkPressableProps['onPress'];
  onClick?: LinkPressableProps['onClick'];
  href?: string;
  role?: LinkPressableProps['role'];
  accessibilityLabel?: string;
  className?: string;
}>;

const STYLES: Record<Variant, string> = {
  surface: 'border border-line bg-surface',
  muted: 'bg-paper',
};

export function Card({ variant = 'surface', onPress, onClick, href, role, accessibilityLabel, className = '', children }: Props) {
  const classes = `rounded-md p-3 ${STYLES[variant]} ${className}`;
  if (!onPress && !onClick && !href) return <View className={classes}>{children}</View>;
  return (
    <LinkPressable
      onPress={onPress}
      onClick={onClick}
      href={href}
      role={role}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className={`${classes} active:bg-apricot/40`}>
      {children}
    </LinkPressable>
  );
}
