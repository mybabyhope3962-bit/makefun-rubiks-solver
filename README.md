# Rubik's Cube solver

A 3x3x3 solver for make.fun's rubiks-cube-solver bounty, built on the
two-phase algorithm (cube.mjs / twophase.mjs, derived from cubejs, MIT —
see NOTICE and LICENSE).

The house baseline takes the first solution of at most 22 moves from a
single viewpoint. This entry searches for shorter ones, with every budget
counted in search nodes (never the clock, so two runs agree byte for byte):

- Stage A: solve in 6 rotated frames (views.mjs builds all 24 whole-cube
  rotations from 3D sticker coordinates; moves are mapped back with
  unrotateMove), 1.5M nodes each, keep the shortest.
- Stage C: build the inverse cube of the best frame, solve it with 25M
  nodes, and invert the solution back.
- Stage B: deepen the best frame with 30M nodes.
- Stop as soon as a 14-move solution is found (par is 14–16).

Practice set (official scorer): 740,829 / 1,000,000, all 10 cubes solved
in 16–20 moves, about 29 s of the 60 s wall.
