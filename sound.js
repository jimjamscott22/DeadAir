export function ambience() {
  const ctx = new AudioContext(),
    master = ctx.createGain();
  master.connect(ctx.destination);
  master.gain.value = 0;
  const tape = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const data = tape.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function layer(hz, level, noise = false) {
    const src = noise ? ctx.createBufferSource() : ctx.createOscillator();
    const filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    if (noise) {
      src.buffer = tape;
      src.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = hz;
      filter.Q.value = 0.8;
    } else {
      src.frequency.value = hz;
      filter.frequency.value = 5000;
    }
    gain.gain.value = level;
    src.connect(filter).connect(gain).connect(pan).connect(master);
    src.start();
    return { gain: gain.gain, pan: pan.pan, src };
  }
  layer(130, 0.33, true);
  layer(59.9, 0.044);
  layer(60.16, 0.024);
  const fan = layer(670, 0, true),
    motor = layer(174, 0),
    lamp = layer(120, 0),
    buzz = layer(2450, 0, true);
  const drive = layer(1480, 0, true),
    step = layer(98, 0, true);
  const rasp = layer(360, 0, true),
    growl = layer(78, 0, true);
  let tick = 0;
  function set(param, val) {
    param.setTargetAtTime(val, ctx.currentTime, 0.08);
  }
  function pulse(param, val, decay) {
    param.cancelScheduledValues(ctx.currentTime);
    param.setValueAtTime(val, ctx.currentTime);
    param.exponentialRampToValueAtTime(0.00001, ctx.currentTime + decay);
  }
  function update(world, p, yaw, t, foot, threat) {
    const rack = world.nearest(p, "fans"),
      light = world.nearest(p, "lights");
    const f = 1 / (1 + rack.dist * rack.dist * 0.28),
      l = 1 / (1 + light.dist * light.dist * 0.65);
    function pan(s) {
      return (s.dx * Math.cos(yaw) - s.dz * Math.sin(yaw)) / (s.dist + 0.3);
    }
    for (const a of [motor, fan, drive]) set(a.pan, pan(rack));
    set(fan.gain, 0.44 * f);
    set(motor.gain, 0.045 * f);
    set(motor.src.frequency, 174 + 2 * Math.sin(t));
    set(lamp.pan, pan(light));
    set(lamp.gain, 0.027 * l);
    set(buzz.gain, 0.029 * l);
    const breath = threat
      ? (1 + 0.5 * Math.sin(4 * t)) / (1 + 0.45 * threat.dist)
      : 0;
    set(rasp.gain, 0.42 * breath);
    set(growl.gain, 1.1 * breath);
    if (threat) for (const voice of [growl, rasp]) set(voice.pan, pan(threat));
    if (t > tick) {
      pulse(drive.gain, 0.25 * f, 0.054);
      tick = t + (Math.random() < 0.7 ? 0.065 : Math.random() * 2);
    }
    if (foot) pulse(step.gain, 1, 0.32);
  }
  return {
    update,
    enable(on) {
      if (!on) {
        tick = 0;
        set(rasp.gain, 0);
        set(growl.gain, 0);
      }
      ctx.resume().catch(() => {});
      set(master.gain, on ? 0.78 : 0);
    },
  };
}
