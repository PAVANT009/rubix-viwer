import type { Face, Move, TurnCount } from '../types/cube';

const SINGLE_MOVE_PATTERN = /^([UDLRFB])([2']?)$/;

/** Formats a move using standard Singmaster notation: R, R', R2. */
export function formatMove(move: Move): string {
  if (move.turns === 3) return `${move.face}'`;
  if (move.turns === 2) return `${move.face}2`;
  return move.face;
}

/** Parses one move token such as R, U', F2. */
export function parseMove(token: string): Move {
  const match = SINGLE_MOVE_PATTERN.exec(token.trim());
  if (!match) {
    throw new Error(
      `Invalid move "${token}". Use U, D, L, R, F, B with an optional ' or 2.`,
    );
  }

  const face = match[1] as Face;
  const suffix = match[2];
  const turns: TurnCount = suffix === '2' ? 2 : suffix === "'" ? 3 : 1;
  return { face, turns };
}

/**
 * Parses an algorithm in standard notation, with or without spaces
 * (e.g. "R U R' U'" or "RUR'U'"). Throws with a helpful message on the first
 * invalid character.
 */
export function parseAlgorithm(input: string): Move[] {
  const chars = input.replace(/[\s,]+/g, '');
  if (chars.length === 0) return [];

  const moves: Move[] = [];
  let index = 0;

  while (index < chars.length) {
    const symbol = chars[index];
    if (!'UDLRFB'.includes(symbol)) {
      throw new Error(
        `Invalid notation "${symbol}" at position ${index + 1}. Faces are U, D, L, R, F, B.`,
      );
    }

    index += 1;
    let suffix = '';
    if (index < chars.length && (chars[index] === '2' || chars[index] === "'")) {
      suffix = chars[index];
      index += 1;
    }

    moves.push(parseMove(`${symbol}${suffix}`));
  }

  return moves;
}
