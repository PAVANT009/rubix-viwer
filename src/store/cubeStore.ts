import { create } from 'zustand';
import type {
  CubeState,
  Move,
  MoveSource,
  QueuedMove,
} from '../types/cube';
import { createSolvedCube, isCubeSolved, toFaceletString } from '../engine/cubeState';
import { applyMove } from '../engine/cubeMoves';
import { solveCubeState } from '../engine/cubeSolver';

export type CubeStatus = 'Solved' | 'Scrambled' | 'Solving';

export interface CubeStore {
  // Core cube state
  cube: CubeState;
  status: CubeStatus;

  // Turn queue, consumed one move at a time by the 3D animator
  queue: QueuedMove[];
  activeTurn: QueuedMove | null;

  // Session history
  history: Move[];
  lastCompletedMove: Move | null;
  scramble: Move[];
  solutionMoves: Move[];
  solutionStates: CubeState[];
  solutionIndex: number;
  previewing: boolean;
  playingSolution: boolean;

  // Settings
  animationSpeed: number;

  // Actions
  enqueueMoves: (moves: Move[], source?: MoveSource) => void;
  beginNextTurn: () => void;
  completeActiveTurn: (turnId: number) => void;
  resetCube: () => void;
  scrambleCube: () => void;
  solveCube: () => Promise<void>;
  previewNextMove: () => void;
  executeNextSolutionMove: () => void;
  selectSolutionState: (index: number) => void;
  restoreTreeState: (cube: CubeState) => void;
  setPlayingSolution: (playing: boolean) => void;
  solverError: string | null;
  setAnimationSpeed: (speed: number) => void;
}

let nextTurnId = 0;

export const useCubeStore = create<CubeStore>((set, get) => ({
  cube: createSolvedCube(),
  status: 'Solved',
  queue: [],
  activeTurn: null,
  history: [],
  lastCompletedMove: null,
  scramble: [],
  solutionMoves: [],
  solutionStates: [],
  solutionIndex: 0,
  previewing: false,
  playingSolution: false,
  solverError: null,
  animationSpeed: 1,

  enqueueMoves: (moves, source = 'manual') => {
    if (moves.length === 0) return;

    const queued = moves.map<QueuedMove>((move) => ({
      id: (nextTurnId += 1),
      move,
      source,
    }));

    set((state) => ({ queue: [...state.queue, ...queued] }));
  },

  beginNextTurn: () => {
    const { activeTurn, queue } = get();
    if (activeTurn || queue.length === 0) return;

    const [next, ...rest] = queue;
    set({ activeTurn: next, queue: rest });
  },

  completeActiveTurn: (turnId) => {
    const { activeTurn, cube, history, status } = get();
    if (!activeTurn || activeTurn.id !== turnId) return;

    const nextCube = applyMove(cube, activeTurn.move);
    const nextStatus: CubeStatus =
      status === 'Solving' && !isCubeSolved(nextCube)
        ? 'Solving'
        : isCubeSolved(nextCube)
          ? 'Solved'
          : 'Scrambled';

    set({
      cube: nextCube,
      activeTurn: null,
      history: [...history, activeTurn.move],
      lastCompletedMove: activeTurn.move,
      solutionIndex: activeTurn.source === 'solution' ? get().solutionIndex + 1 : get().solutionIndex,
      playingSolution: activeTurn.source === 'solution' && get().solutionIndex + 1 >= get().solutionMoves.length ? false : get().playingSolution,
      status: nextStatus,
    });
    if (activeTurn.source === 'solution' && get().playingSolution && get().solutionIndex < get().solutionMoves.length) {
      get().executeNextSolutionMove();
    }
  },

  resetCube: () =>
    set({
      cube: createSolvedCube(),
      status: 'Solved',
      queue: [],
      activeTurn: null,
      history: [],
      lastCompletedMove: null,
      scramble: [],
      solutionMoves: [], solutionStates: [], solutionIndex: 0, solverError: null, previewing: false, playingSolution: false,
    }),

  scrambleCube: () => {
    const faces = ['U', 'D', 'L', 'R', 'F', 'B'] as const;
    const turns = [1, 2, 3] as const;
    const moves: Move[] = [];
    for (let i = 0; i < 25; i += 1) {
      let face = faces[Math.floor(Math.random() * faces.length)];
      while (i > 0 && face === moves[i - 1].face) {
        face = faces[Math.floor(Math.random() * faces.length)];
      }
      moves.push({ face, turns: turns[Math.floor(Math.random() * turns.length)] });
    }
    set({
      cube: createSolvedCube(), status: 'Scrambled', queue: [], activeTurn: null,
      history: [], lastCompletedMove: null, scramble: moves,
      solutionMoves: [], solutionStates: [], solutionIndex: 0, solverError: null, previewing: false, playingSolution: false,
    });
    get().enqueueMoves(moves, 'sequence');
  },

  solveCube: async () => {
    const { cube, activeTurn, queue } = get();
    if (activeTurn || queue.length) {
      set({ solverError: 'Wait for queued turns to finish before solving.' });
      return;
    }
    set({ status: 'Solving', solverError: null });
    try {
      const solved = await solveCubeState(cube);
      if (!solved.moves.length) {
        set({ status: 'Solved' });
      } else {
        set({ solutionMoves: solved.moves, solutionStates: solved.states, solutionIndex: 0, status: 'Scrambled' });
      }
    } catch (error) {
      set({ status: isCubeSolved(get().cube) ? 'Solved' : 'Scrambled', solverError: error instanceof Error ? error.message : 'Unable to solve this cube.' });
    }
  },

  previewNextMove: () => set((state) => ({ previewing: !state.previewing })),
  executeNextSolutionMove: () => {
    const state = get();
    if (state.activeTurn || state.queue.length || state.solutionIndex >= state.solutionMoves.length) return;
    set({ previewing: false });
    get().enqueueMoves([state.solutionMoves[state.solutionIndex]], 'solution');
  },
  selectSolutionState: (index) => {
    const state = get();
    if (state.activeTurn) return;
    const bounded = Math.max(0, Math.min(state.solutionMoves.length, index));
    const cube = state.solutionStates[bounded];
    if (!cube) return;
    set({ cube, solutionIndex: bounded, queue: [], status: isCubeSolved(cube) ? 'Solved' : 'Scrambled', previewing: false, playingSolution: false, history: state.history.slice(0, bounded) });
  },
  restoreTreeState: (cube) => {
    const state = get();
    if (state.activeTurn) return;
    const key = toFaceletString(cube);
    const matchingIndex = state.solutionStates.findIndex((candidate) => toFaceletString(candidate) === key);
    set({ cube, queue: [], status: isCubeSolved(cube) ? 'Solved' : 'Scrambled', previewing: false, playingSolution: false, solutionIndex: matchingIndex >= 0 ? matchingIndex : 0, history: matchingIndex >= 0 ? state.solutionMoves.slice(0, matchingIndex) : [] });
  },
  setPlayingSolution: (playing) => {
    set({ playingSolution: playing, previewing: false });
    if (playing) get().executeNextSolutionMove();
  },

  setAnimationSpeed: (speed) =>
    set({ animationSpeed: Math.min(3, Math.max(0.25, speed)) }),
}));
