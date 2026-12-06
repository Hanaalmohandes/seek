import type { StartPoint } from '../types';

const prefix = 'SEEK:START:1:';

export function readStartCode(text: string, starts: StartPoint[]): StartPoint | undefined {
  if (text.length > 100 || !text.startsWith(prefix)) return undefined;
  return starts.find(start => start.id === text.slice(prefix.length));
}
