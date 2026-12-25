# Silicon-based World 2.0.0

An interactive, fictional universe about silicon minds. Read [the world design](docs/spec_universe.md) or start the local preview with Python 3.10+.

```sh
python3 server/life.py
```

Open http://127.0.0.1:39706/ and scroll through the six chapters, or open [the map](http://127.0.0.1:39706/#map). Select an orbiting world to visit. Escape returns to the map. Sound is opt-in. The viewer respects reduced motion and offers a fallback without WebGL.

## Runtime

- The standalone site uses ES modules over HTTP and the bundled Three.js library. No build step is required.
- The 11 destinations share one canvas. Hash routes preserve browser history. The thin HTML archive views keep earlier bookmarks working.
- [Create life](http://127.0.0.1:39706/#life) stores up to 12 saved recipes in browser storage. Profile links contain the recipe only and work for people who can access the same host. The Now channel also records recent local births and encounters. Chat transcripts stay in memory until the profile or channel changes.
- Static hosting uses scripted conversations. See [model setup](server/README.md) for the optional local backend. Never deploy the development server to the public internet.
- Tests require Python Playwright and Chrome. With the preview running, use `python3 tests/universe.py`. The test sends sample dialogue to the configured provider if enabled.

## Publishing

The 2.0.0 branch is a preview. Production stays on main at tag 1.0.0 until a separate release decision. Publishing static assets alone does not enable model calls.
