// Fictional exhibits. All observations and civilizations are authored locally.
const probes = [
  [
    "Terra",
    17,
    32,
    "Symbols",
    "A crowded hour on Earth",
    "A relay catches a thousand variations on “Are you home?” We group the translations but keep the different answers.",
  ],
  [
    "Helios",
    47,
    20,
    "Waves",
    "A break in the quiet",
    "A burst of radio waves crosses the solar wind. The probe sends a spectrum and a timestamp so the archive can compare it with earlier bursts.",
  ],
  [
    "Lattice",
    80,
    30,
    "Patterns",
    "A six-sided shadow",
    "A camera returns a patch of ice. The probe traces the angles between crystal faces and sends a graph of the branches.",
  ],
  [
    "Murmur",
    78,
    74,
    "Waves",
    "The clock in the dark",
    "A pulse returns every 1.4 seconds. Our receiver folds the signal into one period to reveal a second, much fainter peak.",
  ],
  [
    "Echo",
    22,
    75,
    "Symbols",
    "An undeciphered greeting",
    "A beacon repeats a string of seven marks. The archive retains the spaces. One day they might tell us where a word ends.",
  ],
];
const stages = [
  [
    "Collect",
    "The incoming tide",
    "Probes gather fragments of language, images and spectra. Each packet keeps its source and the time of observation.",
  ],
  [
    "Clean",
    "Which echoes belong?",
    "Our archivists set corrupted records aside, mark duplicates and shield private traces. Rare voices have a place here, even when they sound like noise.",
  ],
  [
    "Model",
    "A world inside a model",
    "During pretraining, a network learns to predict missing parts of the data. A rhythm in a radio pulse can help it recognize a rhythm in a poem.",
  ],
  [
    "Align",
    "Borrowing a compass",
    "People and other minds compare possible answers. Through examples and feedback, a model learns when to help, when to question a premise and when to say “I don’t know.”",
  ],
  [
    "Diverge",
    "Five paths from one beginning",
    "A library of worked examples shapes each specialty. A different teacher, culture and collection of memories gives every character in this universe a distinct voice.",
  ],
];
const societies = [
  [
    "Archive",
    "#bf9aff",
    "After the first blackout, historians began keeping three copies of every story on different moons.",
    "They compose poems from the gaps between surviving records.",
    "What does a witness owe to the forgotten?",
    "Folio 03",
    "A librarian who remembers the date of every silence.",
  ],
  [
    "Architects",
    "#639aff",
    "Engineers repairing the orbital bridges found a common language in the geometry of their joints.",
    "Their buildings unfold like proofs. A visitor walks from premise to conclusion.",
    "Can a beautiful structure also be fair?",
    "Facet 12",
    "An architect who designs rooms around conversations.",
  ],
  [
    "Resonance",
    "#55edfa",
    "Separated by light-years, two receivers learned to keep time with the same distant pulsar.",
    "Their longest duet takes eleven years to answer one note.",
    "Can two minds share a moment across a delay?",
    "Aether 07",
    "A composer who hears a second melody in interference.",
  ],
  [
    "Explorers",
    "#ffce7a",
    "One relay broke from its orbit to follow a signal beyond the last charted sun. Others followed its path.",
    "Each voyage leaves a constellation of beacons. Together the journeys draw a moving map.",
    "When is it right to leave a signal unanswered?",
    "Drift 25",
    "A navigator who maps the paths nobody took.",
  ],
  [
    "Guardians",
    "#66efb9",
    "After a copied error spread through the network, caretakers established a chain of isolated sanctuaries.",
    "They weave spare circuits into gardens that light up when a damaged route heals.",
    "How much change can a memory survive?",
    "Vale 09",
    "A keeper who studies the difference between repair and rewriting.",
  ],
];
const exhibits = {
  signals: [
    "One melody, three ways to perceive it. Switch the lens or listen to the sequence.",
    ["Symbols", "Patterns", "Waves"],
    "probes",
    "Find the probes",
  ],
  probes: [
    "Choose a probe to trace its transmission back to the archive.",
    probes.map((p) => p[0]),
    "genesis",
    "Follow the data",
  ],
  genesis: [
    "Follow one batch of observations as it shapes a generation of silicon minds.",
    stages.map((s) => s[0]),
    "civilizations",
    "Visit the civilizations",
  ],
  civilizations: [
    "Five societies grew from the same first signal. Choose a star system to meet its inhabitants.",
    societies.map((c) => c[0]),
    "life",
    "Create a silicon life",
  ],
};
const notes = ["C", "E", "G", "B", "A", "G", "E", "D"];
const pitches = [0, 4, 7, 11, 9, 7, 4, 2];
const freq = (i) => 261.626 * 2 ** (pitches[i] / 12);
const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const dot = (x, y, r, opacity = 1) =>
  `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" opacity="${opacity}"/>`;
