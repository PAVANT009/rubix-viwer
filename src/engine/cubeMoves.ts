import type {
  CubeState,
  CubieState,
  Face,
  Mat3,
  Move,
  TurnCount,
  Vec3,
} from '../types/cube';
import {
  FACE_NORMALS,
  IDENTITY_MAT3,
  applyMat3,
  multiplyMat3,
} from './cubeState';

/**
 * Where each face lives in the lattice. `axisIndex` is the coordinate axis
 * normal to the face; `layer` is the coordinate value of the cubies it turns.
 */
export const FACE_AXIS: Record<
  Face,
  { axisIndex: 0 | 1 | 2; layer: -1 | 1 }
> = {
  U: { axisIndex: 1, layer: 1 },
  D: { axisIndex: 1, layer: -1 },
  L: { axisIndex: 0, layer: -1 },
  R: { axisIndex: 0, layer: 1 },
  F: { axisIndex: 2, layer: 1 },
  B: { axisIndex: 2, layer: -1 },
};

// Positive 90-degree rotations around the positive coordinate axes
// (right-hand rule), stored as exact integer matrices.
const ROT_X_POS: Mat3 = [1, 0, 0, 0, 0, -1, 0, 1, 0];
const ROT_Y_POS: Mat3 = [0, 0, 1, 0, 1, 0, -1, 0, 0];
const ROT_Z_POS: Mat3 = [0, -1, 0, 1, 0, 0, 0, 0, 1];

const BASE_ROTATIONS: readonly [Mat3, Mat3, Mat3] = [
  ROT_X_POS,
  ROT_Y_POS,
  ROT_Z_POS,
];

function powerMat3(base: Mat3, exponent: number): Mat3 {
  let result = IDENTITY_MAT3;
  for (let i = 0; i < exponent; i += 1) {
    result = multiplyMat3(base, result);
  }
  return result;
}

/**
 * Exact rotation matrix for a move.
 *
 * A clockwise turn (looking at the face from outside) is a -90 degree
 * rotation around the face's outward normal. For faces whose normal points
 * along a negative axis (L, D, B) that flips to a positive rotation around
 * the positive coordinate axis.
 */
export function getMoveMatrix(move: Move): Mat3 {
  const { axisIndex } = FACE_AXIS[move.face];
  const normalSign = FACE_NORMALS[move.face][axisIndex];
  const quarterTurns = (((normalSign * -move.turns) % 4) + 4) % 4;
  return powerMat3(BASE_ROTATIONS[axisIndex], quarterTurns);
}

/** Cubies that belong to the turning layer of a face. */
export function getLayerCubies(cube: CubeState, face: Face): CubieState[] {
  const { axisIndex, layer } = FACE_AXIS[face];
  return cube.cubies.filter((cubie) => cubie.position[axisIndex] === layer);
}

/**
 * Applies one face turn to the logical cube. Returns a new immutable state:
 * the 9 cubies in the layer get rotated positions and orientations while all
 * other cubies are left untouched (and shared by reference).
 */
export function applyMove(cube: CubeState, move: Move): CubeState {
  const { axisIndex, layer } = FACE_AXIS[move.face];
  const rotation = getMoveMatrix(move);

  return {
    cubies: cube.cubies.map((cubie) => {
      if (cubie.position[axisIndex] !== layer) return cubie;

      return {
        id: cubie.id,
        position: applyMat3(rotation, cubie.position),
        orientation: multiplyMat3(rotation, cubie.orientation),
      };
    }),
  };
}

export function applyMoves(cube: CubeState, moves: readonly Move[]): CubeState {
  return moves.reduce((state, move) => applyMove(state, move), cube);
}

export function invertMove(move: Move): Move {
  const turns: TurnCount = move.turns === 1 ? 3 : move.turns === 3 ? 1 : 2;
  return { face: move.face, turns };
}

/** Inverse of a sequence: reverse the order and invert every move. */
export function invertMoves(moves: readonly Move[]): Move[] {
  return [...moves].reverse().map(invertMove);
}

/** Signed quarter turns travelled by the animation (shortest path). */
export function getAnimationQuarterTurns(move: Move): number {
  if (move.turns === 1) return -1;
  if (move.turns === 2) return 2;
  return 1;
}

/**
 * Outward normal of a face as a plain vector. Kept here as a convenience for
 * the renderer, which needs the axis to animate the turning layer.
 */
export function getFaceNormal(face: Face): Vec3 {
  return FACE_NORMALS[face];
}
