import assert from "node:assert/strict";
import { room, open } from "./maze.js";
const directions = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
// Flood-fill a 20 cm grid, using the same obstacles expanded by player radius.
for (let x = -5; x <= 5; x++)
  for (let z = -5; z <= 5; z++) {
    const { walls, mesh } = room(x, z, null, { value: 0 });
    const seen = new Set(),
      queue = [[0, 0]];
    for (const [a, b] of queue) {
      for (const [dx, dz] of directions) {
        const i = a + dx,
          j = b + dz,
          key = i + "," + j;
        if (Math.max(Math.abs(i), Math.abs(j)) > 30 || seen.has(key)) continue;
        if (
          walls.some(
            ([u, v, w, h]) =>
              Math.abs(x * 12 + i / 5 - u) < w &&
              Math.abs(z * 12 + j / 5 - v) < h,
          )
        )
          continue;
        seen.add(key);
        queue.push([i, j]);
      }
    }
    for (const [dx, dz] of directions) {
      assert.equal(open(x, z, dx, dz), open(x + dx, z + dz, -dx, -dz));
      assert.equal(
        seen.has(dx * 30 + "," + dz * 30),
        open(x, z, dx, dz),
        "Door at " + [x, z, dx, dz],
      );
    }
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
console.log("121 rooms passed doorway symmetry and walkability checks");

import { Scene } from "three";
import { encounters } from "./creatures.js";
import { maze, size } from "./maze.js";
const scene = new Scene();
const world = maze(scene, null);
const enemies = encounters(scene, () => 0);
let elapsed = 0;
function move(x, z = 0) {
  const p = { x, z };
  elapsed += 0.05;
  world.update(p, elapsed);
  return enemies.update(p, world, elapsed, 0.05);
}
for (const x of [0, 12, 0, 12, 24, 12, 24]) {
  assert.deepEqual(move(x), { dead: false, threat: null });
}
assert.equal(move(31).dead, false);
assert.equal(move(36, 3).threat.dist, 3);
for (let i = 0; i < 20; i++) {
  const result = enemies.update(
    { x: 35.7, z: 0 },
    { clearPath: () => false },
    elapsed,
    0.05,
  );
  assert.deepEqual(result, { dead: false, threat: null });
}
let hit = false;
for (let i = 0; i < 100 && !hit; i++) hit = move(36, 3).dead;
assert.ok(hit, "zombie reaches a stationary player");
assert.equal(move(4 * size).threat, null);
assert.equal(move(5 * size).dead, true);
enemies.reset();
assert.deepEqual(move(0), { dead: false, threat: null });
assert.deepEqual(move(36), { dead: false, threat: null });
world.update({ x: 0, z: 0 }, 0);
assert.equal(world.clearPath(0, 0, 3, 0), false);
assert.equal(world.clearPath(0, 0, 0, 3), true);
console.log(
  "Safe rooms, backtracking, chase, obstruction, contact and reset passed",
);
