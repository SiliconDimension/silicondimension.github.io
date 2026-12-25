// A collected work stores the recipe, never a raster or audio buffer.
const modes = ["Symbols", "Patterns", "Waves"];
const inks = ["#d6adff", "#89b5ff", "#76f7dd"];
const kinds = {
  "00": "Duet poem",
  "01": "Glyph atlas",
  "02": "Lyric score",
  11: "Crystal lattice",
  12: "Harmonic orbit",
  22: "Two-voice nocturne",
};
const pi2 = Math.PI * 2;
function randomStream(seed) {
  let n = seed >>> 0;
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
}

export function makeArtifact(a, b, score, signature) {
  const pair = [a, b].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
  const authors = pair.map(
    ({ id, name, dominant, memory = 0, generation = 0 }) => ({
      id,
      name,
      dominant,
      memory,
      generation,
    }),
  );
  const kind = authors
    .map((p) => p.dominant)
    .sort()
    .join("");
  let seed = 17;
  const recipe = [
    signature,
    score,
    ...pair.map((p) => [
      p.id,
      ...p.weights,
      p.h,
      p.f,
      p.seed,
      p.memory,
      p.generation,
    ]),
  ];
  for (const c of JSON.stringify(recipe))
    seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  const rng = randomStream(seed);
  const words = [
    "Tidal",
    "Pale",
    "Winter",
    "Electric",
    "Hidden",
    "Lunar",
    "Silent",
    "Velvet",
    "Distant",
    "Falling",
  ];
  const subjects = [
    "Archive",
    "Horizon",
    "Garden",
    "Meridian",
    "Lighthouse",
    "Current",
    "Latitude",
    "Field",
    "Orbit",
    "Tide",
  ];
  const title =
    words[Math.floor(rng() * words.length)] +
    " " +
    subjects[Math.floor(rng() * subjects.length)];
  return {
    id: "art-" + seed.toString(36),
    title,
    kind,
    seed,
    score,
    signature,
    authors,
  };
}

function verse(seed) {
  const rng = randomStream(seed);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  return [
    pick([
      "I left a word",
      "I hid a bell",
      "I drew a door",
      "I planted light",
    ]) +
      pick([
        " inside a star.",
        " beneath the ice.",
        " among the reeds.",
        " beyond the tide.",
      ]),
    pick([
      "You crossed the dark",
      "You taught the wind",
      "You bent the light",
      "You traced a path",
    ]) +
      pick([
        " to find me.",
        " to answer it.",
        " to hear it sing.",
        " to bring it home.",
      ]),
    pick([
      "Now nothing sleeps",
      "Now two moons rise",
      "Our shadows meet",
      "A new sea stirs",
    ]) +
      pick([
        " between us.",
        " where it fell.",
        " along the seam.",
        " in its echo.",
      ]),
  ];
}

