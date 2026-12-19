(function () {
  const canvas = document.getElementById("glsl-bg");
  if (!canvas) return;

  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return;

  const vertexSrc = `
    attribute vec2 a_position;
    void main() {
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  const fragmentSrc = `
    precision mediump float;
    uniform vec2 u_resolution;
    uniform vec2 u_mouse;
    uniform float u_time;

    void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution.xy;
      vec2 p = uv * 2.0 - 1.0;
      p.x *= u_resolution.x / max(u_resolution.y, 1.0);

      float t = u_time * 0.25;

      vec2 q = p;
      q.x += 0.35 * sin(q.y * 2.4 + t * 1.4);
      q.y += 0.35 * cos(q.x * 2.1 - t * 1.1);

      float wave = 0.5 + 0.5 * sin(q.x * 2.8 + q.y * 2.0 + t * 1.5);
      wave = pow(wave, 2.2);

      vec2 m = (u_mouse / u_resolution.xy) * 2.0 - 1.0;
      m.x *= u_resolution.x / max(u_resolution.y, 1.0);
      float dist = length(p - m);
      float glow = exp(-dist * 2.4);

      vec3 bg     = vec3(0.043, 0.059, 0.098);
      vec3 cyan   = vec3(0.220, 0.741, 0.973);
      vec3 indigo = vec3(0.506, 0.549, 0.973);

      vec3 col = bg;
      col += mix(indigo, cyan, wave) * (wave * 0.16);
      col += cyan * (glow * 0.14);
      col *= smoothstep(-0.05, 0.45, uv.y);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vs = compile(gl.VERTEX_SHADER, vertexSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fragmentSrc);
  if (!vs || !fs) return;

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  const posLoc = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const resLoc = gl.getUniformLocation(program, "u_resolution");
  const mouseLoc = gl.getUniformLocation(program, "u_mouse");
  const timeLoc = gl.getUniformLocation(program, "u_time");

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (mouse.x === 0 && mouse.y === 0) {
      mouse.x = mouse.tx = canvas.width * 0.72;
      mouse.y = mouse.ty = canvas.height * 0.65;
    }
  }

  window.addEventListener("resize", resize);
  canvas.parentElement.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const dpr = canvas.width / Math.max(rect.width, 1);
    mouse.tx = (e.clientX - rect.left) * dpr;
    mouse.ty = (rect.height - (e.clientY - rect.top)) * dpr;
  });

  resize();

  const start = performance.now();
  function render(now) {
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;

    gl.uniform2f(resLoc, canvas.width, canvas.height);
    gl.uniform2f(mouseLoc, mouse.x, mouse.y);
    gl.uniform1f(timeLoc, (now - start) * 0.001);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
