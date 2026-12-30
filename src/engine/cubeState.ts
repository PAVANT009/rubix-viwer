import type {
  CubeState,
  CubieState,
  Face,
  FaceColor,
  LocalSticker,
  Mat3,
  Vec3,
} from '../types/cube';

/** Face order used by Kociemba/Singmaster facelet strings: U R F D L B. */
export const FACE_ORDER: readonly Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];

export const FACE_NORMALS: Record<Face, Vec3> = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  L: [-1, 0, 0],
  R: [1, 0, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
};

export const SOLVED_FACELETS =
  'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';

export const IDENTITY_MAT3: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** Offset of each face inside a 54-character URFDLB facelet string. */
const FACE_OFFSET: Record<Face, number> = {
  U: 0,
  R: 9,
  F: 18,
  D: 27,
  L: 36,
  B: 45,
};

// ---------------------------------------------------------------------------
// Position <-> id helpers
// ---------------------------------------------------------------------------

/** Position of a cubie in the solved cube, recovered from its stable id. */
export function idToHome(id: number): Vec3 {
  const x = Math.floor(id / 9) - 1;
  const y = Math.floor((id % 9) / 3) - 1;
  const z = (id % 3) - 1;
  return [x, y, z];
}

export function positionToId([x, y, z]: Vec3): number {
  return (x + 1) * 9 + (y + 1) * 3 + (z + 1);
}

// ---------------------------------------------------------------------------
// Exact integer matrix helpers
// ---------------------------------------------------------------------------

export function applyMat3(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

/** Returns a * b (apply b first, then a). */
export function multiplyMat3(a: Mat3, b: Mat3): Mat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],

    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],

    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

// ---------------------------------------------------------------------------
// Cube construction
// ---------------------------------------------------------------------------

/**
 * Builds the solved 26-cubie cube. The invisible core (0,0,0) is omitted.
 * Each cubie starts at its home position with identity orientation.
 */
export function createSolvedCube(): CubeState {
  const cubies: CubieState[] = [];

  for (let x = -1; x <= 1; x += 1) {
    for (let y = -1; y <= 1; y += 1) {
      for (let z = -1; z <= 1; z += 1) {
        if (x === 0 && y === 0 && z === 0) continue;
        const position: Vec3 = [x, y, z];
        cubies.push({
          id: positionToId(position),
          position,
          orientation: [...IDENTITY_MAT3],
        });
      }
    }
  }

  return { cubies };
}

/** Stable ids of all 26 visible cubies, in rendering order. */
export const CUBIE_IDS: readonly number[] = createSolvedCube().cubies.map(
  (cubie) => cubie.id,
);

// ---------------------------------------------------------------------------
// Stickers
// ---------------------------------------------------------------------------

/**
 * The stickers attached to a cubie in its local frame. Because every cubie
 * starts solved with identity orientation, its home position also tells us
 * which coloured stickers it owns.
 */
export function getLocalStickers(id: number): LocalSticker[] {
  const [x, y, z] = idToHome(id);
  const stickers: LocalSticker[] = [];

  if (x === 1) stickers.push({ normal: [1, 0, 0], color: 'R' });
  if (x === -1) stickers.push({ normal: [-1, 0, 0], color: 'L' });
  if (y === 1) stickers.push({ normal: [0, 1, 0], color: 'U' });
  if (y === -1) stickers.push({ normal: [0, -1, 0], color: 'D' });
  if (z === 1) stickers.push({ normal: [0, 0, 1], color: 'F' });
  if (z === -1) stickers.push({ normal: [0, 0, -1], color: 'B' });

  return stickers;
}

export function faceFromNormal([x, y, z]: Vec3): Face {
  if (x === 1) return 'R';
  if (x === -1) return 'L';
  if (y === 1) return 'U';
  if (y === -1) return 'D';
  if (z === 1) return 'F';
  if (z === -1) return 'B';
  throw new Error(`Invalid face normal: ${x},${y},${z}`);
}

/**
 * Row/column of a facelet on a face, when looking directly at that face.
 * Used to produce Kociemba/Singmaster URFDLB facelet strings.
 */
function faceletRowCol(face: Face, [x, y, z]: Vec3): [number, number] {
  switch (face) {
    case 'U':
      return [z + 1, x + 1];
    case 'R':
      return [1 - y, 1 - z];
    case 'F':
      return [1 - y, x + 1];
    case 'D':
      return [1 - z, x + 1];
    case 'L':
      return [1 - y, z + 1];
    case 'B':
      return [1 - y, 1 - x];
  }
}

/** Converts the cubie state into 54 facelets in URFDLB order. */
export function toFacelets(cube: CubeState): FaceColor[] {
  const facelets: FaceColor[] = new Array<FaceColor>(54).fill('U');

  for (const cubie of cube.cubies) {
    for (const sticker of getLocalStickers(cubie.id)) {
      const worldNormal = applyMat3(cubie.orientation, sticker.normal);
      const [x, y, z] = cubie.position;
      const onSurface =
        x * worldNormal[0] + y * worldNormal[1] + z * worldNormal[2] === 1;
      if (!onSurface) continue;

      const face = faceFromNormal(worldNormal);
      const [row, col] = faceletRowCol(face, cubie.position);
      facelets[FACE_OFFSET[face] + row * 3 + col] = sticker.color;
    }
  }

  return facelets;
}

export function toFaceletString(cube: CubeState): string {
  return toFacelets(cube).join('');
}

/**
 * A cube is solved when every face shows one uniform colour. Comparing
 * facelets means invisible centre-piece orientation never causes a false
 * negative.
 */
export function isCubeSolved(cube: CubeState): boolean {
  return toFaceletString(cube) === SOLVED_FACELETS;
}
