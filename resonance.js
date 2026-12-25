// Two banks of three phase oscillators. One simulation second = 120 Euler steps.
// Everything (including the shared signature) derives from the two local profiles.
const TAU = 2 * Math.PI;
const signals = ["Symbols", "Patterns", "Waves"];
const colors = ["#cf9bff", "#73a8ff", "#5ef5df"];
const stages = ["Analysis", "Conversion", "Synchrony", "Resonance", "Memory"];
const readings = ["Native", "Translated", "Scientific"];
const STEP = 120,
  END = STEP * 7;

function oscillatorBank(a, b) {
  const pair = [a, b];
  const normalize = (values) => {
    const sum = values.reduce((u, v) => u + v);
    return values.map((x) => (sum ? x / sum : 1 / values.length));
  };
  const weights = pair.map((p) => normalize(p.weights));
  const trait = (p, key) => p.traits?.[key] ?? 0.5;
  const mean = (key) => (trait(a, key) + trait(b, key)) / 2;
  const overlap = weights[0].reduce(
    (s, w, i) => s + Math.sqrt(w * weights[1][i]),
    0,
  );
  const coupling =
    0.36 + 0.86 * mean("empathy") + 0.42 * overlap + 0.24 * mean("stability");
  const adapted = weights.map((row, i) =>
    normalize(
      row.map(
        (v, k) =>
          v + weights[1 - i][k] * (0.15 + trait(pair[i], "curiosity") * 0.38),
      ),
    ),
  );
  const frequencies = pair.map((p, i) =>
    weights[i].map(
      (w, j) =>
        0.54 +
        0.15 * j +
        0.18 * trait(p, "energy") +
        0.49 * w +
        (0.08 + 0.16 * trait(p, "creativity")) *
          Math.sin(p.seed + j + (p.memory || 0) * 0.11),
    ),
  );
  const phase = pair.map((p) =>
    p.weights.map((w, j) => TAU * ((p.seed * (j + 1) * 0.618 + w * 0.043) % 1)),
  );
  const influence = adapted[0].map((w, k) => (w + adapted[1][k]) / 2);
  const state = {
    phase,
    frequencies,
    adapted,
    tick: 0,
    k: 0,
    coherence: 0,
    score: 0,
  };
  let total = 0;
  state.advance = (target) => {
    while (state.tick < target) {
      const step = ++state.tick;
      state.k = coupling * Math.min(1, Math.max(0, (step / STEP - 2.8) / 1.4));
      let coherence = 0;
      for (let j = 0; j < 3; j++) {
        // Read the same phase difference for both updates.
        const delta = phase[1][j] - phase[0][j];
        const pull = state.k * Math.sin(delta);
        phase[0][j] += (TAU * frequencies[0][j] + pull) / STEP;
        phase[1][j] += (TAU * frequencies[1][j] - pull) / STEP;
        coherence += influence[j] * Math.abs(Math.cos(delta / 2));
      }
      state.coherence = coherence;
      if (step > END - STEP) total += coherence;
    }
    if (state.tick === END) state.score = Math.round((100 * total) / STEP);
  };
  return state;
}

function signature(a, b, score) {
  let n = 0;
  for (const c of [a.id, b.id].sort().concat(score).join("|")) {
    n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0;
  }
  return n || 1;
}