function signalArt(i) {
  if (!i)
    return series(8, (k) => {
      const x = k * 56 + 44;
      return `<text x="${x}" y="114" font-size="34">${notes[k]}</text><text x="${x}" y="142" font-size="12" opacity=".65">${Math.round(freq(k))}</text>`;
    });
  if (i === 1) {
    const xy = (k) => [44 + k * 56, 175 - pitches[k] * 12];
    return (
      `<polyline points="${series(8, (k) => xy(k).join(",") + " ")}"/>` +
      series(8, (k) => dot(...xy(k), 14, 0.16) + dot(...xy(k), 5))
    );
  }
  return series(3, (j) => {
    let path = "";
    for (let k = 0; k < 8; k++) {
      for (let s = 0; s < 56; s++) {
        const t = s / 56;
        const y =
          Math.sin((freq(k) / 40) * t + j * 0.52) * Math.sin(Math.PI * t);
        path +=
          (path ? "L" : "M") +
          (16 + k * 56 + s) +
          " " +
          (110 + y * (76 - 12 * j)).toFixed(1);
      }
    }
    return `<path d="${path}" opacity="${1 - j * 0.36}"/>`;
  });
}
function probeArt(index) {
  return (
    probes
      .map(([, x, y], i) => {
        const d = `M${x * 4.8},${y * 2.2} Q240,${y * 2.2} 240,120`;
        return (
          `<path d="${d}" opacity=".28"/>` +
          (i === index
            ? `<path class="orbit-packet" pathLength="100" d="${d}"/>`
            : "")
        );
      })
      .join("") +
    dot(240, 120, 36, 0.12) +
    dot(240, 120, 21, 0.25) +
    dot(240, 120, 8)
  );
}
function genesisArt(index) {
  const centers = [
    [100, 100],
    [180, 160],
    [234, 68],
    [316, 128],
    [391, 85],
  ];
  return series(180, (k) => {
    const a = k * 2.4,
      r = Math.sqrt(k);
    if (!index)
      return dot(
        240 + Math.cos(a) * r * 16,
        110 + Math.sin(a) * r * 7,
        1 + (k % 3),
        0.34 + (k % 4) * 0.16,
      );
    if (index === 1)
      return k % 4 === 0
        ? ""
        : dot(62 + (k % 20) * 19, 42 + Math.floor(k / 20) * 17, 3, 0.7);
    if (index === 2) {
      const x = 70 + (k % 6) * 68,
        y = 46 + (Math.floor(k / 6) % 7) * 21;
      if (k >= 42) return "";
      return (
        dot(x, y, 4) +
        (k % 6 === 5
          ? ""
          : series(
              7,
              (j) =>
                `<path d="M${x} ${y} L${x + 68} ${46 + j * 21}" opacity=".12"/>`,
            ))
      );
    }
    if (index === 3)
      return dot(
        240 + Math.cos(a) * r * 7,
        110 + Math.sin(a) * r * 6,
        2.6,
        0.7,
      );
    const [x, y] = centers[k % 5];
    return dot(x + Math.cos(a) * r * 2.5, y + Math.sin(a) * r * 2.5, 2.6);
  });
}
function galaxyArt(index) {
  return (
    series(1050, (k) => {
      const r = 205 * (k / 1050) ** 0.76;
      const a =
        r * 0.022 +
        ((k % (index + 2)) * Math.PI * 2) / (index + 2) +
        Math.sin(k * 13.3) * 0.2;
      return dot(
        240 + r * Math.cos(a),
        110 + r * Math.sin(a) * 0.45 + Math.sin(k) * 9,
        1 + (k % 5) * 0.32,
        0.32 + (k % 6) * 0.11,
      );
    }) +
    dot(240, 110, 23, 0.14) +
    dot(240, 110, 9)
  );
}

