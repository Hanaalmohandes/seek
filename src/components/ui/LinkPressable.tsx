import { Pressable, type PressableProps } from 'react-native';

export type LinkPressableProps = PressableProps & {
  href?: string;
  onClick?: PressableProps['onPress'];
};

export function LinkPressable({ onClick, onPress, ...props }: LinkPressableProps) {
  return <Pressable {...props} onPress={onClick ?? onPress} />;
}
