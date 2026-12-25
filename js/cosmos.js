const host = document.querySelector('.cosmos');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector('.motion-toggle');
let paused = motion.matches;
let update = () => {};
function setPaused(value) {
    paused = value;
    document.body.classList.toggle('paused', paused);
    toggle.textContent = paused ? '▷  Play motion' : 'Ⅱ  Pause motion';
    update();
}
toggle.onclick = () => setPaused(!paused);
motion.addEventListener('change', () => setPaused(motion.matches));
setPaused(paused);

async function start() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!gl) return;
    const T = await import('./vendor/three.module.min.js');
    const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true });
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-1.92, 1.92, 1.92, -1.92, .1, 12);
    camera.position.z = 5;
    const world = new T.Group(), globe = new T.Group();
    scene.add(world);
    world.add(globe);
    globe.rotation.z = -.28;
    const tau = Math.PI * 2;
    const at = (a, b, r = 1) => new T.Vector3(
        r * Math.cos(a) * Math.cos(b), r * Math.sin(b), r * Math.sin(a) * Math.cos(b)
    );
    let seed = 29;
    function rand() {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    }
    const time = { value: 0 }, scale = { value: 1 };
    const geometry = new T.BufferGeometry();
    const positions = [], sizes = [];
    // Contour bands follow displaced parallels on the sphere.
    for (let j = 1; j < 154; j++) {
        const lat = Math.PI * (j / 154 - .5);
        const count = Math.round(340 * Math.cos(lat));
        for (let k = 0; k < count; k++) {
            const a = tau * (k + rand() * .4) / count;
            const b = lat + Math.cos(lat) * (.12 * Math.sin(3*a + 5*lat) + .055 * Math.cos(5*a - 6*lat));
            const wave = Math.sin(18 * lat + Math.cos(a * 4));
            positions.push(...at(a,b,1 + .012 * wave + .004 * rand()).toArray());
            sizes.push(.55 + rand() * 1.35 + .32 * wave);
        }
    }
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('size', new T.Float32BufferAttribute(sizes,1));
    globe.add(new T.Points(geometry,new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending,
        uniforms: { time, scale },
        vertexShader: `
            attribute float size;
            uniform float time, scale;
            varying vec3 tint;
            void main() {
                vec3 p = position * (1.0 + .009 * sin(position.y*15.0+time));
                vec4 v = modelViewMatrix * vec4(p,1.);
                float facing = (modelViewMatrix * vec4(position,0.)).z;
                float edge = pow(1.-abs(facing),3.);
                float beam = pow(max(0.,sin(p.y * 8. - time * .8)),8.);
                tint = mix(vec3(.34,.17,1.),vec3(.03,.84,1.),smoothstep(-.9,.8,v.y-v.x*.5));
                tint *= (.42 + edge*.9 + beam*.4) * smoothstep(-.22,.18,facing);
                gl_Position = projectionMatrix * v;
                gl_PointSize = max(1.,size * scale);
            }`,
        fragmentShader: `
            varying vec3 tint;
            void main() {
                float r = length(gl_PointCoord-.5);
                gl_FragColor = vec4(tint,1.-smoothstep(.13,.5,r));
            }`
    })));
    function line(parent, points, color, opacity) {
        parent.add(new T.Line(new T.BufferGeometry().setFromPoints(points),
            new T.LineBasicMaterial({color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
    }
    const sample = fn => Array.from({length:129}, (_,i) => fn(tau*i/128));
    for (let i=0;i<8;i++) {
        const arc = new T.Group();
        arc.rotation.y = Math.PI*i/8;
        globe.add(arc);
        line(arc,sample(a=>new T.Vector3(Math.cos(a),Math.sin(a),0)),0x53bcff,.15);
    }
    for (let i=-4;i<=4;i++) line(globe,sample(a=>at(a,i*.3)),0x439aff,.2);

    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const ctx = sprite.getContext('2d');
    const glow = ctx.createRadialGradient(32,32,0,32,32,32);
    for (const [stop,color] of [[0,'white'],[.12,'white'],[.21,'#8ceeffaa'],[.5,'#388cff44'],[1,'#2462ff00']])
        glow.addColorStop(stop,color);
    ctx.fillStyle = glow;
    ctx.fillRect(0,0,64,64);
    const material = new T.SpriteMaterial({map:new T.CanvasTexture(sprite),blending:T.AdditiveBlending,depthWrite:false});
    function spark(parent,pos,size) {
        const dot = new T.Sprite(material);
        dot.position.copy(pos);
        dot.scale.setScalar(size);
        parent.add(dot);
        return dot;
    }
    // Network arcs follow great-circle directions, with a raised midpoint.
    const nodes = Array.from({length:86},()=>at(rand()*tau, Math.asin(rand()*2-1),1.025));
    const packets = [];
    nodes.forEach((v,i)=>{
        spark(globe,v,i%4===0?.17:.08);
        nodes.slice(i+1).forEach(w=>{
            if (v.distanceTo(w) > .51) return;
            const path = t => v.clone().lerp(w,t).setLength(1.025 + .055*Math.sin(t*Math.PI));
            line(globe,Array.from({length:25},(_,k)=>path(k/24)),0x50cfff,.34);
            if (rand()<.16) packets.push({path,dot:spark(globe,v,.055),phase:rand()});
        });
    });
    const rings = [];
    for (const [radius,tilt,angle,color] of [[1.66,.25,.31,0x4dbeff],[1.72,.26,.31,0x5679ff],[1.42,.39,-.51,0x917cff]]) {
        const plane = new T.Group();
        plane.rotation.z = angle;
        world.add(plane);
        const ring = a => new T.Vector3(radius*Math.cos(a),radius*tilt*Math.sin(a),radius*Math.sqrt(1-tilt*tilt)*Math.sin(a));
        line(plane,sample(ring),color,.46);
        const orbit = new T.Group();
        plane.add(orbit);
        orbit.rotation.x = Math.acos(tilt);
        for (let i=0;i<3;i++) {
            const pos = a=>new T.Vector3(radius*Math.cos(a),radius*Math.sin(a),0);
            const head = i*tau/3;
            spark(orbit,pos(head),i===0?.19:.09);
            for(let k=0;k<10;k++) line(orbit,[pos(head-k*.035),pos(head-(k+1)*.035)],color,1-k*.095);
        }
        rings.push(orbit);
    }
    const dust = new T.BufferGeometry().setFromPoints(Array.from({length:1600},()=>at(rand()*tau,Math.asin(rand()*2-1),1.08+rand()**2*1.1)));
    world.add(new T.Points(dust,new T.PointsMaterial({size:1.4,color:0x69baff,transparent:true,opacity:.48})));
    host.append(canvas);
    host.classList.add("ready");
    let visible = true, frame = 0, previous = 0, x = 0, y = 0;
    const render = () => renderer.render(scene,camera);
    function animate(now) {
        frame = requestAnimationFrame(animate);
        if (now-previous < 32) return;
        time.value += Math.min(now-previous,60)/1000;
        previous = now;
        globe.rotation.y = time.value*.095;
        rings.forEach((r,i)=>r.rotation.z = time.value*(.2+i*.06)+i*2);
        packets.forEach(p=>p.dot.position.copy(p.path((time.value*.35+p.phase)%1)));
        world.rotation.x += (y-world.rotation.x)*.06;
        world.rotation.y += (x-world.rotation.y)*.06;
        render();
    }
    update = () => {
        cancelAnimationFrame(frame);
        if (!paused && visible && !document.hidden) frame=requestAnimationFrame(animate);
    };
    new ResizeObserver(()=>{
        const size = host.clientWidth;
        const ratio = Math.min(devicePixelRatio, 2, 1500/size);
        renderer.setPixelRatio(ratio);
        renderer.setSize(size,size,false);
        scale.value = ratio*size/630;
        render();
    }).observe(host);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(host);
    document.addEventListener('visibilitychange',update);
    document.addEventListener('pointermove',e=>{
        x = (e.clientX/innerWidth-.5)*.45;
        y = (e.clientY/innerHeight-.5)*.35;
    });
    canvas.addEventListener('webglcontextlost',()=>{visible=false;update();canvas.hidden=true;host.classList.remove('ready');});
    canvas.addEventListener('webglcontextrestored',()=>{visible=true;canvas.hidden=false;host.classList.add('ready');render();update();});
    toggle.hidden = false;
    update();
}
start().catch(err=>console.warn('Static planet preview active',err));
