function createPaddleReel(shot) {
  'use strict';
  const firstFlip = 3.75, flipInterval = 4.25;
  const ids = [
    "omni-e",
    "perseus-pro-v",
    "franklin-whip-dynasty-14mm",
    "franklin-whip-hybrid-14mm",
    "luzz-inferno2-m3-tama",
    "m105",
    "q2-w",
    "loco-e"
  ];
  const canvas = shot.querySelector('canvas');
  const video = shot.querySelector('video');
  let gpu, models, started = false, playing = false, fallback = false;
  let time = 0, pass = 0, lastStart = -1, deck = [], previous = [];
  function deal() {
    if (!deck.length) {
      deck = ids.slice();
      for (let i = deck.length-1; i > 0; i--) {
        const j = Math.floor(Math.random()*(i+1));
        [deck[i],deck[j]] = [deck[j],deck[i]];
      }
      // Start each new deck with two models absent from the previous pass.
      for (let i = 0; i < 2; i++) {
        if (!previous.includes(deck[i])) continue;
        const j = deck.findIndex((id,k) => k >= 2 && !previous.includes(id));
        [deck[i],deck[j]] = [deck[j],deck[i]];
      }
    }
    const group = deck.splice(0,4);
    previous = group;
    return group;
  }

  function startVideo() {
    // The backup loop has eight entry points, spaced by one turn.
    lastStart = lastStart < 0 ? Math.floor(8*Math.random()) : (lastStart+1+Math.floor(7*Math.random()))%8;
    if (!video.hasAttribute('src')) video.src = video.dataset.src;
    if (video.readyState > 0) video.currentTime = lastStart * flipInterval;
    video.muted = true;
    canvas.hidden = true;
    video.hidden = false;
  }
  video.addEventListener('loadedmetadata', () => {
    if (lastStart >= 0) video.currentTime = lastStart * flipInterval;
  }, { once: true });

  function useVideo() {
    if (fallback) return;
    fallback = true;
    gpu = null;
    models = null;
    if (started) startVideo();
  }
  canvas.addEventListener('webglcontextlost', () => {
    useVideo();
    if (playing) video.play().catch(() => {});
  });

  async function start() {
    const token = ++pass;
    started = true;
    time = 0;
    models = null;
    if (!window.DecompressionStream || !window.createImageBitmap) fallback = true;
    if (fallback) {
      startVideo();
      return;
    }
    try {
      gpu = gpu || renderer(canvas);
      const group = deal();
      const ready = await Promise.all(group.map(gpu.load));
      if (token !== pass || fallback) return;
      models = ready;
      canvas.hidden = false;
      gpu.frame(models, time);
      // Keep the poster behind the canvas during its first fade-in.
    } catch (error) {
      if (token === pass) useVideo();
    }
  }
  function frame(dt) {
    if (!playing) return;
    time += dt;
    if (models) gpu.frame(models, time);
  }
  function reset() {
    ++pass;
    started = false;
    models = null;
    time = 0;
  }
  async function play() {
    playing = true;
    if (!started) await start();
    if (playing && fallback) return video.play();
  }
  function pause() {
    playing = false;
    video.pause();
  }

  // The reel draws the lab meshes in four vertical slots, then places two of
  // them over the ribbon. Only a turning paddle needs a second slot and blur.
  const meshVertex = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 position;
  layout(location=1) in vec3 normal;
  layout(location=2) in vec2 texcoord;
  uniform float height;
  uniform vec4 turn;
  out vec3 P, N;
  out vec2 uv;
  vec3 rotate(vec3 v) {
    vec2 xz = mat2(turn.x,-turn.y,turn.y,turn.x)*v.xz;
    return vec3(xz.x,mat2(turn.z,turn.w,-turn.w,turn.z)*vec2(v.y,xz.y));
  }
  void main() {
    P = rotate(position/40000.0 - vec3(0.,height*.5,0.));
    N = rotate(normal);
    uv = texcoord;
    gl_Position = vec4(P.xy*vec2(4.,2.)*(.976/(height+.074)), -P.z*2., 1.);
  }`;

  const meshFragment = `#version 300 es
  precision highp float;
  in vec3 P,N;
  in vec2 uv;
  uniform sampler2D paint, foil;
  uniform vec3 tint;
  uniform vec4 finish;
  uniform bool mapped;
  out vec4 color;
  void main(){
    vec3 base = tint*pow(texture(paint,uv).rgb,vec3(2.2));
    vec3 v = normalize(vec3(0.,0.,1.2)-P), n = normalize(N);
    if(dot(v,n)<0.) n=-n;
    vec3 l = normalize(vec3(-.485,.879,.6));
    vec2 rm = mapped ? texture(foil,uv).gb : finish.xy;
    float rough=rm.x, metal=rm.y;
    vec3 r=reflect(-v,n);
    vec2 strip=(r.xy-vec2(-.18,.66))/vec2(.82,.043+.24*rough);
    float light=exp(-dot(strip,strip));
    float edge=(r.z+.16)/(.065+.16*rough);
    float key=.18+1.7*light+.64*smoothstep(.24,.94,r.y)+.62*exp(-edge*edge);
    float fresnel=pow(max(0.,1.-dot(v,n)),5.);
    float diffuse=max(0.,dot(n,l));
    vec3 f=mix(vec3(.038),base,metal);
    vec3 shade=base*((.77+.10*n.y)*(1.-.26*metal)+.43*diffuse*(1.-.35*metal));
    shade+=key*(f+(1.-f)*fresnel*.35)*(1.-.48*rough)*(.98-.55*rough);
    float spec=max(0.,dot(n,normalize(v+l)));
    shade+=pow(spec,mix(160.,7.,rough*rough))*f*(.9*(1.-rough));
    if(finish.z>.5) shade=base*(.8+.36*diffuse+.12*max(n.y,0.))+vec3(.00075+.0025*pow(spec,9.));
    if(finish.w>.5) {
      float peak=max(shade.r,max(shade.g,shade.b)), excess=max(0.,peak-.75);
      shade*=(min(peak,.75)+excess/(1.+4.*excess))/max(peak,.000001);
    }
    color=vec4(pow(clamp(shade,0.,1.),vec3(1./2.2)),1.);
  }`;

  const stageVertex = `#version 300 es
  out vec2 point;
  void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    point=p*vec2(2.,1.);
    gl_Position=vec4(2.*p-1.,0.,1.);
  }`;

  const stageFragment = `#version 300 es
  precision highp float;
  in vec2 point;
  out vec4 color;
  uniform sampler2D slots;
  uniform float phase;
  uniform vec4 leftPose, rightPose;
  vec3 ribbon(vec2 p) {
    p-=vec2(1.,.5);
    float x=p.x, y=p.y-.28*x+.063*sin(6.*x+phase)+.024*cos(9.*x-2.*phase);
    float spread=.009+.057*abs(sin(5.4*x+phase));
    float z=y/spread;
    float thread=.5+.5*cos(z*37.7)*(1.-smoothstep(.2,.55,fwidth(z)*6.));
    float band=exp(-z*z)*(.19+.42*thread*thread);
    vec3 hue=mix(vec3(.015,.71,.95),vec3(.54,.19,1.),smoothstep(-.64,.64,x));
    float beam=.27*exp(-39.*y*y)+band;
    float cloud=exp(-13.*p.y*p.y-3.*x*x);
    return vec3(.055,.085,.23)*cloud+hue*beam*(1.-smoothstep(.18,.95,abs(x)));
  }
  vec4 layer(vec2 p, float slot, float blur){
    vec2 tex=vec2((p.x+.25+.5*slot)*.5,p.y+.5);
    if(blur<.0001) return texture(slots,tex);
    // A short shutter across the blade, perpendicular to the grip. The
    // background, other paddle and face-on frames stay tack sharp.
    vec4 sum=vec4(0.);
    for(int i=-5;i<=5;i++){
      float k=float(i);
      sum+=texture(slots,tex+vec2(k*blur*.10,0.))*(6.-abs(k));
    }
    return sum/36.;
  }
  vec4 paddle(float slot, vec2 offset, vec4 pose){
    float c=cos(pose.x), s=sin(pose.x);
    vec2 p=mat2(c,s,-s,c)*(point-offset-vec2(0.,pose.y));
    if(abs(p.x)>.247 || abs(p.y)>.49) return vec4(0.);
    if(pose.z>=1.) return layer(p,slot+2.,pose.w);
    vec4 a=layer(p,slot,pose.w);
    if(pose.z<=0.) return a;
    return mix(a,layer(p,slot+2.,pose.w),pose.z);
  }
  void main(){
    vec3 rgb=ribbon(point);
    vec4 a=paddle(0.,vec2(.73,.54),leftPose);
    vec4 b=paddle(1.,vec2(1.23,.428),rightPose);
    rgb=rgb*(1.-a.a)+a.rgb;
    color=vec4(rgb*(1.-b.a)+b.rgb,1.);
  }`;

  // See scripts/build-reel-models.cjs for the matching export format.
  async function readModel(id) {
    const response = await fetch('assets/paddles/' + id + '.bin');
    if (!response.ok) throw Error('Missing reel model ' + id);
    const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
    const buffer = await new Response(stream).arrayBuffer();
    const size = new DataView(buffer).getUint32(0, true);
    const info = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)));
    let offset = 4 + ((size + 3) & ~3);
    function unpack(length, stride) {
      const input = new Int16Array(buffer, offset, length);
      const values = new Int16Array(length);
      offset += 2 * length;
      let pos = 0;
      for (let c = 0; c < stride; c++) {
        let value = 0;
        for (let i = c; i < length; i += stride) values[i] = (value += input[pos++]);
      }
      return values;
    }
    const vertices = unpack(info.vertices * 8, 8);
    const indices = unpack(info.indices, 3);
    const images = await Promise.all(info.textures.map(bytes => {
      const webp = new Blob([new Uint8Array(buffer, offset, bytes)], { type: 'image/webp' });
      offset += bytes;
      return createImageBitmap(webp, { colorSpaceConversion: 'none' });
    }));
    return { ...info, vertices, indices, images };
  }

  function renderer(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
    if (!gl) throw Error('WebGL 2 unavailable');
    function program(vertex, fragment, uniforms) {
      const handle = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(handle, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(handle);
      if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(handle));
      const program = { handle };
      for (const key of uniforms) program[key] = gl.getUniformLocation(handle, key);
      return program;
    }
    const mesh = program(meshVertex, meshFragment, ['height','turn','tint','finish','mapped','foil']);
    const stage = program(stageVertex, stageFragment, ['phase','leftPose','rightPose']);
    const cache = new Map();
    const anis = gl.getExtension('EXT_texture_filter_anisotropic');
    function texture() {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    }
    const atlas = texture();
    const white = texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255,255,255,255]));
    async function upload(id) {
      const {height, parts, vertices, indices, images} = await readModel(id);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      for (const [i, size, offset] of [[0,3,0], [1,3,6], [2,2,12]]) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, size, gl.SHORT, i !== 0, 16, offset);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      const textures = images.map(image => {
        const tex = texture();
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        image.close();
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        if (anis) gl.texParameterf(gl.TEXTURE_2D, anis.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(anis.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        return tex;
      });
      return {height, vao, parts, textures};
    }
    function load(id) {
      if (!cache.has(id)) cache.set(id, upload(id));
      return cache.get(id);
    }
    function draw(model, slot, yaw, pitch) {
      const h = canvas.height;
      gl.viewport(slot * h / 2, 0, h / 2, h);
      gl.bindVertexArray(model.vao);
      gl.uniform1f(mesh.height, model.height);
      gl.uniform4f(mesh.turn, Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch));
      let start = 0;
      for (const part of model.parts) {
        const [r,g,b] = part.color, light = part.inner ? .52 : 1;
        gl.uniform3f(mesh.tint, r*light, g*light, b*light);
        gl.uniform4f(mesh.finish, part.rough, part.metal, +part.wrap, +part.guard);
        gl.uniform1i(mesh.mapped, part.map >= 0);
        if (part.map >= 0) {
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, model.textures[part.map]);
          gl.activeTexture(gl.TEXTURE0);
        }
        gl.bindTexture(gl.TEXTURE_2D, model.textures[part.tex] || white);
        gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, start);
        start += part.count * 2;
      }
    }
    function frame(models, time) {
      const h = Math.min(960, Math.max(320, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio) / 4) * 2));
      if (canvas.height !== h) {
        canvas.width = 2*h;
        canvas.height = h;
        gl.bindTexture(gl.TEXTURE_2D, atlas);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2*h, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      gl.useProgram(mesh.handle);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(mesh.foil, 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, white);
      gl.activeTexture(gl.TEXTURE0);
      const phase = time * Math.PI / 6;
      const poses = [];
      for (let j = 0; j < 2; j++) {
        // Both meshes follow one continuous rotation. Only the narrow, edge-on
        // interval blends the handles and rails of the two different paddles.
        const dt = time - (firstFlip + j * flipInterval);
        const spin = smooth(-.85, .85, dt);
        const mix = smooth(-.115, .115, dt);
        const shutter = 1 - smooth(.035, .34, Math.abs(dt));
        const sway = .21*Math.sin(2*phase + 2*j) + .08*(j ? 1 : -1);
        const yaw = Math.PI*spin + sway*smooth(.05,.82,Math.abs(dt));
        const pitch = (-.20+.16*Math.sin(2*phase+j)) * smooth(0,.85,Math.abs(dt));
        if (mix < 1) draw(models[j], j, yaw, pitch);
        if (mix > 0) draw(models[j+2], j+2, yaw-Math.PI, pitch);
        poses.push([.60+.024*Math.sin(2*phase+j), -.012*Math.sin(2*phase+2*j), mix, shutter*.019]);
      }
      // Copy the antialiased slots before replacing them with the finished frame.
      gl.bindVertexArray(null);
      gl.disable(gl.DEPTH_TEST);
      gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, 2*h, h);
      gl.useProgram(stage.handle);
      gl.viewport(0, 0, 2*h, h);
      gl.uniform1f(stage.phase, phase);
      gl.uniform4fv(stage.leftPose, poses[0]);
      gl.uniform4fv(stage.rightPose, poses[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return {load, frame};
  }

  function smooth(from, to, t) {
    const x = Math.min(1, Math.max(0, (t-from)/(to-from)));
    return x*x*(3-2*x);
  }

  return { play, pause, frame, reset };
}
