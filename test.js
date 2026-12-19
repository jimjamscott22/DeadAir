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
