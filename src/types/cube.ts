/**
 * Core cube types shared by the engine, 3D renderer, solver and UI.
 *
 * Coordinate system (matches Three.js):
 *   +x = R (right), -x = L (left)
 *   +y = U (up),    -y = D (down)
 *   +z = F (front), -z = B (back)
 *
 * Face colours in the standard Western scheme:
 *   U = white, D = yellow, F = green, B = blue, R = red, L = orange.
 */

export type Face = 'U' | 'D' | 'L' | 'R' | 'F' | 'B';

/** Colour of a sticker, identified by the solved face it belongs to. */
export type FaceColor = Face;

export type Vec3 = [number, number, number];

/** Row-major 3x3 matrix. Cube orientations are always signed permutation matrices. */
export type Mat3 = [
  number, number, number,
  number, number, number,
  number, number, number,
];

/** Number of clockwise quarter turns when looking directly at the face. */
export type TurnCount = 1 | 2 | 3;

export interface CubieState {
  /** Stable identity of the cubie (derived from its solved position). */
  id: number;
  /** Current lattice position; each coordinate is one of -1, 0, 1. */
  position: Vec3;
  /** Local-to-world orientation matrix. */
  orientation: Mat3;
}

export interface CubeState {
  cubies: CubieState[];
}

export interface Move {
  face: Face;
  turns: TurnCount;
}

export type MoveSource = 'manual' | 'sequence' | 'solution';

export interface QueuedMove {
  id: number;
  move: Move;
  source: MoveSource;
}

export interface LocalSticker {
  /** Outward normal in the cubie's local frame (at solved orientation). */
  normal: Vec3;
  /** Colour the sticker had when the cube was solved. */
  color: FaceColor;
}
