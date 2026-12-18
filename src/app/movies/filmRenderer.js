import {
  AmbientLight,
  CanvasTexture,
  DirectionalLight,
  Mesh,
  MeshPhongMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';

const width = 480;
const height = 336;
const segments = 36;

// Una sola textura para el acetato, las perforaciones y todos los fotogramas.
// Las imágenes ya están decodificadas por next/image.
function printFilm(ctx, images, active) {
  const size = width * images.length;
  ctx.clearRect(0, 0, size, height);
  ctx.fillStyle = '#211e1a';
  ctx.fillRect(0, 0, size, height);
  ctx.fillStyle = '#ab9476';
  ctx.fillRect(0, 0, size, 3);
  ctx.fillRect(0, height - 3, size, 3);

  images.forEach((image, i) => {
    ctx.save();
    ctx.translate(i * width, 0);
    const selected = i === active;
    const w = width - 24,
      h = height - 94;
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const photoWidth = image.naturalWidth * scale,
      photoHeight = image.naturalHeight * scale;
    ctx.fillStyle = selected ? '#ffb13e' : '#65594c';
    ctx.fillRect(6, 41, w + 12, h + 12);
    // El origen completo evita recortar con píxeles CSS al cambiar el srcset.
    ctx.save();
    ctx.beginPath();
    ctx.rect(12, 47, w, h);
    ctx.clip();
    ctx.filter = 'brightness(128%)';
    ctx.drawImage(
      image,
      12 + (w - photoWidth) * 0.65,
      47 + (h - photoHeight) * 0.38,
      photoWidth,
      photoHeight,
    );
    ctx.restore();
    ctx.fillStyle = selected ? 'rgba(255,172,78,.06)' : 'rgba(5,7,10,.12)';
    ctx.fillRect(12, 47, w, h);
    ctx.fillStyle = selected ? '#ffc25e' : '#b29777';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('0' + (i + 1), 139, height - 14);
    for (let n = 0; n < 8; n++) {
      for (const y of [10, height - 32]) {
        if (n === 2 && y > 10) continue;
        ctx.beginPath();
        ctx.roundRect(n * 60 + 15, y, 30, 22, 4);
        ctx.strokeStyle = '#c1a986';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.restore();
  });
}

export function createStrip(element, images, onLoss) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;
  const count = images.length;
  const print = document.createElement('canvas');
  print.width = width * count;
  print.height = height;
  const ctx = print.getContext('2d');
  if (!ctx || !ctx.roundRect) return null;
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(14, count * 1.065, 0.1, 20);
  camera.position.z = 8;
  const texture = new CanvasTexture(print);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const material = new MeshPhongMaterial({
    map: texture,
    alphaTest: 0.5,
    specular: 0x28241f,
    shininess: 85,
  });
  const geometry = new PlaneGeometry(2 * count, 1.4, count * segments, 6);
  const strip = new Mesh(geometry, material);
  const key = new DirectionalLight(0xffe6c6, 1.65);
  key.position.set(-4, 3, 5);
  const rim = new DirectionalLight(0xc5deff, 1.1);
  rim.position.set(4, -2, 2);
  scene.add(strip, new AmbientLight(0xffffff, 2.4), key, rim);

  let active = images.findIndex((img) => img.parentElement.getAttribute('aria-current') === 'true');
  let center = active;
  let x = 0,
    y = 0,
    targetX = 0,
    targetY = 0;
  let raf = 0,
    previous = 0,
    visible = true;
  const { position, uv } = geometry.attributes;

  // Curva longitudinal y torsión alrededor del eje de arrastre de la película.
  // El fotograma seleccionado avanza hacia la cámara sin desplazar los botones.
  function render() {
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = (uv.getY(i) - 0.5) * 1.32;
      const along = (u - 0.5) * 2 * count;
      const distance = u * count - 0.5 - center;
      const lift = Math.exp(-1.9 * distance * distance);
      const twist = 0.42 * Math.sin(4.6 * (u - 0.5) + x) + y * 0.55;
      const depth = 0.56 * lift - 0.3 * Math.cos(2 * Math.PI * u) + x * along * 0.32;
      const rise = 0.12 * Math.sin(u * 2 * Math.PI - 0.65) + 0.1 * lift + 0.06 * x * along;
      position.setXYZ(i, along * 0.985, rise + v * Math.cos(twist), depth + v * Math.sin(twist));
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    key.position.x = -4 + 5 * x;
    renderer.render(scene, camera);
  }

  function tick(time) {
    raf = 0;
    const k = 1 - Math.exp(-Math.min(time - previous, 40) / 105);
    previous = time;
    center += (active - center) * k;
    x += (targetX - x) * k;
    y += (targetY - y) * k;
    render();
    if (Math.max(Math.abs(center - active), Math.abs(x - targetX), Math.abs(y - targetY)) > 0.002)
      request();
  }
  function request() {
    if (visible && !raf) raf = requestAnimationFrame(tick);
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, element.clientWidth < 350 ? 2 : 1.65);
    renderer.setSize(
      Math.round(element.clientWidth * dpr),
      Math.round(element.clientHeight * dpr),
      false,
    );
    request();
  }
  function select(index) {
    active = index;
    printFilm(ctx, images, index);
    texture.needsUpdate = true;
    request();
  }
  const observer = new ResizeObserver(resize);
  function dispose() {
    visible = false;
    cancelAnimationFrame(raf);
    observer.disconnect();
    canvas.removeEventListener('webglcontextlost', onLoss);
    canvas.remove();
    geometry.dispose();
    texture.dispose();
    material.dispose();
    renderer.dispose();
    if (!gl.isContextLost()) renderer.forceContextLoss();
  }

  try {
    canvas.setAttribute('aria-hidden', 'true');
    canvas.addEventListener('webglcontextlost', onLoss);
    select(active);
    resize();
    render();
    element.appendChild(canvas);
    observer.observe(element);
  } catch (error) {
    dispose();
    throw error;
  }

  return {
    select,
    dispose,
    tilt(dx, dy) {
      targetX = dx;
      targetY = dy;
      request();
    },
    setVisible(value) {
      visible = value;
      if (visible) request();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
  };
}