function render(ctx, pair, s, t) {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(0, height / 2);
  ctx.globalCompositeOperation = "lighter";
  const radius = height * 0.285;
  for (let side = 0; side < 2; side++) {
    const p = pair[side],
      x = width * (side ? 0.8 : 0.2);
    const color = colors[p.dominant];
    const glow = ctx.createRadialGradient(x, 0, 0, x, 0, radius * 1.65);
    glow.addColorStop(0, color + "48");
    glow.addColorStop(0.62, color + "14");
    glow.addColorStop(1, color + "00");
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius * 1.7, -height / 2, radius * 3.4, height);
    for (let i = 0; i < 720; i++) {
      const j = i % 3,
        u = 1 - (2 * i) / 720,
        lat = Math.sqrt(1 - u * u);
      const angle = i * 2.39996 + p.seed + t * (side ? -0.55 : 0.55);
      const depth = lat * Math.sin(angle);
      const r =
        radius *
        (0.76 +
          (0.23 * p.weights[j]) / 100 +
          0.11 * Math.sin(u * (4 + p.f) + s.phase[side][j]));
      const size = 2 + depth;
      ctx.fillStyle = colors[j];
      ctx.globalAlpha =
        (0.5 + 0.34 * depth) * (0.45 + (0.55 * p.weights[j]) / 100);
      ctx.fillRect(x + r * lat * Math.cos(angle), u * r, size, size);
    }
    ctx.globalAlpha = 1;
    for (let j = 0; j < 3; j++) {
      const offset = s.phase[side][j],
        direction = side ? -1 : 1;
      function point(u) {
        const arc = Math.sin(Math.PI * u);
        return [
          x + direction * width * (0.1 + u * 0.4),
          direction *
            arc *
            radius *
            (0.26 + j * 0.24 + 0.12 * Math.sin(offset - 13 * u)),
        ];
      }
      ctx.strokeStyle = colors[j] + "65";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let k = 0; k <= 80; k++) ctx.lineTo(...point(k / 80));
      ctx.stroke();
      const travel =
        (t * (0.35 + 0.12 * s.adapted[side][j]) + j / 3 + side / 6) % 1;
      for (let k = 0; k < 24; k++) {
        const u = travel - 0.005 * k;
        if (u < 0) break;
        const [x, y] = point(u);
        ctx.fillStyle = k === 0 ? "white" : colors[j];
        ctx.globalAlpha = 1 - k / 24;
        ctx.beginPath();
        ctx.arc(x, y, 4 - k * 0.14, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

function readout(pair, s, stage, mode) {
  const { score, k, phase, frequencies } = s;
  if (mode === 0) {
    const glyphs = ["λ ∑ Ψ ∴ Ω", "◇ △ ⬡ ◫ ◈", "∿ ≋ ∽ ≈ ∾"];
    const phrase = (i) =>
      phase[i]
        .map((v, j) =>
          glyphs[j]
            .split(" ")
            [
              Math.floor((v * 5) / TAU) % 5
            ].repeat(1 + Math.floor(pair[i].weights[j] / 40)),
        )
        .join("  ");
    return phrase(0) + "   ⇄   " + phrase(1);
  }
  if (mode === 2) {
    const freq = (row) => row.map((v) => v.toFixed(2)).join(" / ");
    return (
      "Natural frequencies (Hz)\nA  " +
      freq(frequencies[0]) +
      "\nB  " +
      freq(frequencies[1]) +
      "\nK = " +
      k.toFixed(2) +
      " rad/s · R = " +
      s.coherence.toFixed(3) +
      "\nPhase pull = K sin(Δθ). R averages |cos(Δθ/2)| across the three channels, weighted by the adapted signals. The final score averages R over the last second."
    );
  }
  const [a, b] = pair;
  const x = signals[a.dominant].toLowerCase(),
    y = signals[b.dominant].toLowerCase();
  return [
    a.name + " listens for " + y + ". " + b.name + " looks for " + x + ".",
    x === y
      ? "Both favor " +
        x +
        ". They adjust their signal strengths to find a shared rhythm."
      : "Each receiver borrows part of the other’s signal. " +
        a.name +
        " learns to read " +
        y +
        " through " +
        x +
        ".",
    "Each pulse shifts the other’s timing. Their strongest shared channel is " +
      signals[
        s.adapted[0]
          .map((v, i) => v + s.adapted[1][i])
          .reduce((best, v, i, r) => (v > r[best] ? i : best), 0)
      ].toLowerCase() +
      ".",
    s.coherence > 0.85
      ? "Their pulses are closely aligned."
      : "Some of their rhythms still drift apart.",
    score + "% resonance. The pair keeps a shared imprint of this exchange.",
  ][stage];
}

export function mountResonance(root, a, b, onResult) {
  const pair = [a, b],
    s = oscillatorBank(a, b);
  const box = document.createElement("section");
  box.className = "resonance";
  box.innerHTML = `
        <div class="rs-head"><span></span><strong>⇄</strong><span></span></div>
        <canvas width="980" height="326" aria-label="Two silicon minds exchanging symbols, patterns and waves"></canvas>
        <div class="rs-legend"></div>
        <ol></ol>
        <div class="rs-meter"><span>Phase coherence</span><meter min="0" max="1" aria-label="Phase coherence"></meter><b></b></div>
        <div class="rs-tabs" role="group" aria-label="Interpretation"></div>
        <p></p>`;
  root.replaceChildren(box);
  const find = (q) => box.querySelector(q),
    ctx = find("canvas").getContext("2d");
  box.querySelectorAll(".rs-head span").forEach((node, i) => {
    node.textContent = pair[i].name;
    node.style.color = colors[pair[i].dominant];
  });
  signals.forEach((name, j) => {
    const el = document.createElement("span");
    el.style.color = colors[j];
    el.textContent = name;
    find(".rs-legend").append(el);
  });
  const steps = stages.map((name) => {
    const item = document.createElement("li");
    item.textContent = name;
    find("ol").append(item);
    return item;
  });
  let stage = 0,
    mode = 1,
    frame,
    last = -100,
    previousStage = -1,
    disposed = false;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  function describe() {
    find("p").textContent = readout(pair, s, stage, mode);
    find("p").dataset.mode = readings[mode];
  }
  const buttons = readings.map((name, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = name;
    btn.setAttribute("aria-pressed", String(i === mode));
    btn.onclick = () => {
      mode = i;
      buttons.forEach((button, j) =>
        button.setAttribute("aria-pressed", String(j === mode)),
      );
      describe();
    };
    find(".rs-tabs").append(btn);
    return btn;
  });
  const start = performance.now();
  function advance(now) {
    if (disposed) return;
    const elapsed = Math.min(7, Math.max(0, (now - start) / 1000));
    if (elapsed === 7 || now - last >= 33) {
      last = now;
      s.advance(Math.floor(elapsed * STEP));
      stage = elapsed === 7 ? 4 : Math.min(3, Math.floor(elapsed / 1.4));
      const change = stage !== previousStage;
      if (change)
        steps.forEach((el, i) => {
          el.classList.toggle("passed", i <= stage);
          if (i === stage) el.setAttribute("aria-current", "step");
          else el.removeAttribute("aria-current");
        });
      if (!motion.matches || change) render(ctx, pair, s, elapsed);
      if (change || Math.floor(elapsed * 4) !== box.lastUpdate) {
        box.lastUpdate = Math.floor(elapsed * 4);
        const value = stage === 4 ? s.score / 100 : s.coherence;
        find("meter").value = value;
        find("b").textContent = Math.round(value * 100) + "%";
        describe();
      }
      previousStage = stage;
    }
    if (elapsed === 7) {
      onResult({ score: s.score, signature: signature(a, b, s.score) });
    } else frame = requestAnimationFrame(advance);
  }
  advance(start);
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    box.remove();
  };
}
