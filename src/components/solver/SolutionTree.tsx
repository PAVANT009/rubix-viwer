import { useEffect, useMemo, useState } from 'react';
import { GitBranch } from 'lucide-react';
import type { CubeState, Move } from '../../types/cube';
import { applyMove } from '../../engine/cubeMoves';
import { isCubeSolved, toFaceletString } from '../../engine/cubeState';
import { useCubeStore } from '../../store/cubeStore';
import { formatMove } from '../../utils/notation';

interface SearchNode { path: Move[]; cube: CubeState; children: SearchNode[] | null }
interface PlacedNode { node: SearchNode; key: string; x: number; y: number; open: boolean }
const ALL_TURNS: readonly Move[] = (['U', 'D', 'L', 'R', 'F', 'B'] as const).flatMap((face) => [
  { face, turns: 1 as const }, { face, turns: 3 as const }, { face, turns: 2 as const },
]);
const ROW = 27;
const X_GAP = 142;

/** Graph view of the real turn state tree. Every expanded node has 18 children. */
export const SolutionTree = ({ fullscreen = false }: { fullscreen?: boolean }) => {
  const solutionStates = useCubeStore((state) => state.solutionStates);
  const solutionMoves = useCubeStore((state) => state.solutionMoves);
  const solutionIndex = useCubeStore((state) => state.solutionIndex);
  const activeTurn = useCubeStore((state) => state.activeTurn);
  const restoreState = useCubeStore((state) => state.restoreTreeState);
  const [root, setRoot] = useState<SearchNode | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['root']));
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const initial = solutionStates[0];
    if (!initial) return;
    setRoot({ path: [], cube: initial, children: ALL_TURNS.map((move) => ({ path: [move], cube: applyMove(initial, move), children: null })) });
    setExpanded(new Set(['root']));
  }, [solutionStates[0]]);

  const placed = useMemo(() => {
    if (!root) return { nodes: [] as PlacedNode[], edges: [] as Array<[PlacedNode, PlacedNode]>, height: 100, width: 280 };
    const nodes: PlacedNode[] = [];
    const edges: Array<[PlacedNode, PlacedNode]> = [];
    const gap = fullscreen ? 220 : X_GAP;
    let leafRow = 0;
    const visit = (node: SearchNode, key: string, depth: number): PlacedNode => {
      const open = expanded.has(key);
      const current: PlacedNode = { node, key, x: 24 + depth * gap, y: 0, open };
      nodes.push(current);
      if (open && node.children?.length) {
        const children = node.children.map((child, childIndex) => visit(child, `${key}/${childIndex}`, depth + 1));
        for (const child of children) edges.push([current, child]);
        current.y = (children[0].y + children[children.length - 1].y) / 2;
      } else {
        current.y = 24 + leafRow * ROW;
        leafRow += 1;
      }
      return current;
    };
    visit(root, 'root', 0);
    return { nodes, edges, height: Math.max(90, 48 + leafRow * ROW), width: Math.max(fullscreen ? 560 : 280, ...nodes.map((node) => node.x + gap)) };
  }, [root, expanded, fullscreen]);

  if (!root) return null;
  const solverPath = solutionMoves.map(formatMove);
  const toggle = (node: SearchNode, key: string) => {
    if (activeTurn) return;
    if (expanded.has(key)) {
      setExpanded((current) => { const next = new Set(current); next.delete(key); return next; });
      return;
    }
    if (!node.children) node.children = ALL_TURNS.map((move) => ({ path: [...node.path, move], cube: applyMove(node.cube, move), children: null }));
    setExpanded((current) => new Set(current).add(key));
  };

  return <section className={fullscreen ? 'flex h-full min-h-0 flex-col' : 'mt-4 border-t border-white/[0.06] pt-3'}>
    <div className="mb-2 flex items-center justify-between">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-gray-300"><GitBranch size={13} className="text-gray-500" /> Turn state tree</div>
      <label className="flex items-center gap-1 text-[9px] text-gray-500">Zoom <input aria-label="Tree zoom" type="range" min="0.65" max="1.5" step="0.05" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} className="w-16 accent-blue-400" /></label>
    </div>
    <div className={`${fullscreen ? 'min-h-0 flex-1' : 'max-h-[360px]'} overflow-auto rounded-md border border-white/[0.06] bg-black/25`}>
      <svg width={placed.width * zoom} height={placed.height * zoom} viewBox={`0 0 ${placed.width} ${placed.height}`} role="tree" aria-label="Branching cube turn state tree" className="block">
        {placed.edges.map(([parent, child]) => <path key={`${parent.key}-${child.key}`} d={`M${parent.x + 5} ${parent.y} C${parent.x + 55} ${parent.y}, ${child.x - 55} ${child.y}, ${child.x - 5} ${child.y}`} fill="none" stroke={child.node.path.length <= solutionIndex ? '#34d399' : '#334155'} strokeOpacity="0.75" strokeWidth="1.2" />)}
        {placed.nodes.map(({ node, key, x, y, open }) => {
          const labels = node.path.map(formatMove);
          const followsSolver = labels.every((label, i) => solverPath[i] === label);
          const solved = isCubeSolved(node.cube);
          const currentSolverState = followsSolver && labels.length === solutionIndex && toFaceletString(node.cube) === toFaceletString(solutionStates[solutionIndex] ?? node.cube);
          const title = node.path.length === 0 ? 'START' : solved ? 'SOLVED' : formatMove(node.path[node.path.length - 1]);
          const color = currentSolverState ? '#60a5fa' : solved ? '#34d399' : followsSolver ? '#10b981' : '#64748b';
          return <g key={key}>
            <path d={`M${x} ${y} h9`} stroke="#475569" strokeWidth="1" />
            <circle cx={x} cy={y} r="7" fill={color} stroke={currentSolverState ? '#bfdbfe' : '#0b0c12'} strokeWidth="2" />
            {node.path.length < 18 && <g role="button" aria-label={`${open ? 'Collapse' : 'Expand'} ${title}; show all 18 turns`} tabIndex={0} onClick={() => toggle(node, key)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') toggle(node, key); }} className="cursor-pointer">
              <rect x={x + 9} y={y - 9} width="18" height="18" rx="4" fill="#111827" stroke="#334155" />
              <text x={x + 18} y={y + 4} textAnchor="middle" fill="#cbd5e1" fontSize="12">{open ? '−' : '+'}</text>
            </g>}
            <g role="button" aria-label={`Load ${title} state at depth ${node.path.length}`} tabIndex={0} onClick={() => restoreState(node.cube)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') restoreState(node.cube); }} className="cursor-pointer">
              <rect x={x + 31} y={y - 10} width={fullscreen ? 144 : 94} height="20" rx="4" fill={currentSolverState ? '#172554' : '#0d1119'} stroke={currentSolverState ? '#3b82f6' : '#1f2937'} />
              <text x={x + 37} y={y + 3.5} fill={solved ? '#6ee7b7' : followsSolver ? '#a7f3d0' : '#cbd5e1'} fontSize={fullscreen ? 11 : 9} fontFamily="monospace">{title} · depth {node.path.length}</text>
            </g>
          </g>;
        })}
      </svg>
    </div>
    <p className="mt-1.5 text-[9px] leading-relaxed text-gray-600">Every open node fans out to all 18 legal turns. Expand recursively; click a labeled node to load that exact cube state. Green marks the solver path.</p>
  </section>;
};
