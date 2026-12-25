# Silicon-based World 2.0.0

Explore eleven worlds and [the origin story](docs/spec_universe.md) in a browser. Serve the directory over HTTP. There is no build step, model, account or API key.

```sh
python3 -m http.server 39706 --bind 127.0.0.1
```

Open http://127.0.0.1:39706/ or jump to [Life Lab](http://127.0.0.1:39706/#life). Select a world or use the six chapters. Escape returns to the map. The site respects the operating system’s reduced-motion preference. Select the waveform icon to hear synthetic calls and replies. Sound starts off and goes quiet when the tab is hidden.

## Life Lab

1. Create a profile from three signal weights, a civilization and a specialty. Observe shows traits and lets you copy the recipe or export DNA.
2. Communicate with symbols, drawings or waves. The optional two-second microphone analysis requires localhost or HTTPS and explicit permission. Raw input stays in the tab.
3. Resonate runs a seven-second oscillator simulation with another profile. Select Native, Translated or Scientific to change the readout.
4. Evolve blends the pair’s weights with small mutations. Artifacts stores up to 24 pieces, also available on Culture. Export images as PNG or musical works as WAV.

Memory consists of short numeric summaries. Local storage retains the latest 12 saved profiles, 128 memory summaries, 24 works and 12 events per browser origin. Clearing site data removes them. A profile link recreates its starting traits on the same host without local memories. Simulated observations and responses are procedural.

## Preview and tests

Run `python3 tests/universe.py` with Python Playwright and Chrome against the local server. Set WORLD_URL to use another origin with a trailing slash. The preview branch is 2.0.0. Production remains on main at tag 1.0.0.
