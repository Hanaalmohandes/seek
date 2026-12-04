import type { Building, Route, StartPoint, WalkwayNode } from '../types';
export function walkingRoute(start: StartPoint, building: Building, nodes: WalkwayNode[],
  edges: [string, string][], metresPerUnit: number): Route | null {
  if (!Number.isFinite(metresPerUnit) || metresPerUnit <= 0 ||
    nodes.some(node => !Number.isFinite(node.x) || !Number.isFinite(node.y))) return null;
  const byId = new Map(nodes.map(node => [node.id, node]));
  if (byId.size !== nodes.length || edges.some(([a,b]) => !byId.has(a) || !byId.has(b))) return null;
  const target = building.entranceNode;
  if (!byId.has(start.nodeId) || !byId.has(target)) return null;
  const links = new Map(nodes.map(node => [node.id, [] as string[]]));
  for (const [a,b] of edges) { links.get(a)!.push(b); links.get(b)!.push(a); }
  const costs = new Map<string, number>([[start.nodeId, 0]]);
  const previous = new Map<string, string | null>([[start.nodeId, null]]);
  const pending = new Set([start.nodeId]);
  const visited = new Set<string>();
  while (pending.size) {
    const current = [...pending].reduce((a,b) => costs.get(a)! <= costs.get(b)! ? a : b);
    pending.delete(current);
    if (current === target) break;
    visited.add(current);
    const a = byId.get(current)!;
    for (const next of links.get(current)!) {
      if (visited.has(next)) continue;
      const b = byId.get(next)!;
      const cost = costs.get(current)! + Math.hypot(b.x-a.x,b.y-a.y);
      if (cost >= (costs.get(next) ?? Infinity)) continue;
      costs.set(next,cost); previous.set(next,current); pending.add(next);
    }
  }
  if (!previous.has(target)) return null;
  const path: WalkwayNode[] = [];
  for (let id: string | null = target; id !== null; id = previous.get(id)!) path.push(byId.get(id)!);
  path.reverse();
  const steps: Route['steps'] = [];
  let metres = 0;
  for (let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i];
    const distance=Math.round(Math.hypot(b.x-a.x,b.y-a.y)*metresPerUnit);
    metres+=distance;
    const before = path[i - 2];
    const cross = before ? (a.x - before.x) * (b.y - a.y) - (a.y - before.y) * (b.x - a.x) : 0;
    const turn = cross < -0.001 ? 'left' : cross > 0.001 ? 'right' : null;
    const instruction = i === 1 ? 'From A (' + start.label + '), follow the highlighted path on the diagram'
      : turn ? 'Turn ' + turn + ' on the diagram' + (b.id === target ? ' towards B (' + building.title + ')' : '')
      : b.id === target ? 'Continue to B (' + building.title + ') on the diagram' : 'Continue straight along the illustrated walkway';
    const last=steps[steps.length-1];
    if (last?.instruction===instruction) last.metres+=distance;
    else steps.push({instruction,metres:distance});
  }
  steps.push({instruction:'Destination on the diagram: ' + building.title + ' entrance',metres:0});
  return {points:path,steps,metres,minutes:Math.ceil(metres/75)};
}
