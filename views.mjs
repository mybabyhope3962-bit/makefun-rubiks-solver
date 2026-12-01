// Whole-cube rotation views on facelet strings, via 3D sticker coordinates.
// A scrambled cube can be solved in any rotated frame: rotate the facelets,
// solve, then map every move back. Different frames give the two-phase
// search different coordinates, so the shortest result varies by view.
export const FACES = 'URFDLB';
const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];

// sticker (face, row, col) -> [pos, normal]
function stickerCoords(face, row, col) {
  switch (face) {
    case 0: return [[col - 1, 1, row - 1], NORMALS[0]]; // U: F at bottom
    case 1: return [[1, 1 - row, 1 - col], NORMALS[1]]; // R: F at left
    case 2: return [[col - 1, 1 - row, 1], NORMALS[2]]; // F: U at top
    case 3: return [[col - 1, -1, 1 - row], NORMALS[3]]; // D: F at top
    case 4: return [[-1, 1 - row, col - 1], NORMALS[4]]; // L: F at right
    default: return [[1 - col, 1 - row, -1], NORMALS[5]]; // B: U at top, R at left
  }
}
function faceOfNormal(n) {
  return NORMALS.findIndex((v) => v[0] === n[0] && v[1] === n[1] && v[2] === n[2]);
}
function indexOf(pos, normal) {
  const face = faceOfNormal(normal);
  const [x, y, z] = pos;
  let row, col;
  switch (face) {
    case 0: row = z + 1; col = x + 1; break;
    case 1: row = 1 - y; col = 1 - z; break;
    case 2: row = 1 - y; col = x + 1; break;
    case 3: row = 1 - z; col = x + 1; break;
    case 4: row = 1 - y; col = z + 1; break;
    default: row = 1 - y; col = 1 - x; break;
  }
  return face * 9 + row * 3 + col;
}
const applyM = (M, v) => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];
const det = (M) =>
  M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1])
  - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0])
  + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);

/** All 24 rotation matrices (signed permutations with det +1), identity first. */
export function rotations() {
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const out = [];
  for (const p of perms) for (let s = 0; s < 8; s++) {
    const signs = [s & 1 ? -1 : 1, s & 2 ? -1 : 1, s & 4 ? -1 : 1];
    const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let r = 0; r < 3; r++) M[r][p[r]] = signs[r];
    if (det(M) === 1) out.push(M);
  }
  out.sort((a, b) => (JSON.stringify(a) === '[[1,0,0],[0,1,0],[0,0,1]]' ? -1 : JSON.stringify(b) === '[[1,0,0],[0,1,0],[0,0,1]]' ? 1 : 0));
  return out;
}

/** Rotate a facelet string by M. Colours are renamed with the faces. */
export function rotateFacelets(s, M) {
  const rename = NORMALS.map((n) => faceOfNormal(applyM(M, n)));
  const t = new Array(54);
  for (let face = 0; face < 6; face++) for (let n = 0; n < 9; n++) {
    const [pos, normal] = stickerCoords(face, (n / 3) | 0, n % 3);
    const ti = indexOf(applyM(M, pos), applyM(M, normal));
    t[ti] = FACES[rename[FACES.indexOf(s[face * 9 + n])]];
  }
  return t.join('');
}

/** Map a move (number) made on the rotated cube back to the original frame. */
export function unrotateMove(M, m) {
  const face = (m / 3) | 0;
  const power = m % 3;
  // original normal = M^T * n'
  const n = NORMALS[face];
  const orig = [
    M[0][0] * n[0] + M[1][0] * n[1] + M[2][0] * n[2],
    M[0][1] * n[0] + M[1][1] * n[1] + M[2][1] * n[2],
    M[0][2] * n[0] + M[1][2] * n[1] + M[2][2] * n[2],
  ];
  return faceOfNormal(orig) * 3 + power;
}
