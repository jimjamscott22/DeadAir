import { encounters } from "./creatures.js";
import * as T from "three";
import { maze } from "./maze";
import { ambience } from "./sound";
const $ = (id) => document.getElementById(id);
const body = document.body,
  canvas = $("world"),
  noise = $("noise").getContext("2d"),
  grain = noise.createImageData(740, 420);
const touch = matchMedia("(pointer:coarse)").matches,
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const camera = new T.PerspectiveCamera(69, 1, 0.035, 60),
  scene = new T.Scene(),
  p = camera.position;
p.set(0, 1.58, 3.9);
scene.background = new T.Color(0x081a1b);
const creatures = encounters(scene);
let renderer,
  world,
  audio,
  playing = false,
  muted = false,
  t = 0,
  yaw = 0,
  pitch = 0,
  walk = 0,
  last = 0,
  film = -1,
  drag,
  stick,
  jx = 0,
  jy = 0,
  hintTimer;
const keys = new Set();
function resize() {
  if (!renderer) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const ratio = Math.min(1, 1152 / innerWidth, 800 / innerHeight);
  renderer.setSize(innerWidth * ratio, innerHeight * ratio, false);
}
addEventListener("resize", resize);
$("hint").textContent = touch
  ? "Left thumb to move · Drag right to look"
  : "WASD to move · Mouse or arrows to look · Esc to pause";