// The same notes set the shape of the visual score and the pitches in the WAV.
function scoreNotes(work) {
  const rng = randomStream(work.seed);
  const scale = [0, 2, 4, 7, 9, 12, 14, 16];
  return Array.from({ length: 16 }, (_, i) => {
    const index = Math.floor(rng() * scale.length);
    const pitch = scale[i === 15 ? 0 : index];
    const bass = scale[(index + 3) % 5] - 12;
    return [pitch, bass];
  });
}
function synthesize(work) {
  const rate = 24000,
    beats = scoreNotes(work);
  const step = work.kind === "02" ? 0.4 : work.kind === "12" ? 0.32 : 0.48;
  const length = Math.ceil((beats.length * step + 1.5) * rate);
  const mix = new Float32Array(length);
  const root = 196 * 2 ** ((work.seed % 6) / 12);
  beats.forEach((chord, i) =>
    chord.forEach((pitch, voice) => {
      if (voice && i % 2 === 1 && work.kind !== "22") return;
      const start = Math.floor((i + voice * 0.44) * step * rate);
      const speed = pi2 * root * 2 ** (pitch / 12);
      for (let j = 0; j < 1.5 * rate; j++) {
        const t = j / rate,
          phase = t * speed;
        const envelope =
          Math.min(1, t * 70, (1.5 - t) * 20) *
          Math.exp(-t * (voice ? 3.2 : 4.6));
        mix[start + j] +=
          0.19 *
          envelope *
          (Math.sin(phase) +
            0.23 * Math.sin(phase * 2.003) +
            0.08 * Math.sin(phase * 3));
      }
    }),
  );
  const data = new DataView(new ArrayBuffer(44 + length * 2));
  const label = (offset, s) =>
    [...s].forEach((c, i) => data.setUint8(offset + i, c.charCodeAt(0)));
  label(0, "RIFF");
  label(8, "WAVEfmt ");
  label(36, "data");
  for (const [offset, value] of [
    [4, 36 + length * 2],
    [16, 16],
    [24, rate],
    [28, rate * 2],
    [40, length * 2],
  ])
    data.setUint32(offset, value, true);
  for (const [offset, value] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    data.setUint16(offset, value, true);
  mix.forEach((v, i) => data.setInt16(44 + 2 * i, Math.tanh(v) * 32767, true));
  return new Blob([data.buffer], { type: "audio/wav" });
}

function paint(canvas, work) {
  const c = canvas.getContext("2d"),
    rng = randomStream(work.seed);
  const { kind, seed, score } = work;
  const hue = inks[kind[0]],
    other = inks[kind[1]];
  const gradient = c.createRadialGradient(480, 250, 20, 480, 250, 545);
  gradient.addColorStop(0, hue + "30");
  gradient.addColorStop(1, "#030815");
  c.fillStyle = "#030815";
  c.fillRect(0, 0, 960, 520);
  c.fillStyle = gradient;
  c.fillRect(0, 0, 960, 520);
  for (let i = 0; i < 950; i++) {
    c.fillStyle = rng() < 0.87 ? hue + "42" : other;
    const size = rng() * 2;
    c.fillRect(rng() * 960, rng() * 520, size, size);
  }
  function stroke(points, color, width = 1) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.stroke();
  }
  function dot(x, y, r, color) {
    c.beginPath();
    c.arc(x, y, r, 0, pi2);
    c.fillStyle = color;
    c.fill();
  }
  function curve(n, fn, color, width) {
    stroke(
      Array.from({ length: n + 1 }, (_, i) => fn(i / n)),
      color,
      width,
    );
  }
  const folds = 5 + (seed % 6);
  c.save();
  c.translate(480, 250);
  c.globalCompositeOperation = "lighter";
  if (kind === "00" || kind === "02") {
    for (let i = 0; i < 44; i++) {
      curve(
        480,
        (t) => {
          const x = t * 2 - 1,
            envelope = Math.sin(t * Math.PI) ** 2;
          return [
            x * 480,
            (i % 2 ? 1 : -1) *
              (139 +
                envelope *
                  (28 * Math.cos(x * folds + i * 0.12) +
                    17 * Math.sin(x * 19 + i * 0.25))),
          ];
        },
        (i % 2 ? hue : other) + "37",
      );
    }
    c.textAlign = "center";
    c.font = "italic 35px Georgia, serif";
    verse(seed).forEach((line, i) => {
      c.fillStyle = i === 1 ? other : "#f3edff";
      c.fillText(line, 0, i * 59 - 42, 850);
    });
  } else if (kind === "01") {
    for (let i = 0; i < 15; i++) {
      c.save();
      c.translate(((i % 5) - 2) * 156, (Math.floor(i / 5) - 1) * 129);
      const sides = 4 + Math.floor(rng() * 5);
      const points = Array.from({ length: sides }, (_, j) => [
        50 * Math.sin((pi2 * j) / sides),
        -50 * Math.cos((pi2 * j) / sides),
      ]);
      stroke([...points, points[0]], other + "70");
      for (let j = 0; j < 4; j++)
        stroke(
          [
            points[j],
            points[(j + 2 + Math.floor(rng() * (sides - 2))) % sides],
          ],
          hue + "ae",
          2,
        );
      points.forEach(([x, y], j) => dot(x, y, j === i % sides ? 5 : 2, other));
      dot(0, 0, 3, "#fff");
      c.restore();
    }
  } else if (kind === "11") {
    function crystal(x, y, r, level, angle) {
      const pts = Array.from({ length: folds }, (_, j) => [
        x + r * Math.cos(angle + (pi2 * j) / folds),
        y + r * Math.sin(angle + (pi2 * j) / folds),
      ]);
      stroke([...pts, pts[0]], level ? other + "85" : hue + "40");
      pts.forEach(([u, v], j) => {
        if (level) {
          stroke(
            [
              [x, y],
              [u, v],
            ],
            hue + "6a",
          );
          crystal(
            u,
            v,
            r * 0.29,
            level - 1,
            angle + (pi2 * j) / folds + score * 0.009,
          );
        } else dot(u, v, 1.6, hue);
      });
    }
    crystal(0, 0, 147, 2, -Math.PI / 2);
  } else if (kind === "12") {
    for (let i = 0; i < 64; i++) {
      const delta = i * 0.012;
      curve(
        780,
        (t) => [
          295 * Math.sin(pi2 * t * 3 + delta),
          172 * Math.sin(pi2 * t * folds + delta * 1.7),
        ],
        i % 2 ? hue + "28" : other + "28",
      );
    }
  } else {
    for (let i = 0; i < 90; i++) {
      curve(
        540,
        (t) => {
          const phase = pi2 * t;
          const amp = Math.sin(t * Math.PI) ** 2;
          return [
            t * 960 - 480,
            amp *
              (115 * Math.sin(phase * 2 + i * 0.033) +
                57 * Math.cos(phase * folds - i * 0.065) +
                28 * Math.sin(phase * 11 + i * 0.13)),
          ];
        },
        i < 45 ? "#59baff42" : other + "46",
      );
    }
  }
  if (kind.includes("2")) {
    scoreNotes(work).forEach(([high, low], i) => {
      const x = (i - 7.5) * 52;
      const y = kind === "02" ? 191 : 0;
      stroke(
        [
          [x, y - high * 2],
          [x, y - low * 2],
        ],
        other + "75",
      );
      dot(x, y - high * 2, 3, "#f4feff");
      dot(x, y - low * 2, 2, hue);
    });
  }
  c.restore();
  c.font = "16px monospace";
  c.fillStyle = "#c1d9ea";
  c.fillText(work.title.toUpperCase(), 30, 495);
  c.textAlign = "right";
  c.fillText(work.authors.map((a) => a.name).join("  ×  "), 930, 495, 550);
}

