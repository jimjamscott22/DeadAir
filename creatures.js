import * as T from "three";
import { size } from "./maze.js";

const bone = new T.CylinderGeometry(0.41, 0.5, 1, 7);
const skull = new T.IcosahedronGeometry(0.5, 1);
const block = new T.BoxGeometry();
const materials = new Map();
function joint(parent, x, y, z) {
  const node = new T.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}
function part(parent, geometry, color, x, y, z, w, h, d) {
  if (!materials.has(color))
    materials.set(
      color,
      color === "eyes"
        ? new T.MeshBasicMaterial({ color: 0xffd592 })
        : new T.MeshLambertMaterial({ color, flatShading: true }),
    );
  const mesh = new T.Mesh(geometry, materials.get(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  parent.add(mesh);
  return mesh;
}

// A former technician, with a torn sleeve, a badge and an uneven gait.
function technician() {
  const skin = 0x9eab93,
    cloth = 0x415957,
    dark = 0x151822,
    boot = 0x101414;
  const root = new T.Group(),
    hips = joint(root, 0, 0.9, 0),
    torso = joint(hips, 0, 0, 0);
  part(hips, skull, dark, 0, 0, 0, 0.36, 0.24, 0.26);
  part(torso, bone, cloth, 0, 0.26, 0, 0.46, 0.53, 0.27).rotation.z = Math.PI;
  part(torso, skull, cloth, 0, 0.49, 0, 0.53, 0.24, 0.3);
  part(torso, bone, boot, 0, 0.06, 0, 0.36, 0.065, 0.23);
  part(
    torso,
    block,
    0xd0c5a2,
    -0.115,
    0.42,
    0.137,
    0.082,
    0.109,
    0.012,
  ).rotation.z = -0.18;
  part(
    torso,
    block,
    0x902f20,
    -0.12,
    0.448,
    0.145,
    0.082,
    0.019,
    0.008,
  ).rotation.z = -0.18;
  part(torso, bone, skin, 0, 0.595, 0.04, 0.145, 0.21, 0.145).rotation.x = 0.48;
  const head = joint(torso, 0, 0.7, 0.108);
  part(head, skull, skin, 0, 0.04, 0, 0.235, 0.297, 0.247);
  part(head, skull, 0x323633, 0, 0.099, -0.035, 0.24, 0.208, 0.202);
  part(head, skull, 0x291916, 0, -0.061, 0.081, 0.135, 0.118, 0.086);
  part(head, skull, skin, 0, -0.112, 0.061, 0.16, 0.067, 0.119);
  part(head, bone, skin, 0, 0.002, 0.125, 0.038, 0.05, 0.034);
  const limbs = [];
  for (const s of [-1, 1]) {
    part(head, skull, boot, s * 0.048, 0.035, 0.104, 0.084, 0.063, 0.05);
    part(head, skull, "eyes", s * 0.048, 0.036, 0.128, 0.023, 0.017, 0.013);
    part(head, skull, 0x808e76, s * 0.071, -0.004, 0.084, 0.07, 0.048, 0.06);
    part(head, block, 0xc2be9e, s * 0.022, -0.03, 0.124, 0.031, 0.023, 0.009);
    const thigh = joint(hips, s * 0.102, 0, 0),
      knee = joint(thigh, 0, -0.416, 0);
    part(thigh, bone, dark, 0, -0.2, 0, 0.16, 0.45, 0.174);
    part(knee, bone, 0x262e34, 0, -0.196, 0, 0.119, 0.41, 0.13);
    part(knee, block, boot, 0, -0.405, 0.047, 0.145, 0.12, 0.255);
    const shoulder = joint(torso, s * 0.234, 0.489, 0),
      elbow = joint(shoulder, 0, -0.34, 0);
    part(shoulder, bone, cloth, 0, -0.146, 0, 0.135, 0.355, 0.148);
    part(elbow, bone, skin, 0, -0.17, 0, 0.091, 0.35, 0.09);
    if (s < 0) part(elbow, bone, cloth, 0, -0.09, 0, 0.121, 0.215, 0.12);
    part(elbow, skull, skin, 0, -0.367, 0, 0.101, 0.15, 0.059);
    for (let j = -1; j <= 1; j++)
      part(
        elbow,
        bone,
        skin,
        j * 0.031,
        -0.47,
        0.016,
        0.022,
        0.105,
        0.025,
      ).rotation.x = -0.28;
    limbs.push({ s, thigh, knee, shoulder, elbow });
  }
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.42, 16),
    new T.MeshBasicMaterial({
      color: 0x000000,
      opacity: 0.54,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  shadow.scale.x = 0.74;
  root.add(shadow);
  // Fade out of the dark as the camera enters a new room.
  const local = new Map();
  root.traverse((node) => {
    if (!node.isMesh || node === shadow) return;
    const original = node.material;
    if (!local.has(original)) local.set(original, original.clone());
    node.material = local.get(original);
  });
  function animate(t, stride, moving, age) {
    const brightness = T.MathUtils.smoothstep(age, 0, 0.7);
    for (const [original, copy] of local)
      copy.color.copy(original.color).multiplyScalar(brightness);

    const breath = Math.sin(2.3 * t);
    hips.position.y = 0.9 + 0.017 * Math.cos(2 * stride);
    torso.rotation.set(0.28 + 0.035 * breath, 0.086 * Math.sin(stride), 0.075);
    head.rotation.set(
      -0.31 + 0.073 * breath,
      0.09 * Math.sin(t),
      -0.29 + 0.05 * Math.sin(4 * t),
    );
    for (const { s, thigh, knee, shoulder, elbow } of limbs) {
      const swing = s * Math.sin(stride);
      thigh.rotation.x = moving ? -0.36 * swing : -0.07 * s;
      knee.rotation.x =
        0.1 + (moving ? 0.46 * Math.max(0, s * Math.cos(stride)) : 0);
      shoulder.rotation.set(
        (moving ? -0.98 : -0.44) + 0.36 * s + 0.13 * swing,
        0,
        s * 0.16,
      );
      elbow.rotation.x = -0.39 - 0.11 * breath;
    }
  }
  function dispose() {
    root.removeFromParent();
    shadow.geometry.dispose();
    shadow.material.dispose();
    for (const mat of local.values()) mat.dispose();
  }
  return { root, animate, dispose };
}

export function encounters(scene, random = Math.random) {
  const visited = new Set(),
    haunts = new Map();
  const light = new T.HemisphereLight(0xd6fff1, 0x464358, 1.13);
  const rim = new T.DirectionalLight(0xc8efff, 1.32);
  rim.position.set(-2, 4, 3);
  scene.add(light, rim);
  let quiet = 0;
  function reset() {
    for (const h of haunts.values()) if (h.model) h.model.dispose();
    visited.clear();
    haunts.clear();
    quiet = 0;
  }
  function update(p, world, t, dt) {
    const a = Math.round(p.x / size),
      b = Math.round(p.z / size),
      key = a + "," + b;
    if (!visited.has(key)) {
      visited.add(key);
      // The fourth distinct room is occupied. Later encounters have a safe room between them.
      if (
        visited.size === 4 ||
        (visited.size > 4 && quiet >= 1 && (quiet >= 4 || random() < 0.32))
      ) {
        haunts.set(key, { x: a * size, z: b * size, stride: 0, born: t });
        quiet = 0;
      } else quiet++;
    }
    let threat = null;
    for (const [id, h] of haunts) {
      const dx = p.x - h.x,
        dz = p.z - h.z,
        d = Math.hypot(dx, dz);
      if (d > 16) {
        if (h.model) {
          h.model.dispose();
          h.model = null;
        }
        continue;
      }
      if (!h.model) {
        h.model = technician();
        scene.add(h.model.root);
      }
      const { root, animate } = h.model;
      const age = t - h.born;
      const clear = d < 5.3 && world.clearPath(h.x, h.z, p.x, p.z);
      if (clear && d <= 0.59) return { dead: true, threat };
      const active = id === key && clear;
      if (active) {
        threat = { dist: d, dx: -dx, dz: -dz };

        if (age > 0.85) {
          const step = Math.min(
            d - 0.55,
            dt * (1.22 + 0.3 * Math.sin(h.stride)),
          );
          h.x += (step * dx) / d;
          h.z += (step * dz) / d;
          h.stride += step * 5;
        }
      }
      root.position.set(h.x, 0, h.z);
      root.rotation.y = Math.atan2(dx, dz);
      animate(t, h.stride, active && age > 0.85, age);
      if (active && Math.hypot(p.x - h.x, p.z - h.z) <= 0.59)
        return { dead: true, threat };
    }
    return { dead: false, threat };
  }
  return { update, reset };
}
