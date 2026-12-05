import type { Building, Route, StartPoint, WalkwayNode } from '../types';

// The illustrated campus walkways form a tree, so each connected pair has a unique path.
export function walkingRoute(start: StartPoint, building: Building, nodes: WalkwayNode[],
  edges: [string, string][], metresPerUnit: number): Route | null {
  const byId = new Map(nodes.map(node => [node.id, node]));
  const links = new Map(nodes.map(node => [node.id, [] as string[]]));
  for (const [a, b] of edges) {
    links.get(a)?.push(b);
    links.get(b)?.push(a);
  }
  const target = building.entranceNode;
  if (!byId.has(start.nodeId) || !byId.has(target)) return null;
  const previous = new Map<string, string | null>([[start.nodeId, null]]);
  const queue = [start.nodeId];
  for (let i = 0; i < queue.length && !previous.has(target); i++) {
    for (const next of links.get(queue[i]) ?? []) {
      if (previous.has(next)) continue;
      previous.set(next, queue[i]);
      queue.push(next);
    }
  }
  if (!previous.has(target)) return null;
  const path: WalkwayNode[] = [];
  for (let id: string | null = target; id !== null; id = previous.get(id)!) {
    path.push(byId.get(id)!);
  }
  path.reverse();
  const steps: Route["steps"] = [];
  let metres = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const distance = Math.round(Math.hypot(b.x - a.x, b.y - a.y) * metresPerUnit);
    metres += distance;
    const instruction = b.id === target ? 'Follow the walkway to ' + building.title
      : i === 1 ? 'Leave ' + start.label + ' and join the walkway' : 'Continue along the main walkway';
    const last = steps[steps.length - 1];
    if (last?.instruction === instruction) last.metres += distance;
    else steps.push({ instruction, metres: distance });
  }
  steps.push({ instruction: 'You are at ' + building.title, metres: 0 });
  return { points: path, steps, metres, minutes: Math.ceil(metres / 75) };
}