function enter() {
  if (playing) return;
  if (!renderer) {
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: false });
    } catch {
      $("hint").textContent =
        "WebGL 2 is required. Enable hardware acceleration and reload.";
      body.classList.add("intro");
      return;
    }
    resize();
    world = maze(scene, $("atlas"));
    world.update(p, 0);
  }
  if (body.classList.contains("dead")) {
    creatures.reset();
    p.set(0, 1.58, 3.9);
    t = yaw = pitch = walk = 0;
    body.classList.remove("dead");
    $("pause").textContent = "PAUSED";
    $("rec").textContent = "REC";
  }
  playing = true;
  body.classList.remove("paused");
  body.classList.add("play", "intro");
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => body.classList.remove("intro"), 5200);
  if (!touch) canvas.requestPointerLock?.()?.catch(() => {});
  if (window.AudioContext) {
    audio ??= ambience();
    audio.enable(!muted);
  }
}
function pause() {
  if (!playing) return;
  playing = false;
  document.exitPointerLock?.();
  keys.clear();
  resetStick();
  drag = null;
  audio?.enable(false);
  body.classList.remove("play", "intro");
  body.classList.add("paused");
  $("start").querySelector("span").textContent = "RESUME";
}
$("start").onclick = enter;
$("stop").onclick = pause;
$("sound").onclick = () => {
  muted = !muted;
  body.classList.toggle("muted", muted);
  $("sound").ariaLabel = muted ? "Enable sound" : "Mute sound";
  audio?.enable(playing && !muted);
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("full").hidden = true;
    $("full").style.display = "none";
  }
};
if (!document.fullscreenEnabled) $("full").style.display = "none";
addEventListener("blur", pause);
document.addEventListener("pointerlockchange", () => {
  if (!document.pointerLockElement) pause();
});
document.addEventListener("pointerlockerror", () => {
  $("hint").textContent = "WASD to move · Drag to look · Esc to pause";
});
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (
    e.code === "Enter" &&
    !playing &&
    document.activeElement.tagName !== "BUTTON"
  )
    enter();
  if (e.code === "Escape" || e.code === "KeyP") pause();
  if (e.code === "KeyM") $("sound").click();
  if (playing) keys.add(e.code);
});
addEventListener("keyup", (e) => keys.delete(e.code));
function look(x, y) {
  yaw -= x;
  pitch = T.MathUtils.clamp(pitch - y, -1.48, 1.48);
}
document.addEventListener("mousemove", (e) => {
  if (playing && document.pointerLockElement)
    look(e.movementX * 0.002, e.movementY * 0.002);
});
function resetStick() {
  stick = null;
  jx = jy = 0;
  $("stick").firstChild.style.transform = "";
}
function joystick(e) {
  const r = $("stick").getBoundingClientRect(),
    x = e.clientX - r.left - 50,
    y = e.clientY - r.top - 50,
    s = Math.max(35, Math.hypot(x, y));
  jx = x / s;
  jy = y / s;
  $("stick").firstChild.style.transform =
    "translate(" + jx * 34 + "px," + jy * 34 + "px)";
}
canvas.onpointerdown = (e) => {
  if (!playing || document.pointerLockElement) return;
  canvas.setPointerCapture(e.pointerId);
  if (touch && e.clientX < innerWidth * 0.45) {
    stick = e.pointerId;
    joystick(e);
  } else drag = e;
};
canvas.onpointermove = (e) => {
  if (stick === e.pointerId) joystick(e);
  if (drag?.pointerId === e.pointerId) {
    look(
      (e.clientX - drag.clientX) * 0.005,
      (e.clientY - drag.clientY) * 0.005,
    );
    drag = e;
  }
};
canvas.onlostpointercapture = (e) => {
  if (stick === e.pointerId) resetStick();
  if (drag?.pointerId === e.pointerId) drag = null;
};
const key = (k) => Number(keys.has(k));
function advance(dt) {
  t += dt;
  look(
    (key("ArrowRight") - key("ArrowLeft")) * dt * 1.85,
    (key("ArrowDown") - key("ArrowUp")) * dt * 1.4,
  );
  const x = key("KeyD") - key("KeyA") + jx,
    z = key("KeyS") - key("KeyW") + jy;
  const speed =
    (dt * (keys.has("ShiftLeft") ? 3.75 : 2.24)) /
    Math.max(1, Math.hypot(x, z));
  const a = p.x,
    b = p.z;
  const nx = a + (x * Math.cos(yaw) + z * Math.sin(yaw)) * speed,
    nz = b + (z * Math.cos(yaw) - x * Math.sin(yaw)) * speed;
  if (!world.blocked(nx, b)) p.x = nx;
  if (!world.blocked(p.x, nz)) p.z = nz;
  const old = walk;
  walk += Math.hypot(p.x - a, p.z - b) * 3.66;
  p.y =
    1.58 +
    (reduced ? 0 : 0.023 * Math.sin(walk * 2) + 0.006 * Math.sin(t * 1.5));
  camera.rotation.set(pitch, yaw, 0, "YXZ");
  world.update(p, t);
  const { dead, threat } = creatures.update(p, world, t, dt);
  audio?.update(
    world,
    p,
    yaw,
    t,
    Math.floor(old / Math.PI) !== Math.floor(walk / Math.PI),
    threat,
  );
  $("time").textContent = [t / 3600, (t / 60) % 60, t % 60, (t % 1) * 30]
    .map((v) => String(Math.floor(v)).padStart(2, "0"))
    .join(":");
  renderer.render(scene, camera);
  if (dead) {
    pause();
    body.classList.add("dead");
    $("pause").textContent = "YOU DIED";
    $("rec").textContent = "STOP";
    $("start").querySelector("span").textContent = "RESTART";
  }
}
function frame(ms) {
  if (playing) advance(Math.min(0.08, (ms - last) / 1000));
  last = ms;
  if (ms - film > 70) {
    film = ms;
    const pixels = new Uint32Array(grain.data.buffer);
    for (let i = 0; i < pixels.length; i++)
      pixels[i] = Math.random() < 0.5 ? 0x09ffffff : 0x18000000;
    noise.putImageData(grain, 0, 0);
    if (playing && !reduced) {
      const shift = Math.random() < 0.023;
      canvas.style.transform = shift ? "translateX(3px)" : "";
      $("tracking").style.height = shift ? "7px" : "2px";
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