export function mountArtifacts(root, records) {
  const list = records.filter(
    (w) => w && Object.hasOwn(kinds, w.kind) && w.authors?.length === 2,
  );
  const view = document.createElement("div");
  view.className = "art-collection";
  root.append(view);
  if (!list.length) {
    view.textContent =
      "No works yet. Bring two minds into resonance to create a piece.";
    return () => view.remove();
  }
  view.innerHTML = `<div class="art-nav"><button type="button" aria-label="Previous work">←</button>
    <span aria-live="polite"></span><button type="button" aria-label="Next work">→</button></div>
    <div class="art-label"></div><h3></h3>
    <canvas role="img" width="960" height="520"></canvas>
    <p class="art-origin"></p><div class="art-buttons">
    <button type="button" data-png>Download PNG</button>
    <button type="button" data-play>Play music</button>
    <button type="button" data-wav>Download WAV</button></div>
    <div role="status"></div>`;
  const get = (s) => view.querySelector(s);
  const nav = get(".art-nav"),
    canvas = get("canvas"),
    play = get("[data-play]"),
    wav = get("[data-wav]");
  const audio = new Audio();
  let index = 0,
    url;
  function stop() {
    audio.pause();
    play.textContent = "Play music";
    audio.removeAttribute("src");
    if (url) URL.revokeObjectURL(url);
    url = null;
  }
  function show(i) {
    stop();
    index = (i + list.length) % list.length;
    const w = list[index];
    nav.hidden = list.length === 1;
    get(".art-nav span").textContent =
      "Collected works · " + (index + 1) + " / " + list.length;
    get(".art-label").textContent =
      kinds[w.kind] + " · " + [...w.kind].map((m) => modes[m]).join(" × ");
    get("h3").textContent = w.title;
    get(".art-origin").textContent =
      w.authors.map((a) => a.name + " (G" + a.generation + ")").join(" × ") +
      " · " +
      w.score +
      "% resonance · " +
      w.signature;
    canvas.setAttribute(
      "aria-label",
      w.title +
        " · " +
        (w.kind === "00" || w.kind === "02"
          ? verse(w.seed).join(" ")
          : kinds[w.kind]),
    );
    get("[role=status]").textContent = "";
    play.hidden = wav.hidden = !w.kind.includes("2");
    paint(canvas, w);
  }
  function download(src, file) {
    const link = document.createElement("a");
    link.download = file;
    link.href = src;
    link.click();
  }
  nav.firstElementChild.onclick = () => show(index - 1);
  nav.lastElementChild.onclick = () => show(index + 1);
  get("[data-png]").onclick = () =>
    download(canvas.toDataURL(), list[index].id + ".png");
  wav.onclick = () => {
    url ||= URL.createObjectURL(synthesize(list[index]));
    download(url, list[index].id + ".wav");
  };
  audio.onended = () => (play.textContent = "Play music");
  play.onclick = async () => {
    if (!audio.paused) {
      stop();
      return;
    }
    url ||= URL.createObjectURL(synthesize(list[index]));
    audio.src = url;
    try {
      await audio.play();
      play.textContent = "Stop music";
    } catch (e) {
      if (e.name !== "AbortError")
        get("[role=status]").textContent =
          "Playback unavailable. Download the WAV to listen.";
    }
  };
  show(0);
  return () => {
    stop();
    view.remove();
  };
}
