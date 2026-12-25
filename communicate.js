// Local, deterministic signal transformations. Raw messages, paths and audio stay in this view.
const modes = ["Symbols", "Patterns", "Waves"];
const colors = ["#ceadff", "#87b6ff", "#55efdd"];
const tau = 2 * Math.PI;
const charts = ["sine", "triangle", "square", "sawtooth"];
function wave(type, t) {
  const f = t - Math.floor(t);
  if (type === "triangle") return 1 - 4 * Math.abs(f - 0.5);
  if (type === "square") return f < 0.5 ? 1 : -1;
  if (type === "sawtooth") return f * 2 - 1;
  return Math.sin(t * tau);
}

export function mountConsole(root, person, onResult) {
  const lab = document.createElement("div");
  lab.className = "communicate";
  const buttons = modes
    .map((kind, i) => `<button type="button" data-mode="${i}">${kind}</button>`)
    .join("");
  function dial(key, name, min, max, val, unit) {
    return `<label>${name}<output></output><input type="range" data-key="${key}" min="${min}" max="${max}" value="${val}" data-unit="${unit}"></label>`;
  }
  lab.innerHTML = `
    <h3>Signal console</h3>
    <p class="comm-hint">Local simulation · Change a signal to preview how this mind transforms it. Send it to shape its memory.</p>
    <div class="comm-row" role="group" aria-label="Signal type">${buttons}</div>
    <div data-tab>
      <label>Message · up to 80 characters<input data-text value="Hello, universe" maxlength="80" autocomplete="off" spellcheck="false"></label>
      <div class="comm-code">UTF-8 / HEX <code dir="ltr"></code></div>
    </div>
    <div data-tab hidden>
      <p class="comm-hint">Sketch on the grid. A repeated motif grows from your strokes.</p>
      <canvas width="600" height="222" data-sketch aria-label="Sketch a shape or use a preset below"></canvas>
      <div class="comm-row">
        <button type="button" data-shape="3">Triangle</button>
        <button type="button" data-shape="5">Star</button>
        <button type="button" data-shape="6">Hexagon</button>
        <button type="button" data-shape="0">Clear</button>
      </div>
    </div>
    <div data-tab hidden>
      <label>Waveform<select>${charts.map((s) => `<option value="${s}">${s[0].toUpperCase() + s.slice(1)}</option>`).join("")}</select></label>
      ${dial("hz", "Frequency", 60, 1200, 330, " Hz")}
      ${dial("amp", "Amplitude", 0, 100, 55, "%")}
      ${dial("phase", "Phase", 0, 360, 45, "°")}
      <div class="comm-row">
        <button type="button" data-listen>▷ Play harmonics</button>
        <button type="button" data-mic>Analyze mic · 2s</button>
      </div>
      <p class="comm-hint" data-sound role="status">Optional microphone · Uses the strongest frequency in 60–1200 Hz. Audio is never stored or uploaded.</p>
    </div>
    <div class="comm-caption"></div>
    <canvas width="720" height="300" data-echo role="img" aria-label="Signal response"></canvas>
    <p class="comm-reply" dir="auto"></p>
    <button type="button" data-send>Send signal ↗</button>
    <div role="status" class="comm-status"></div>`;
  root.append(lab);
  const $ = (s) => lab.querySelector(s);
  const sketch = $("[data-sketch]"),
    echo = $("[data-echo]"),
    send = $("[data-send]");
  const input = $("[data-text]"),
    mic = $("[data-mic]"),
    listen = $("[data-listen]"),
    sound = $("[data-sound]");
  const knobs = Array.from(lab.querySelectorAll("input[type=range]"));
  const params = () => knobs.map((k) => Number(k.value));
  let fingerprint =
    (person.memory || 0) +
    person.seed +
    person.h * 19 +
    person.f * 11 +
    person.dominant * 5;
  let colorshift = fingerprint % 360;
  let index = 0,
    paths = [],
    drawing = null,
    result;
  const ctx = echo.getContext("2d");
  const ink = sketch.getContext("2d");
  function trace(c, points, color, width = 2) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.stroke();
  }
  function preset(n) {
    paths = [];
    if (n)
      paths.push(
        Array.from({ length: n + 1 }, (_, i) => {
          const a = (tau * (n === 5 ? 2 : 1) * i) / n;
          return [300 + 95 * Math.sin(a), 111 - 95 * Math.cos(a)];
        }),
      );
  }
  function symbols() {
    const bytes = new TextEncoder().encode(input.value);
    const chars =
      typeof Intl.Segmenter === "function"
        ? Array.from(
            new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
              input.value,
            ),
            (s) => s.segment,
          )
        : Array.from(input.value);
    $("code").textContent = Array.from(bytes, (v) =>
      v.toString(16).padStart(2, "0"),
    )
      .join(" ")
      .toUpperCase();
    if (!bytes.length) return "Enter a message to encode.";
    const stride = 2 + ((fingerprint + person.weights[0]) % 6);
    const rows = Array.from({ length: stride }, () => []);
    chars.forEach((ch, i) => rows[i % stride].push(ch));
    const woven = rows.flat().join("");
    const bits = Array.from(bytes, (v) => v.toString(2).padStart(8, "0")).join(
      "",
    );
    const cols = Math.max(32, Math.ceil(Math.sqrt(bits.length * 2.4)));
    const step = Math.min(660 / cols, 246 / Math.ceil(bits.length / cols));
    const top = 150 - (step * Math.ceil(bits.length / cols)) / 2;
    for (let i = 0; i < bits.length; i++) {
      const x = 360 - (step * cols) / 2 + (i % cols) * step;
      const y = top + Math.floor(i / cols) * step;
      ctx.fillStyle =
        bits[i] === "1" ? `hsl(${240 + (i % stride) * 12} 92% 77%)` : "#233254";
      ctx.fillRect(x, y, step * 0.76, step * 0.76);
    }
    return `Read every ${stride} characters, then weave the groups · ${woven}`;
  }
  function pattern() {
    ink.clearRect(0, 0, 600, 222);
    paths.forEach((stroke) => trace(ink, stroke, "#91dfff", 4));
    if (!paths.length) return "Draw a line or pick a shape.";
    const arms = 3 + ((fingerprint + person.weights[1]) % 7);
    const depth = 2 + Math.floor(person.weights[1] / 30);
    const all = paths.flat(),
      xs = all.map((p) => p[0]),
      ys = all.map((p) => p[1]);
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2,
      cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    const r = Math.max(10, ...all.map(([x, y]) => Math.hypot(x - cx, y - cy)));
    ctx.save();
    ctx.translate(360, 150);
    for (let j = 0; j < depth; j++) {
      for (let i = 0; i < arms; i++) {
        ctx.save();
        ctx.rotate((i * tau) / arms + j * (0.23 + (fingerprint % 6) / 20));
        for (const stroke of paths)
          trace(
            ctx,
            stroke.map(([x, y]) => [
              72 + (65 * (x - cx)) / r,
              (65 * (y - cy)) / r,
            ]),
            `hsl(${195 + j * 18} 98% 72% / .76)`,
            2 + j,
          );
        ctx.restore();
      }
      ctx.scale(0.57, 0.57);
    }
    ctx.restore();
    return `${arms}-fold symmetry · ${depth} nested copies · ${paths.length} strokes`;
  }
  let harmonic = 2 + ((fingerprint + person.weights[2]) % 4);
  const overtone = 0.15 + person.weights[2] * 0.003;
  function sample(t) {
    const [hz, amp, phase] = settings;
    return (
      ((amp / 100) *
        (wave(kind, t * hz + phase / 360) +
          overtone * Math.sin(tau * (t * hz * harmonic + colorshift / 360)))) /
      (1 + overtone)
    );
  }
  let settings, kind;
  function waves() {
    settings = params();
    kind = $("select").value;
    const [hz, amp, phase] = settings;
    for (const sign of [-1, 1]) {
      const points = Array.from({ length: 720 }, (_, x) => {
        const t = (x / 720) * 0.012;
        return [
          x,
          150 -
            125 *
              (sign === 1
                ? sample(t)
                : (amp / 100) * wave(kind, t * hz + phase / 360)),
        ];
      });
      trace(
        ctx,
        points,
        sign === 1 ? "#68ffe6" : "#536dae",
        sign === 1 ? 3 : 2,
      );
    }
    return `Blue · input   /   Mint · response with a ${hz * harmonic} Hz harmonic (${harmonic}×)`;
  }
  function refresh() {
    for (const k of knobs)
      k.previousElementSibling.value = k.value + k.dataset.unit;
    ctx.clearRect(0, 0, 720, 300);
    const text = [symbols, pattern, waves][index]();
    $(".comm-reply").textContent = text;
    $(".comm-caption").textContent =
      person.name +
      " / " +
      ["Bit field", "Fractal echo", "12 ms waveform"][index];
    const raw = [
      input.value,
      JSON.stringify(paths),
      JSON.stringify([settings, kind]),
    ][index];
    // Quantized token for the simulation. Never emit text or stroke coordinates.
    let token = fingerprint + person.weights[index] + (person.memory || 0);
    for (let i = 0; i < raw.length; i++)
      token = (token * 31 + raw.charCodeAt(i)) % 65521;
    result = {
      kind: modes[index],
      signature: 1 + token,
      description: [
        "A coded message returned as an interlaced sequence.",
        "A geometric motif unfolded into a fractal.",
        "An incoming wave gained a new harmonic.",
      ][index],
    };
    send.disabled =
      (index === 0 && !input.value.trim()) || (index === 1 && !paths.length);
    $(".comm-status").textContent = "";
  }
  function change(i) {
    stopAudio();
    drawing = null;
    index = i;
    lab.style.setProperty("--comm", colors[i]);
    lab
      .querySelectorAll("[data-tab]")
      .forEach((el, n) => (el.hidden = n !== i));
    lab
      .querySelectorAll("[data-mode]")
      .forEach((el, n) => el.setAttribute("aria-pressed", String(n === i)));
    refresh();
  }
  function point(e) {
    const box = sketch.getBoundingClientRect();
    return [
      Math.round(
        600 * Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)),
      ),
      Math.round(
        222 * Math.max(0, Math.min(1, (e.clientY - box.top) / box.height)),
      ),
    ];
  }
  let first = true;
  sketch.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    if (first) paths = [];
    first = false;
    sketch.setPointerCapture(e.pointerId);
    drawing = [point(e), point(e)];
    if (paths.length >= 24) paths.shift();
    paths.push(drawing);
    refresh();
  };
  sketch.onpointermove = (e) => {
    if (!drawing || !e.isPrimary || drawing.length >= 256) return;
    const p = point(e),
      last = drawing[drawing.length - 1];
    if (Math.hypot(last[0] - p[0], last[1] - p[1]) < 3) return;
    drawing.push(p);
    refresh();
  };
  sketch.onlostpointercapture = () => (drawing = null);

  let audio,
    stream,
    timeout,
    interval,
    session = 0;
  const privacy = sound.textContent;
  function stopAudio() {
    session++;
    clearTimeout(timeout);
    clearInterval(interval);
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    audio?.close().catch(() => {});
    audio = null;
    mic.textContent = "Analyze mic · 2s";
    listen.textContent = "▷ Play harmonics";
    sound.textContent = privacy;
  }
  async function startAudio(record) {
    const busy = !!audio;
    stopAudio();
    if (busy) return;
    const active = session;
    try {
      const ac = (audio = new AudioContext());
      if (record) {
        mic.textContent = "Stop mic";
        sound.textContent =
          "Waiting for permission · local frequency analysis only.";
        const incoming = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        if (active !== session || document.hidden) {
          incoming.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = incoming;
        timeout = setTimeout(() => {
          stopAudio();
          sound.textContent =
            "Mic off · " +
            (bestHz ? "Peak applied to frequency." : "No clear tone detected.");
        }, 2000);
        sound.textContent =
          "Listening locally · microphone turns off in two seconds.";
        const analyzer = ac.createAnalyser();
        analyzer.fftSize = 4096;
        ac.createMediaStreamSource(stream).connect(analyzer);
        let bestHz = 0,
          peak = -65;
        const bins = new Float32Array(analyzer.frequencyBinCount);
        const step = ac.sampleRate / analyzer.fftSize;
        interval = setInterval(() => {
          analyzer.getFloatFrequencyData(bins);
          for (let k = Math.ceil(60 / step); k * step <= 1200; k++) {
            if (bins[k] > peak) {
              peak = bins[k];
              bestHz = Math.round(k * step);
              knobs[0].value = bestHz;
              refresh();
            }
          }
        }, 100);
      } else {
        listen.textContent = "■ Stop";
        const buffer = ac.createBuffer(
          1,
          Math.floor(ac.sampleRate * 1.7),
          ac.sampleRate,
        );
        const data = buffer.getChannelData(0);
        for (let k = 0; k < data.length; k++)
          data[k] =
            sample(k / ac.sampleRate) *
            0.12 *
            Math.min(1, k / 800, (data.length - k) / 1800);
        const source = ac.createBufferSource();
        source.buffer = buffer;
        source.connect(ac.destination);
        source.onended = () => {
          if (session === active) stopAudio();
        };
        source.start();
      }
      await ac.resume();
    } catch {
      if (session !== active) return;
      stopAudio();
      sound.textContent = record
        ? "Microphone unavailable or permission denied. Use the sliders instead."
        : "Audio unavailable in this browser.";
    }
  }
  lab.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-mode")) change(Number(b.dataset.mode));
    else if (b.hasAttribute("data-shape")) {
      preset(Number(b.dataset.shape));
      first = true;
      refresh();
    } else if (b === listen || b === mic) startAudio(b === mic);
    else if (b === send) {
      stopAudio();
      $(".comm-status").textContent = "Signal received · " + result.description;
      onResult({ ...result });
      fingerprint = (fingerprint + result.signature) % 65521;
      colorshift = fingerprint % 360;
      harmonic = 2 + ((fingerprint + person.weights[2]) % 4);
      const notice = $(".comm-status").textContent;
      refresh();
      $(".comm-status").textContent = notice;
    }
  };
  lab.oninput = () => {
    stopAudio();
    refresh();
  };
  const quiet = () => {
    if (document.hidden) stopAudio();
  };
  document.addEventListener("visibilitychange", quiet);
  window.addEventListener("pagehide", stopAudio);
  preset(5);
  change(0);
  return () => {
    stopAudio();
    document.removeEventListener("visibilitychange", quiet);
    window.removeEventListener("pagehide", stopAudio);
    lab.remove();
  };
}