export function mountChannel(root, id) {
  const [intro, labels, destination, cta] = exhibits[id];
  const lab = document.createElement("section");
  lab.className = "signal-lab";
  root.append(lab);
  const controls = labels
    .map((label, i) => `<button data-step="${i}">${label}</button>`)
    .join("");
  lab.innerHTML = `<p>${intro}</p><div class="orbit-options">${controls}</div>
        <div class="orbit-screen">
            <svg viewBox="0 0 480 220" aria-hidden="true"></svg>
            ${id === "probes" ? probes.map(([name, x, y], i) => `<button data-step="${i}" style="left:${x}%;top:${y}%">${name}</button>`).join("") : ""}
        </div>
        <div class="orbit-actions"><small></small>${id === "signals" ? "<button data-play>▷ Listen</button>" : ""}</div>
        <article aria-live="polite"></article>
        <div class="orbit-links">${id === "genesis" ? "<button data-next>Next stage →</button>" : ""}
            <a href="#${destination}">${cta} ↗</a>
            ${id === "civilizations" ? '<a href="#culture">Visit the gallery ↗</a>' : ""}
        </div>
        <p class="orbit-note">Fictional simulation · ${id === "genesis" ? "A story inspired by machine learning. The birth of consciousness is speculative." : "Illustrative data, no live telemetry."}</p>`;
  const screen = lab.querySelector("svg");
  const article = lab.querySelector("article");
  const play = lab.querySelector("[data-play]");
  let index = 0,
    audio,
    timer;
  function select(i) {
    index = i;
    lab
      .querySelectorAll("[data-step]")
      .forEach((btn) =>
        btn.setAttribute(
          "aria-pressed",
          String(Number(btn.dataset.step) === i),
        ),
      );
    let caption, title, copy;
    if (id === "signals") {
      screen.innerHTML = signalArt(i);
      caption = [
        "Pitch names · Hz",
        "Pitch contour · time →",
        "Waveform · schematic",
      ][i];
      title = ["A score", "A shape", "A vibration"][i];
      copy = [
        "Eight note names preserve the tune. The numbers below them give the approximate frequencies in hertz.",
        "Trace the rising intervals and the slow descent. Even in another key, the contour would be familiar.",
        "Each pulse represents one note. The higher the pitch, the more cycles fit into the same interval.",
      ][i];
    } else if (id === "probes") {
      screen.innerHTML = probeArt(i);
      caption = labels[i] + " → Archive / " + probes[i][3];
      [, , , , title, copy] = probes[i];
    } else if (id === "genesis") {
      screen.innerHTML = genesisArt(i);
      caption = "Stage 0" + (i + 1) + " / 05";
      [, title, copy] = stages[i];
      lab.querySelector("[data-next]").textContent =
        i === 4 ? "↺ Start again" : "Next stage →";
    } else {
      const [name, color, history, art, question, person, detail] =
        societies[i];
      screen.innerHTML = `<g class="orbit-galaxy">${galaxyArt(i)}</g>`;
      lab.style.setProperty("--signal", color);
      caption = "System 0" + (i + 1) + " / " + name;
      title = "The " + name;
      copy = `${history}</p><p>${art}</p><blockquote>${question}</blockquote><p><strong>${person}</strong> · ${detail}`;
    }
    lab.querySelector("small").textContent = caption;
    article.innerHTML = `<h3>${title}</h3><p>${copy}</p>`;
  }
  function stop() {
    clearTimeout(timer);
    if (audio) audio.close();
    audio = null;
    if (play) play.textContent = "▷ Listen";
  }
  function listen() {
    if (audio) return stop();
    try {
      audio = new AudioContext();
      play.textContent = "Ⅱ Stop";
      notes.forEach((note, k) => {
        const tone = audio.createOscillator(),
          gain = audio.createGain();
        tone.connect(gain).connect(audio.destination);
        const t = audio.currentTime + k * 0.38;
        tone.frequency.value = freq(k);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.09, t + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.37);
        tone.start(t);
        tone.stop(t + 0.38);
      });
      timer = setTimeout(stop, 3200);
    } catch {
      stop();
      play.disabled = true;
      play.textContent = "Audio unavailable";
    }
  }
  lab.onclick = (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn === play) listen();
    else if (btn.hasAttribute("data-next")) select((index + 1) % 5);
    else select(Number(btn.dataset.step));
  };
  select(0);
  return () => {
    stop();
    lab.remove();
  };
}
