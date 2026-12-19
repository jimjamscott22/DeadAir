import * as T from "three";
const cube = new T.BoxGeometry().toNonIndexed();
export const size = 12;
function hash(x, z, s = 0) {
  let n =
    Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801) ^ Math.imul(s, 121463);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
// Every room has an edge toward the origin. Both sides independently agree on each edge.
function parent(x, z) {
  if (x && (!z || hash(x, z, 42) < 0.5)) return [x - Math.sign(x), z];
  return [x, z - Math.sign(z)];
}
export function open(x, z, dx, dz) {
  const a = x + dx,
    b = z + dz,
    [px, pz] = parent(x, z),
    [qx, qz] = parent(a, b);
  return (
    (px === a && pz === b) ||
    (qx === x && qz === z) ||
    hash(x + a, z + b, 31) < 0.28
  );
}
const vertexShader = `
attribute float kind;
varying vec3 pos,norm;
varying vec2 v;
flat out float k;
void main(){
 pos=position; norm=normal; v=uv; k=kind;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`;
const fragmentShader = `
uniform sampler2D atlas;
uniform float t,seed,lamps[9];
uniform vec2 origin;
varying vec3 pos,norm;
varying vec2 v;
flat in float k;
float rand(vec2 x){return fract(sin(dot(x,vec2(17.37,63.43)))*4375.24);}
void main(){
 float d=distance(cameraPosition,pos);
 vec2 r=mod(pos.xz+6.,4.)-2.;
 vec2 id=clamp(floor((pos.xz-origin+6.)/4.),0.,2.);
 float power=lamps[int(id.x)*3+int(id.y)];
 vec3 tint=mix(vec3(.32,1.,.79),vec3(.47,.76,1.),step(.65,seed));
 if(seed>.89)tint=vec3(1.,.79,.48);
 vec3 light=vec3(.099,.15,.17)+tint*power*(.24+.77*exp(-.59*dot(r,r)));
 vec3 col=vec3(.17);
 vec2 u=fract(v)*.493+.003;
 if(k==1.){col=texture2D(atlas,u+.5).rgb*.77;
 vec3 dir=normalize(pos-cameraPosition);
 vec2 reflection=mod(pos.xz+dir.xz*3.4/max(.05,-dir.y)+6.,4.)-2.;
 col+=tint*.48*power*exp(-dot(reflection*vec2(1.,2.),reflection*vec2(1.,2.))*3.)*max(0.,1.+dir.y);
 }
 if(k==2.)col=texture2D(atlas,u).rgb*.72;
 if(k==3.)col=texture2D(atlas,u+vec2(.5,0)).rgb*.87;
 if(k==4.)col=vec3(.08,.096,.11);
 if(k==5.)col=vec3(.46,.45,.41);
 if(k==6.)col=vec3(.26,.29,.31);
 if(k==7.)col=vec3(.04,.05,.06);
 if(k==8.)col=vec3(.065,.16,.15);
 if(k==9. && abs(norm.x)>.9)col=texture2D(atlas,u+vec2(0,.5)).rgb*1.7;
 col*=light*(.74+.26*abs(norm.y)+.17*norm.x);
 if(k==9. && abs(norm.x)>.9){
 vec2 cell=v*vec2(32.,18.);
 vec2 row=floor(cell)+floor(pos.x)*7.+floor(pos.z)*21.;
 float pick=rand(row);
 if(mod(floor(cell.x),16.)>10. && pick>.52){
 vec2 delta=fract(cell)-.5;
 float blink=step(.23,rand(row+floor(t*4.)));
 vec3 led=pick>.93?vec3(1.,.06,.02):pick>.8?vec3(.05,.57,1.):vec3(.04,1.,.44);
 col+=led*(.18+.96*blink)*exp(-dot(delta*vec2(3.,6.),delta*vec2(3.,6.)));
 }}
 if(k==10.)col=vec3(.125)+power*tint*(1.49+.12*cos(v.y*35.));
 if(k==2.)col+=power*tint*.5*exp(-dot(r,r)*2.);
 if(k!=1.)col*=.52+.48*smoothstep(0.,.46,pos.y);
 col=mix(col,vec3(.032,.105,.108),smoothstep(3.,18.,d));
 gl_FragColor=vec4(col,1.);
}`;
export function room(x, z, texture, clock) {
  const X = x * size,
    Z = z * size,
    seed = x || z ? hash(x, z, 5) : 0,
    walls = [],
    fans = [],
    lights = [];
  let seq = 100;
  const random = () => hash(x, z, seq++);
  const vertices = [],
    normals = [],
    uvs = [],
    kinds = [];
  function add(g, k, a = 0, b = 0, c = 0, w = 1, h = 1, l = 1, repeat = 1) {
    const { position: p, normal: n, uv: u } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      vertices.push(
        X + a + p.getX(i) * w,
        b + p.getY(i) * h,
        Z + c + p.getZ(i) * l,
      );
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      uvs.push(u.getX(i) * repeat, u.getY(i) * repeat);
      kinds.push(k);
    }
  }
  function box(k, a, b, c, w, h, l, solid = false, repeat = 1) {
    add(cube, k, a, b, c, w, h, l, repeat);
    if (solid) walls.push([X + a, Z + c, w / 2 + 0.24, l / 2 + 0.24]);
  }
  function cable(points, radius = 0.024) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    const tube = new T.TubeGeometry(curve, 24, radius, 5, false);
    add(tube.toNonIndexed(), 7);
  }
  box(1, 0, -0.06, 0, 12, 0.12, 12, false, 4);
  box(2, 0, 3.46, 0, 12, 0.12, 12, false, 4);
  for (const sign of [-1, 1]) {
    for (const horizontal of [true, false]) {
      const gap = horizontal ? open(x, z, 0, sign) : open(x, z, sign, 0);
      const width = gap ? 4.75 : 12;
      for (const offset of gap ? [-3.625, 3.625] : [0]) {
        const a = horizontal ? offset : sign * 5.94,
          c = horizontal ? sign * 5.94 : offset;
        box(
          3,
          a,
          1.7,
          c,
          horizontal ? width : 0.12,
          3.4,
          horizontal ? 0.12 : width,
          true,
        );
        box(
          4,
          a,
          0.085,
          c,
          horizontal ? width : 0.17,
          0.17,
          horizontal ? 0.17 : width,
        );
      }
      if (gap)
        box(
          6,
          horizontal ? 0 : sign * 5.94,
          3.02,
          horizontal ? sign * 5.94 : 0,
          horizontal ? 2.5 : 0.12,
          0.76,
          horizontal ? 0.12 : 2.5,
        );
    }
  }
  for (const a of [-4, 0, 4])
    for (const c of [-4, 0, 4]) {
      box(4, a, 3.36, c, 1.43, 0.08, 0.57);
      box(10, a, 3.31, c, 1.32, 0.035, 0.46);
      lights.push([X + a, Z + c]);
    }
  function bank(a, c, count) {
    for (let i = 0; i < count; i++) {
      const zz = c + 1.5 * i;
      box(9, a, 1.22, zz, 0.96, 2.44, 1.49, true);
      box(4, a, 0.055, zz, 1, 0.11, 1.5);
      box(6, a, 2.45, zz, 1, 0.05, 1.5);
      fans.push([X + a, Z + zz]);
    }
    const len = count * 1.5,
      mid = c + (count - 1) * 0.75;
    for (let side of [-1, 1])
      box(4, a + side * 0.24, 2.96, mid, 0.06, 0.14, len);
    for (let i = 0; i < count * 3; i++)
      box(4, a, 2.92, c - 0.6 + i * 0.5, 0.5, 0.04, 0.055);
    for (let side of [-1, 1]) {
      box(4, a, 3.17, mid + side * (len / 2 - 0.2), 0.035, 0.48, 0.035);
      cable(
        [
          [a, 3, mid],
          [a + 0.1, 2.67, mid + side * 0.21],
          [a, 2.4, mid + side * 0.37],
        ],
        0.05,
      );
    }
    const s = Math.sign(a);
    cable([
      [a, 0.05, c],
      [a - s * 0.85, 0.034, c + 0.26],
      [a - s * 1.1, 0.034, c - 0.54],
      [a - s * 0.53, 0.034, c - 0.7],
      [a - s * 0.6, 0.034, c + 0.83],
      [a, 0.06, c + 1],
    ]);
  }
  function desk(a, c) {
    box(5, a, 0.79, c, 2, 0.08, 0.88, true);
    for (const s of [-1, 1]) box(6, a + s * 0.86, 0.38, c, 0.16, 0.76, 0.78);
    box(5, a, 1.11, c - 0.1, 0.69, 0.57, 0.5);
    box(7, a, 1.13, c + 0.16, 0.58, 0.42, 0.03);
    box(5, a, 0.85, c + 0.33, 0.56, 0.04, 0.18);
    box(8, a + 0.32, 0.5, c + 1.05, 0.51, 0.11, 0.5, true);
    box(8, a + 0.32, 0.79, c + 1.28, 0.51, 0.6, 0.09);
    box(4, a + 0.32, 0.23, c + 1.05, 0.09, 0.46, 0.09);
    for (const s of [-1, 1])
      box(4, a + 0.32, 0.06, c + 1.05, 0.32 + s * 0.26, 0.08, 0.32 - s * 0.26);
    cable([
      [a, 1, c - 0.3],
      [a, 0.7, c - 0.62],
      [a + 0.13, 0.05, c - 0.75],
      [a + 0.84, 0.03, c - 0.81],
      [a + 1.6, 0.03, c - 0.1],
    ]);
  }
  if (seed < 0.51) {
    for (let s of [-1, 1]) {
      bank(s * 1.92, -3.75, 6);
      if (random() > 0.35) bank(s * 4.4, -3, 5);
    }
  } else if (seed < 0.72) {
    for (let a of [-3, 2.8])
      for (let c of [-3.6, 1.8]) if (random() > 0.21) desk(a, c);
  } else if (seed < 0.91) {
    for (let s of [-1, 1]) {
      box(3, s * 2.15, 1.7, s * 1.37, 0.32, 3.4, 8.65, true);
      bank(4 * s, -2.25, 4);
    }
  } else {
    for (let s of [-1, 1]) box(3, 3 * s, 1.7, -2, 0.7, 3.4, 0.7, true);
  }
  const geo = new T.BufferGeometry();
  for (const [name, data, n] of [
    ["position", vertices, 3],
    ["normal", normals, 3],
    ["uv", uvs, 2],
    ["kind", kinds, 1],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, n));
  const lamps = new Float32Array(9);
  function illuminate(p, t) {
    for (let i = 0; i < 9; i++) {
      const [a, c] = lights[i],
        f = hash(x, z, 800 + i);
      let power = 1;
      if (seed || a !== 0) {
        if (f < 0.23) power = 0;
        else if (f < 0.44)
          power = T.MathUtils.smoothstep(
            8 - Math.hypot(p.x - a, p.z - c),
            0,
            1.6,
          );
        else if (f < 0.58 && Math.sin(t * 2 + f * 30) > 0.65)
          power = hash(i, Math.floor(t * 15), 74) > 0.58 ? 1 : 0.08;
      }
      lamps[i] = power;
      lights[i][2] = power;
    }
  }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        lamps: { value: lamps },
        origin: { value: new T.Vector2(X, Z) },
        atlas: { value: texture },
        seed: { value: seed },
        t: clock,
      },
    }),
  );
  return { mesh, walls, fans, lights, illuminate };
}
export function maze(scene, atlas) {
  const texture = new T.Texture(atlas);
  texture.needsUpdate = true;
  const rooms = new Map(),
    clock = { value: 0 };
  let last = "";
  function update(p, t) {
    clock.value = t;
    const a = Math.round(p.x / size),
      b = Math.round(p.z / size);
    if (last === a + "," + b) {
      for (const r of rooms.values()) r.illuminate(p, t);
      return;
    }
    last = a + "," + b;
    const keep = new Set();
    for (let x = a - 1; x <= a + 1; x++)
      for (let z = b - 1; z <= b + 1; z++) {
        const key = x + "," + z;
        keep.add(key);
        if (!rooms.has(key)) {
          const next = room(x, z, texture, clock);
          rooms.set(key, next);
          scene.add(next.mesh);
          next.illuminate(p, t);
        }
      }
    for (const [key, { mesh }] of rooms)
      if (!keep.has(key)) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
        rooms.delete(key);
      }
  }
  function blocked(x, z) {
    for (const r of rooms.values())
      for (const [a, b, w, l] of r.walls)
        if (Math.abs(x - a) < w && Math.abs(z - b) < l) return true;
    return false;
  }
  function nearest(p, type) {
    let dist = 12,
      dx = 0,
      dz = 0;
    for (const r of rooms.values())
      for (const [x, z, power = 1] of r[type]) {
        const d = Math.hypot(x - p.x, z - p.z) / power;
        if (d < dist) {
          dist = d;
          dx = x - p.x;
          dz = z - p.z;
        }
      }
    return { dist, dx, dz };
  }
  // The same expanded collision boxes protect players from attacks through furniture.
  function clearPath(x, z, toX, toZ) {
    const steps = Math.ceil(Math.hypot(toX - x, toZ - z) / 0.08);
    for (let i = 1; i < steps; i++) {
      if (blocked(x + ((toX - x) * i) / steps, z + ((toZ - z) * i) / steps))
        return false;
    }
    return true;
  }
  return { update, blocked, nearest, clearPath };
}
