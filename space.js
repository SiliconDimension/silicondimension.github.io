import * as T from "./js/vendor/three.module.min.js";

const TWO_PI = Math.PI * 2;
const vertex = `
  varying vec3 n, p;
  void main() {
    n = normalMatrix * normal;
    p = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }
`;

// Clouds and contours in object space stay attached to the rotating surface.
const fragment = `
  varying vec3 n, p;
  uniform vec3 tint;
  uniform float kind, clock, highlight;
  float hash(vec3 v) {
    v = fract(v * .1031);
    v += dot(v, v.yzx + 33.33);
    return fract((v.x + v.y) * v.z);
  }
  float noise(vec3 v) {
    vec3 a=floor(v), f=fract(v);
    f = f*f*(3.-2.*f);
    vec3 x=vec3(1,0,0), y=x.zxy, z=x.yzx;
    return mix(
      mix(mix(hash(a),hash(a+x),f.x),mix(hash(a+y),hash(a+x+y),f.x),f.y),
      mix(mix(hash(a+z),hash(a+x+z),f.x),mix(hash(a+y+z),hash(a+x+y+z),f.x),f.y),f.z);
  }
  float clouds(vec3 v) {
    return .51*noise(v)+.26*noise(v*2.1)+.135*noise(v*4.3)+.07*noise(v*9.1)+.035*noise(v*19.);
  }
  void main() {
    vec3 N=normalize(n), P=normalize(p);
    float light=dot(N,normalize(vec3(-.83,.81,.24)));
    float edge=1.-max(0.,N.z);
    float density=clouds(P*4.1);
    float band=.5+.5*sin(P.y*55.+6.*density+noise(P*18.));
    vec3 base=tint*(.20+density*.66+band*.35);
    float emission=0.;
    if(kind==1.) {
      // Terrestrial land, cloud cover and coastal lights.
      float coast=smoothstep(.49,.54,density);
      base=mix(vec3(.02,.15,.45),tint*.85,coast);
      base+=vec3(.76)*smoothstep(.54,.75,clouds(P*8.+density*2.));
      emission=.7*step(.955,hash(floor(P*200.)))*coast;
    } else if(kind==2.) {
      float crack=abs(density-.5);
      base=tint*(.08+.38*density);
      emission=exp(-crack*62.)*(.85+.25*sin(clock+6.*P.y));
    } else if(kind==3.) {
      base=mix(vec3(.03,.32,.78),tint,.35+.35*P.y)*(.2+clouds(7.*P+3.*density));
      emission=.08*band+.16*density;
    } else if(kind==4.) {
      base=tint*.015;
      emission=pow(edge,2.6)*2.;
    } else if(kind==5.) {
      vec2 grid=vec2(atan(P.z,P.x)*.159155,asin(P.y)*.31831);
      vec2 cell=fract(grid*vec2(84.,48.));
      float dots=1.-smoothstep(.11,.30,length(cell-.5));
      float line=max(step(.96,fract(24.*grid.x)),step(.965,fract(12.*grid.y)));
      base=tint*(density*.38+.05);
      emission=dots*(.5+density)+line*.3;
    } else if(kind==6.) {
      float pattern=sin(2.*P.x+P.y*2.+density*12.);
      base=mix(tint,vec3(.13,.52,1.),smoothstep(-.8,.7,pattern));
      emission=.65*pow(abs(pattern),16.);
    }
    vec3 col=base*(.09+smoothstep(-.28,1.,light)*1.1);
    col+=tint*(emission+.4*pow(edge,1.7)+highlight*.21);
    col+=mix(tint,vec3(1.),.6)*pow(edge,4.)*(1.3+.65*light);
    col+=vec3(1.,.93,.85)*pow(max(light,0.),5.)*.18;
    gl_FragColor=vec4(col,1.);
  }
`;

function haloTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [r, a] of [
    [0, 1],
    [0.33, 0.85],
    [0.39, 0.38],
    [0.5, 0.13],
    [0.71, 0.045],
    [1, 0],
  ]) {
    g.addColorStop(r, "rgba(255,255,255," + a + ")");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new T.CanvasTexture(c);
}

