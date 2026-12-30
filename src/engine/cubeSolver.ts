import Cube from 'cubejs';
import type { CubeState, Move } from '../types/cube';
import { isCubeSolved, toFaceletString } from './cubeState';
import { parseAlgorithm } from '../utils/notation';
import { applyMove } from './cubeMoves';

export interface SolvedSequence {
  moves: Move[];
  states: CubeState[];
}

let solverReady: Promise<void> | null = null;

function initializeSolver(): Promise<void> {
  if (!solverReady) {
    solverReady = new Promise((resolve) => {
      // cubejs builds its pruning tables synchronously and only once.
      Cube.initSolver();
      resolve();
    });
  }
  return solverReady;
}

/** Returns a two-phase solution and verifies it against the app's own model. */
export async function solveCubeState(state: CubeState): Promise<SolvedSequence> {
  await initializeSolver();
  const facelets = toFaceletString(state);
  const cube = Cube.fromString(facelets);
  const solution = parseAlgorithm(cube.solve());
  const states = [state];
  let result = state;
  for (const move of solution) {
    result = applyMove(result, move);
    states.push(result);
  }
  if (!isCubeSolved(result)) {
    throw new Error('Solver returned a sequence that did not solve this cube.');
  }
  return { moves: solution, states };
}
