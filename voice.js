// Each syllable sweeps between two vowel resonances.
const vowels = [
  [320, 1930],
  [470, 920],
  [690, 1260],
  [370, 710],
  [520, 1570],
];
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
function syllable(ctx, bus, start, duration, pitch, turn, vowel, pan) {
  const end = start + duration;
  const amp = ctx.createGain(),
    stereo = ctx.createStereoPanner();
  stereo.pan.value = pan;
  amp.connect(stereo).connect(bus);
  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(0.12, start + 0.024);
  amp.gain.exponentialRampToValueAtTime(0.055, end - 0.035);
  amp.gain.linearRampToValueAtTime(0, end);
  for (const [type, ratio] of [
    ["triangle", 1],
    ["sine", 2.01],
  ]) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(pitch * ratio * 0.92, start);
    osc.frequency.exponentialRampToValueAtTime(
      pitch * ratio,
      start + duration * 0.35,
    );
    osc.frequency.exponentialRampToValueAtTime(pitch * ratio * turn, end);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = type === "triangle" ? 1.3 : 2;
    const center = vowel[type === "triangle" ? 0 : 1];
    filter.frequency.setValueAtTime(center, start);
    filter.frequency.exponentialRampToValueAtTime(
      center * (0.76 + Math.random() * 0.62),
      end,
    );
    osc.connect(filter).connect(amp);
    osc.start(start);
    osc.stop(end + 0.01);
  }
}
const between = (min, max) => min + Math.random() * (max - min);
const count = (min, max) => Math.floor(between(min, max + 1));

// Give a long statement room to breathe, then favour a short acknowledgement.
function phraseLength(previous) {
  if (previous >= 8 && Math.random() < 0.5) return count(1, 3);
  if (previous > 0 && previous <= 2 && Math.random() < 0.5) return count(6, 12);
  const roll = Math.random();
  if (roll < 0.18) return count(1, 2);
  if (roll < 0.56) return count(3, 6);
  if (roll < 0.88) return count(7, 11);
  return count(12, 17);
}

const lastOpening = new WeakMap();
export function exchange(ctx, bus, start) {
  const base = between(185, 267);
  const lowFirst = Math.random() < 0.35;
  const turns = pick([1, 2, 2, 2, 3]);
  let time = start,
    previous = [];
  for (let turn = 0; turn < turns; turn++) {
    const low = turn % 2 === 0 ? lowFirst : !lowFirst;
    let length = phraseLength(previous.length);
    if (!turn) {
      if (length === lastOpening.get(ctx))
        length = length < 6 ? count(7, 11) : count(2, 5);
      lastOpening.set(ctx, length);
    }
    const echo = Math.min(count(1, 3), previous.length, length);
    const pace = between(0.84, 1.16);
    const rising = Math.random() < (turn === 0 ? 0.68 : 0.24);
    const line = [];
    let pitch = pick([0, 3, 5, 7]),
      groupEnd = Math.random() < 0.24 ? length : count(3, 9);
    if (turn) time += length <= 2 ? between(0.14, 0.4) : between(0.26, 0.9);
    for (let i = 0; i < length; i++) {
      const last = i === length - 1;
      const breath = i + 1 === groupEnd && length - i > 2;
      // Echo a few accents from the other speaker, then wander within one octave.
      const note = i < echo ? previous[i] : { pitch, vowel: pick(vowels) };
      line.push(note);
      pitch = Math.max(
        -2,
        Math.min(10, note.pitch + pick([-4, -2, -1, 0, 2, 3, 5])),
      );
      const duration =
        pace *
        (last
          ? between(0.21, 0.38)
          : breath
            ? between(0.15, 0.23)
            : between(0.105, 0.19));
      const hz = base * (low ? 0.78 : 1) * 2 ** (note.pitch / 12);
      const glide = last
        ? rising
          ? between(1.12, 1.31)
          : between(0.73, 0.92)
        : between(0.91, 1.17);
      syllable(
        ctx,
        bus,
        time,
        duration,
        hz,
        glide,
        note.vowel,
        low ? 0.28 : -0.28,
      );
      time += duration;
      if (breath) {
        time += between(0.1, 0.24);
        groupEnd += count(3, 7);
      } else if (!last) time += between(0.008, 0.06);
    }
    previous = line;
  }
  return time;
}
export function installVoice(btn) {
  let ctx,
    timer,
    enabled = false;
  function stop() {
    clearTimeout(timer);
    const previous = ctx;
    ctx = null;
    if (previous) {
      previous.out.gain.setTargetAtTime(0, previous.currentTime, 0.012);
      setTimeout(() => previous.close(), 90);
    }
  }
  async function start() {
    if (!enabled || document.hidden || ctx) return;
    try {
      const audio = (ctx = new AudioContext());
      audio.out = audio.createGain();
      audio.out.gain.value = 1.45;
      audio.out.connect(audio.destination);
      await audio.resume();
      function call() {
        if (ctx !== audio) return;
        const end = exchange(audio, audio.out, audio.currentTime + 0.035);
        timer = setTimeout(
          call,
          (end - audio.currentTime + between(1.2, 3.8)) * 1000,
        );
      }
      call();
    } catch {
      enabled = false;
      stop();
      btn.setAttribute("aria-pressed", "false");
      btn.title = "Audio unavailable";
    }
  }
  btn.onclick = () => {
    enabled = !enabled;
    btn.setAttribute("aria-pressed", String(enabled));
    btn.title = enabled ? "Mute silicon voices" : "Hear silicon voices";
    if (enabled) start();
    else stop();
  };
  document.addEventListener("visibilitychange", () =>
    document.hidden ? stop() : start(),
  );
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", start);
}
