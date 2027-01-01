// Where the boxes and arrows of an architecture diagram go, in units of a 1000-wide drawing.
import type { ArchNode, System } from './architecture';

export const W = 1000, NW = 196, NH = 92;
const COLS = 4, RG = 58;
const CG = (W - COLS * NW) / (COLS - 1);
const R = 7; // corner radius
const TIP = 3; // leave room for the arrowhead

/** How a node is drawn: learned models, people and data each have their own look. */
export const look = (n: ArchNode) => (n.kind === 'model' ? 'model' : n.kind === 'person' ? 'person' : n.kind === 'input' || n.kind === 'store' ? 'data' : 'plain');

export function diagram(s: System) {
  const H = s.rows * NH + (s.rows - 1) * RG;
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const box = (n: ArchNode) => {
    const x = n.at[0] * (NW + CG), y = n.at[1] * (NH + RG);
    return { x, y, cx: x + NW / 2, cy: y + NH / 2, r: x + NW, b: y + NH };
  };

  // Edges that bend in the gap between two columns get a lane each, so they never lie on top of each other.
  const bends = (a: ArchNode, b: ArchNode) => a.at[1] !== b.at[1] && b.at[0] === a.at[0] + 1;
  const laneKey = ([from, to]: [string, string]) => {
    const col = byId.get(from)!.at[0];
    const siblings = s.edges.filter(([f, t]) => f === from && bends(byId.get(f)!, byId.get(t)!));
    return siblings.length > 1 ? `${col}|from ${from}` : `${col}|to ${to}`;
  };
  const lanes = [...new Set(s.edges.filter(([f, t]) => bends(byId.get(f)!, byId.get(t)!)).map(laneKey))];
  const laneX = (edge: [string, string], right: number) => {
    const key = laneKey(edge), col = key.split('|')[0];
    const mine = lanes.filter((l) => l.split('|')[0] === col);
    return right + CG / 2 + (mine.indexOf(key) - (mine.length - 1) / 2) * 16;
  };

  function route(edge: [string, string]): string {
    const na = byId.get(edge[0])!, nb = byId.get(edge[1])!;
    const a = box(na), b = box(nb);
    if (na.at[1] === nb.at[1]) return b.x > a.x ? `M${a.r} ${a.cy}H${b.x - TIP}` : `M${a.x} ${a.cy}H${b.r + TIP}`;
    const down = b.y > a.y ? 1 : -1;
    if (na.at[0] === nb.at[0]) return down > 0 ? `M${a.cx} ${a.b}V${b.y - TIP}` : `M${a.cx} ${a.y}V${b.b + TIP}`;
    if (bends(na, nb)) {
      const x = laneX(edge, a.r);
      return `M${a.r} ${a.cy}H${x - R}Q${x} ${a.cy} ${x} ${a.cy + R * down}V${b.cy - R * down}Q${x} ${b.cy} ${x + R} ${b.cy}H${b.x - TIP}`;
    }
    const side = b.cx > a.cx ? 1 : -1;
    const from = down > 0 ? a.b : a.y, to = down > 0 ? b.y - TIP : b.b + TIP, y = from + (RG / 2) * down;
    return `M${a.cx} ${from}V${y - R * down}Q${a.cx} ${y} ${a.cx + R * side} ${y}H${b.cx - R * side}Q${b.cx} ${y} ${b.cx} ${y + R * down}V${to}`;
  }

  return { H, box, route };
}
