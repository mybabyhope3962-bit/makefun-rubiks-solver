// Rubik's Cube solver for make.fun: two-phase search (cube.mjs / twophase.mjs,
// cubejs-derived, MIT, see NOTICE) driven from several viewpoints so the
// shortest solution found beats a single first-solution run.
//
// Strategy, all budgets in search nodes (never the clock, so runs repeat
// byte for byte):
//   Stage A: solve in 6 rotated frames, 1.5M nodes each, keep the shortest.
//   Stage B: deepen the best frame with 30M nodes.
//   Stage C: solve the inverse of the best frame's cube (25M nodes) and
//            invert its solution back.
//   Stop early whenever a 14-move solution is in hand (par is 14-16).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { rotations, rotateFacelets, unrotateMove } from './views.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const VIEWS = [0, 2, 4, 6, 8, 10];
const NODES_A = 1_500_000;
const NODES_B = 30_000_000;
const NODES_C = 25_000_000;
const TARGET = 14; // at par for the shortest scrambles: nothing more to gain

/** The inverse cube: solving it and inverting the solution solves the original. */
function inverseCube(c: any): any {
  const inv = new Cube();
  const invCp = new Array(8), invEp = new Array(12);
  for (let i = 0; i < 8; i++) invCp[c.cp[i]] = i;
  for (let i = 0; i < 12; i++) invEp[c.ep[i]] = i;
  for (let to = 0; to < 8; to++) { inv.cp[to] = invCp[to]; inv.co[to] = (3 - c.co[invCp[to]]) % 3; }
  for (let to = 0; to < 12; to++) { inv.ep[to] = invEp[to]; inv.eo[to] = c.eo[invEp[to]]; }
  return inv;
}
const invertMoves = (ms: number[]): number[] =>
  ms.slice().reverse().map((m) => ((m / 3) | 0) * 3 + [2, 1, 0][m % 3]);

initTables();
const Ms = rotations();
for (const id of readdirSync(I).sort()) {
  const text = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  let best: number[] | null = null;
  const consider = (moves: number[] | null | undefined) => {
    if (moves && (!best || moves.length < best.length)) best = moves.slice();
  };
  const viewLen = new Map<number, number>();
  // Stage A: rotated frames
  for (const vi of VIEWS) {
    const rc = Cube.fromFacelets(rotateFacelets(text, Ms[vi]));
    if (rc === null) continue;
    let { moves } = solve(rc, { maxLength: 22, nodes: NODES_A, first: false });
    if (!moves) ({ moves } = solve(rc, { maxLength: 22, first: true }));
    if (moves) {
      viewLen.set(vi, moves.length);
      consider(moves.map((m: number) => unrotateMove(Ms[vi], m)));
    }
    if (best && best.length <= TARGET) break;
  }
  const ordered = [...viewLen.entries()].sort((a, b) => a[1] - b[1]).map((e) => e[0]);
  // Stage C: inverse cube of the best frame
  if (best && best.length > TARGET && ordered.length) {
    const vi = ordered[0]!;
    const rc = Cube.fromFacelets(rotateFacelets(text, Ms[vi]));
    if (rc !== null) {
      const inv = inverseCube(rc);
      let { moves } = solve(inv, { maxLength: 22, nodes: NODES_C, first: false });
      if (!moves) ({ moves } = solve(inv, { maxLength: 22, first: true }));
      if (moves) consider(invertMoves(moves).map((m) => unrotateMove(Ms[vi], m)));
    }
  }
  // Stage B: deepen the best frame
  if (best && best.length > TARGET && ordered.length) {
    const vi = ordered[0]!;
    const rc = Cube.fromFacelets(rotateFacelets(text, Ms[vi]));
    if (rc !== null) {
      const { moves } = solve(rc, { maxLength: 22, nodes: NODES_B, first: false });
      if (moves) consider(moves.map((m: number) => unrotateMove(Ms[vi], m)));
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
