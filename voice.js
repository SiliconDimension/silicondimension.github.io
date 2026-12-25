// A short call and a lower, related reply. Each syllable sweeps between
// two vowel resonances while its fundamental follows the phrase contour.
const vowels = [
  [320, 1930],
  [470, 920],
  [690, 1260],
  [370, 710],
  [520, 1570],
];
const motifs = [
  [0, 3, 7, 5],
  [7, 5, 2, 0],
  [0, 7, 10, 7, 3],
  [5, 3, 0],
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
export function exchange(ctx, bus, start) {
  const motif = pick(motifs),
    base = 185 + Math.random() * 82;
  const sounds = motif.map(() => pick(vowels));
  let time = start;
  for (const reply of [false, true]) {
    const notes = reply ? [...motif.slice(0, 2), pick([2, 5, 7]), 0] : motif;
    notes.forEach((note, i) => {
      const last = i === notes.length - 1;
      const duration = (last ? 0.29 : 0.115) + Math.random() * 0.088;
      const hz = base * (reply ? 0.78 : 1) * 2 ** (note / 12);
      syllable(
        ctx,
        bus,
        time,
        duration,
        hz,
        last ? (reply ? 0.78 : 1.26) : pick([0.93, 1.12, 1.22]),
        sounds[i % sounds.length],
        reply ? 0.28 : -0.28,
      );
      time += duration + 0.016 + Math.random() * 0.066;
    });
    time += 0.32 + Math.random() * 0.46;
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
          (end - audio.currentTime + 1 + Math.random() * 3) * 1000,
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