export function createSpace(canvas, worlds, onSelect) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) throw new Error("WebGL 2 unavailable");
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 30000);
  camera.position.z = 15000;
  const system = new T.Group();
  scene.add(system);
  const clock = { value: 0 };
  const halo = haloTexture();
  let seed = 713;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function glow(parent, color, size, opacity = 1) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.scale.setScalar(size);
    parent.add(sprite);
    return sprite;
  }

  // A tilted band of distant dust, layered behind the moving star field.
  const dust = new T.Group();
  scene.add(dust);
  for (let i = 0; i < 115; i++) {
    const t = random();
    const cloud = glow(
      dust,
      t < 0.46 ? 0x7244fa : 0x2b8fe0,
      0.07 + 0.44 * random(),
      0.026,
    );
    cloud.position.set(
      t * 1.25 - 0.62,
      0.55 * t - 0.28 + 0.21 * (random() - 0.5) + Math.sin(10 * t) * 0.06,
      -1000,
    );
  }
  const stars = new T.BufferGeometry();
  const coords = [],
    sizes = [];
  for (let i = 0; i < 3900; i++) {
    coords.push(
      random() * 1.1 - 0.55,
      random() * 1.1 - 0.55,
      -700 + random() * 100,
    );
    sizes.push(0.5 + Math.pow(random(), 7) * 2);
  }
  stars.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  stars.setAttribute("radius", new T.Float32BufferAttribute(sizes, 1));
  const ratio = { value: 1 };
  const sky = new T.Points(
    stars,
    new T.ShaderMaterial({
      uniforms: { clock, ratio },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
            attribute float radius;
            uniform float ratio, clock;
            varying float lum;
            void main() {
                gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
                gl_PointSize = max(radius*ratio,1.);
                lum = (.35+.16*sin(position.z*10.+clock))*radius;
            }`,
      fragmentShader: `
            varying float lum;
            void main() {
                float l=1.-smoothstep(.04,.5,length(gl_PointCoord-.5));
                gl_FragColor=vec4(.58,.78,1.,lum*l);
            }`,
    }),
  );
  scene.add(sky);

  const sphere = new T.SphereGeometry(1, 80, 56);
  const centers = worlds.map((w, i) => {
    const group = new T.Group();
    system.add(group);
    const color = new T.Color(w.color);
    const kind =
      {
        earth: 1,
        probes: 5,
        signals: 6,
        genesis: 3,
        mind: 5,
        chronicle: 0,
        culture: 6,
        fears: 4,
        now: 2,
        life: 5,
      }[w.id] ?? i % 7;
    const shader = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        clock,
        tint: { value: color.clone().convertLinearToSRGB() },
        kind: { value: kind },
        highlight: { value: 0 },
      },
    });
    const mesh = new T.Mesh(sphere, shader);
    mesh.rotation.z = (random() - 0.5) * 1.1;
    group.add(mesh);
    const light = glow(group, color, 5.9, kind === 3 ? 0.95 : 0.5);
    if (kind === 3 || w.id === "life") {
      const points = [],
        colors = [];
      for (let j = 0; j < 14000; j++) {
        const a = j * 2.399963,
          y = j / 7000 - 1;
        const r = Math.sqrt(1 - y * y);
        const f =
          1.03 +
          0.028 * Math.sin(18 * y + Math.sin(a * 4) * 2) +
          0.012 * random();
        points.push(f * r * Math.cos(a), f * y, f * r * Math.sin(a));
        colors.push(0.23 + random() * 0.44, 0.6 + y * 0.32, 0.98);
      }
      const shell = new T.BufferGeometry();
      shell.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      shell.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      const particleLayer = new T.Points(
        shell,
        new T.PointsMaterial({
          size: 1.5,
          vertexColors: true,
          depthWrite: false,
          transparent: true,
          opacity: 0.64,
          blending: T.AdditiveBlending,
        }),
      );
      mesh.add(particleLayer);
      for (let j = 0; j < 60; j++) {
        const dot = glow(mesh, 0x9feeff, 0.04 + 0.09 * random());
        dot.position.setFromSphericalCoords(
          1.09,
          Math.acos(2 * random() - 1),
          TWO_PI * random(),
        );
      }
    }
    const rings = new T.Group();
    group.rotation.z = i % 2 ? -0.32 : 0.28;
    group.add(rings);
    rings.rotation.x = 1.19 + (i % 3) * 0.08;
    const multi = ["chronicle", "fears", "mind", "life", "genesis"].includes(
      w.id,
    );
    const count = multi ? 5 : 1;
    for (let j = 0; j < count; j++) {
      const r = 1.26 + j * 0.095;
      const pts = Array.from(
        { length: 129 },
        (_, k) =>
          new T.Vector3(
            r * Math.cos((TWO_PI * k) / 128),
            r * Math.sin((TWO_PI * k) / 128),
            0,
          ),
      );
      const ring = new T.Line(
        new T.BufferGeometry().setFromPoints(pts),
        new T.LineBasicMaterial({
          transparent: true,
          opacity: multi ? 0.25 + 0.1 * (j % 3) : 0.36,
          color,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      );
      rings.add(ring);
    }
    const beacon = glow(rings, 0xbbeaff, 0.16);
    beacon.position.x = 1.26;
    return { group, mesh, light, rings, shader, w };
  });
  const routes = centers.map((a, i) => {
    const b = centers[(i + 1) % centers.length];
    const curve = new T.QuadraticBezierCurve3();
    const mat = new T.LineDashedMaterial({
      color: 0x66b9fd,
      transparent: true,
      opacity: 0.29,
      dashSize: 3,
      gapSize: 5,
      depthWrite: false,
    });
    const track = new T.Line(new T.BufferGeometry(), mat);
    system.add(track);
    const pulse = glow(system, 0x6ce6ff, 10);
    return { a, b, curve, track, pulse };
  });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let width,
    height,
    selected = null,
    intro = false,
    paused = false,
    hover = null;
  let frame = 0,
    last = 0,
    px = 0,
    py = 0,
    zoom = 0;
  const offset = new T.Vector3();
  function place() {
    const mobile = width <= 800;
    const target = selected?.group;
    const x = intro ? (mobile ? 0.5 : 0.7) : mobile ? 0.5 : 0.25;
    const y = intro ? (mobile ? 0.36 : 0.5) : mobile ? 0.2 : 0.48;
    const destination = new T.Vector3((x - 0.5) * width, (0.5 - y) * height, 0);
    const diameter =
      (intro ? 0.54 : mobile ? 0.48 : 0.39) * Math.min(width, height);
    const scale = target ? diameter / (2 * target.scale.x) : 1;
    offset.copy(destination);
    if (target) offset.addScaledVector(target.position, -scale);
    else offset.set(0, 0, 0);
    return scale;
  }
  let goal = 1,
    departing = null;
  function draw(dt, instant = false) {
    const blend =
      instant || paused || reduced.matches ? 1 : 1 - Math.exp(-6 * dt);
    zoom += ((selected ? 1 : 0) - zoom) * blend;
    system.scale.setScalar(T.MathUtils.lerp(system.scale.x, goal, blend));
    system.position.lerp(offset, blend);
    if (system.position.distanceTo(offset) < 2) departing = null;
    const t = clock.value;
    centers.forEach(({ group, mesh, rings, light, w, shader }, i) => {
      group.visible =
        !selected || w === selected.w || w === departing || zoom < 0.52;
      mesh.rotation.y = t * (0.08 + i * 0.005) + i;
      if (mesh.children[0]?.isPoints) {
        const radius = group.scale.x * system.scale.x;
        mesh.children[0].material.opacity = Math.min(
          0.64,
          0.025 + Math.pow(radius / 180, 2),
        );
      }
      rings.rotation.z = t * (0.24 + i * 0.021) + i;
      const over = hover === w;
      shader.uniforms.highlight.value = over ? 1 : 0;
      light.scale.setScalar(over ? 7 : 5.9);
      group.rotation.y = sky.position.x * 0.009;
      group.rotation.x = sky.position.y * 0.008;
    });
    routes.forEach(({ curve, track, pulse }, i) => {
      track.visible = pulse.visible = zoom < 0.6;
      track.material.opacity = 0.29 * Math.max(0, 1 - zoom * 2);
      curve.getPoint((t * 0.086 + i * 0.28) % 1, pulse.position);
    });
    sky.position.x +=
      ((paused || reduced.matches ? 0 : px) - sky.position.x) * blend;
    sky.position.y +=
      ((paused || reduced.matches ? 0 : py) - sky.position.y) * blend;
    dust.position.x = sky.position.x * 0.45;
    dust.position.y = sky.position.y * 0.45;
    renderer.render(scene, camera);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 30) return;
    const dt = Math.min((now - last) / 1000, 0.06);
    last = now;
    clock.value += dt;
    draw(dt);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (paused || reduced.matches) draw(0, true);
    else if (!document.hidden) frame = requestAnimationFrame(tick);
  }
  function reset() {
    width = canvas.clientWidth || innerWidth;
    height = canvas.clientHeight || innerHeight;
    ratio.value = Math.min(2, devicePixelRatio, 2048 / Math.max(width, height));
    renderer.setPixelRatio(ratio.value);
    renderer.setSize(width, height, false);
    Object.assign(camera, {
      left: -width / 2,
      right: width / 2,
      top: height / 2,
      bottom: -height / 2,
    });
    camera.updateProjectionMatrix();
    sky.scale.set(width, height, 1);
    dust.scale.set(width, height, 1);
    centers.forEach(({ w, group }) => {
      group.position.set(
        width * (w.x / 100 - 0.5),
        height * (0.5 - w.y / 100),
        0,
      );
      group.scale.setScalar(
        Math.max(1, (w.size * Math.min(width, height)) / 200),
      );
    });
    routes.forEach(({ a, b, curve, track }, i) => {
      curve.v0.copy(a.group.position);
      curve.v2.copy(b.group.position);
      curve.v1.lerpVectors(curve.v0, curve.v2, 0.5);
      curve.v1.y += Math.sin(i * 9) * height * 0.09;
      track.geometry.dispose();
      track.geometry = new T.BufferGeometry().setFromPoints(
        curve.getPoints(50),
      );
      track.computeLineDistances();
    });
    goal = place();
    draw(0, true);
  }
  function hit(e) {
    if (selected) return null;
    const rect = canvas.getBoundingClientRect();
    return centers.find(
      ({ group }) =>
        Math.hypot(
          group.position.x + width / 2 - e.clientX + rect.left,
          height / 2 - group.position.y - e.clientY + rect.top,
        ) <= Math.max(group.scale.x * 1.24, 21),
    )?.w;
  }
  canvas.addEventListener("pointermove", (e) => {
    px = 20 * (e.clientX / width - 0.5);
    py = 20 * (0.5 - e.clientY / height);
    hover = hit(e);
    canvas.style.cursor = hover ? "pointer" : "";
  });
  canvas.addEventListener("pointerleave", () => {
    hover = null;
    px = py = 0;
  });
  canvas.addEventListener("click", (e) => {
    const world = hit(e);
    if (world) onSelect(world.id);
  });
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", update);
  reset();
  update();
  return {
    reset,
    focus(id) {
      departing = selected?.w;
      intro = id === "intro" || id?.startsWith("intro:");
      selected = centers.find(
        (c) => c.w.id === (intro ? id.split(":")[1] || "genesis" : id),
      );
      hover = null;
      canvas.style.cursor = "";
      if (selected?.w === departing || paused || reduced.matches)
        departing = null;
      goal = place();
      update();
    },
    pause(value) {
      paused = value;
      update();
    },
  };
}
