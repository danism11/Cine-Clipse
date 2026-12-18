import { createJourney } from './journey';
import { CanvasTexture, PerspectiveCamera, Scene, WebGLRenderer, Texture, Vector3 } from 'three';
import { buildHall } from './architecture.js';
import { materials } from './materials.js';
import { createOptics } from './optics.js';

export function createAuditorium(element, images, initial, onLoss) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'default',
    failIfMajorPerformanceCaveat: true,
  });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context });
  const scene = new Scene();
  const compact = window.matchMedia('(pointer:coarse)').matches || navigator.deviceMemory <= 4;
  const smallScreen = window.matchMedia('(max-width: 760px)');
  const host = element.closest('.spotlight') || element;
  const palette = document.createElement('canvas');
  palette.width = 16;
  palette.height = 9;
  const sampler = palette.getContext('2d', { willReadFrequently: true });
  const camera = new PerspectiveCamera(55, 1, 0.1, 50);
  const journey = createJourney(camera);
  // Downsample once for GPU memory. Sample the same exposure for the reflected light.
  const frames = images.map((img) => {
    const bitmap = document.createElement('canvas');
    const aspect = img.naturalWidth / img.naturalHeight;
    bitmap.width = Math.min(
      compact ? 1152 : 1920,
      Math.floor(renderer.capabilities.maxTextureSize * 0.8 * Math.min(1, aspect)),
    );
    bitmap.height = Math.round(bitmap.width / aspect);
    bitmap.getContext('2d', { alpha: false }).drawImage(img, 0, 0, bitmap.width, bitmap.height);
    const texture = new Texture(bitmap);
    texture.needsUpdate = true;
    sampler.drawImage(bitmap, 0, 0, 16, 9);
    const pixels = sampler.getImageData(0, 0, 16, 9).data;
    const color = new Vector3();
    for (let i = 0; i < pixels.length; i += 4) {
      color.x += pixels[i];
      color.y += pixels[i + 1];
      color.z += pixels[i + 2];
    }
    color.multiplyScalar(1 / (16 * 9 * 255));
    const intensity = Math.min(1.37, 0.37 + color.length() * 1.28);
    color.normalize().multiplyScalar(intensity);
    return { texture, aspect, color };
  });
  const numbers = document.createElement('canvas');
  numbers.width = 768;
  numbers.height = 256;
  const ctx = numbers.getContext('2d');
  for (let i = 0; i < 23; i++) {
    const x = (i % 6) * 128,
      y = 192 - Math.floor(i / 6) * 64;
    ctx.beginPath();
    ctx.roundRect(x + 5, y + 5, 118, 54, 23);
    ctx.fillStyle = '#241917';
    ctx.fill();
    ctx.strokeStyle = '#e99c4f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffe3a5';
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px Arial';
    ctx.fillText(String(i + 1).padStart(2, '0'), x + 64, y + 46);
  }
  const uniforms = {
    labels: { value: new CanvasTexture(numbers) },
    first: { value: frames[initial].texture },
    second: { value: frames[initial].texture },
    ratioA: { value: 2.39 },
    ratioB: { value: 2.39 },
    fade: { value: 0 },
    house: { value: 1 },
    flash: { value: 0 },
    phase: { value: 0 },
    spill: { value: new Vector3(0.49, 0.74, 0.87) },
  };
  const mat = materials(uniforms);
  buildHall(scene, mat, compact);
  const optics = createOptics(renderer, camera, uniforms, compact);
  canvas.setAttribute('aria-hidden', 'true');
  element.appendChild(canvas);

  let active = initial,
    from = initial,
    visible = true,
    disposed = false;
  let width = 0,
    height = 0,
    quality = 1,
    requestId = 0,
    lastTime = 0;
  let enter = 0,
    change = 1,
    slow = 0;
  const target = { horizontal: 0, vertical: 0, scroll: 0, view: 0 };
  const position = { ...target };
  let drag = null;
  let touchLook = false;
  const shot = (index) => [4.5, 1.4, 6.1][index] ?? 4.5;
  let angle = shot(initial);
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const smooth = (value) => value * value * (3 - 2 * value);
  const mix = (a, b, k) => a + (b - a) * k;
  function size() {
    width = element.clientWidth;
    height = element.clientHeight;
    if (!width || !height) return;
    const dpr =
      quality *
      Math.min(
        window.devicePixelRatio || 1,
        compact ? 1.55 : 1.4,
        Math.sqrt((compact ? 780000 : 2180000) / (width * height)),
      );
    const w = Math.round(width * dpr),
      h = Math.round(height * dpr);
    renderer.setSize(w, h, false);
    optics.resize(w, h);
    schedule();
  }
  function film() {
    uniforms.first.value = frames[from].texture;
    uniforms.second.value = frames[active].texture;
    uniforms.ratioA.value = frames[from].aspect;
    uniforms.ratioB.value = frames[active].aspect;
    uniforms.fade.value = smooth(Math.min(1, change * 1.72));
    uniforms.flash.value = Math.sin(Math.PI * uniforms.fade.value);
    uniforms.spill.value.copy(frames[from].color).lerp(frames[active].color, uniforms.fade.value);
  }
  function compose(dt = 0) {
    const { horizontal, vertical, scroll, view } = position;
    const aspect = width / height;
    const phone = smallScreen.matches;
    // Travel over the last row, then ease into the aisle as the house lights dim.
    const reveal = 1 - smooth(enter);
    uniforms.house.value = 1 - smooth(clamp((enter - 0.12) / 0.74));
    const dolly = Math.sin(Math.PI * change) ** 2;
    const pan = horizontal * (phone ? 0.42 : 0.78 + view * 2.7);
    const x =
      mix(phone ? angle * 0.2 : angle, phone ? 0 : 0.32, view) +
      pan -
      reveal * (phone ? 1.8 : 4.15) -
      scroll * 2.8;
    const y = 5.6 + 0.37 * vertical - 0.87 * scroll - 0.4 * view - 0.6 * reveal + 0.14 * dolly;
    const z = 19 + 3.9 * reveal - 5.8 * scroll - 3.1 * view - (0.85 - view * 0.42) * dolly;
    camera.position.set(x, y, z);
    camera.lookAt(pan * 0.37, y + 0.28 * vertical, 0);
    camera.aspect = aspect;
    // Off-axis framing preserves verticals and keeps the projection away from the copy.
    // At tablet widths the facts and the action buttons need a wider left margin.
    const tablet = clamp((1210 - width) / 425);
    const normal = phone
      ? Math.min(0.86, 1.175 / aspect)
      : Math.min(0.525 - 0.035 * tablet, 1.02 / aspect);
    const coverage = mix(
      normal,
      phone ? Math.min(0.775, 0.99 / aspect) : Math.min(0.63, 1.1 / aspect),
      view,
    );
    camera.fov = (2 * Math.atan(11.25 / (19 * coverage * aspect)) * 180) / Math.PI;
    const offsetX = phone ? 0 : -(0.302 + 0.06 * tablet) * (1 - view) * (1 - scroll * 0.65);
    const offsetY = (phone ? 0.051 - 0.12 * view : 0.004 + 0.144 * view) - 0.08 * scroll;
    const travelling = journey.apply(dt, horizontal, vertical, offsetX, offsetY);
    uniforms.phase.value = change * 1.5 + enter * 1.2 + scroll + horizontal * 0.6;
    film();
    optics.render(scene);
    return travelling;
  }

  function schedule() {
    if (visible && !requestId && !disposed) requestId = requestAnimationFrame(tick);
  }
  function tick(time) {
    requestId = 0;
    if (!visible || disposed || !width || !height) return;
    const elapsed = lastTime ? time - lastTime : 16;
    // Skip redundant frames on high-refresh displays while keeping the same travel time.
    if (elapsed < 1000 / 75 - 0.5) return schedule();
    lastTime = time;
    // Do not mistake the first shader compilation or a paused tab for slow hardware.
    if (elapsed > 34 && elapsed < 250 && enter > 0.35 && quality > 0.69) {
      if (++slow >= 10) {
        quality *= 0.82;
        slow = 0;
        size();
      }
    } else if (elapsed < 24) slow = Math.max(slow - 1, 0);
    const dt = Math.min(90, elapsed);
    enter = clamp(enter + dt / (target.view ? 680 : 2480));
    change = clamp(change + dt / 1170);
    let moving = enter < 1 || change < 1;
    for (const key of Object.keys(position)) {
      const ease = key === 'view' ? 265 : key === 'scroll' ? 108 : touchLook ? 75 : 190;
      position[key] = mix(position[key], target[key], 1 - Math.exp(-dt / ease));
      if (Math.abs(position[key] - target[key]) < 0.001) position[key] = target[key];
      else moving = true;
    }
    const nextAngle = shot(active);
    angle = mix(angle, nextAngle, 1 - Math.exp(-dt / 255));
    if (Math.abs(angle - nextAngle) > 0.006) moving = true;
    else angle = nextAngle;
    if (compose(dt) || moving) schedule();
    else lastTime = 0;
  }
  function startDrag(event) {
    if (!visible || event.pointerType !== 'touch' || !event.target.matches('.room-look')) return;
    if (!event.isPrimary) {
      drag = null;
      return;
    }
    event.target.setPointerCapture(event.pointerId);
    const span = Math.min(width, height, window.innerHeight);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, scale: 2.4 / Math.max(300, span) };
    touchLook = true;
  }
  function endDrag(event) {
    if (drag?.id === event.pointerId) drag = null;
  }
  function leave(event) {
    // Touch pointers also fire pointerleave on release. Keep their last aim.
    if (event.pointerType !== 'touch' && !drag) reset();
  }
  function point(event) {
    if (drag && event.pointerId === drag.id) {
      // Integrate deltas so reversing at a limit responds immediately.
      const limit = (value) => Math.max(-1, Math.min(1, value));
      target.horizontal = limit(target.horizontal + (event.clientX - drag.x) * drag.scale);
      target.vertical = limit(target.vertical + (event.clientY - drag.y) * drag.scale);
      drag.x = event.clientX;
      drag.y = event.clientY;
      schedule();
      return;
    }
    if (
      !visible ||
      drag ||
      event.pointerType === 'touch' ||
      event.target.closest('dialog, .slide-bar, .seat-tools')
    )
      return;
    touchLook = false;
    const rect = element.getBoundingClientRect();
    target.horizontal = clamp((event.clientX - rect.left) / rect.width) * 2 - 1;
    target.vertical = clamp((event.clientY - rect.top) / rect.height) * 2 - 1;
    schedule();
  }
  function reset() {
    drag = null;
    touchLook = false;
    target.horizontal = 0;
    target.vertical = 0;
    schedule();
  }
  function travel() {
    if (!visible) return;
    target.scroll = clamp(-host.getBoundingClientRect().top / Math.max(1, host.clientHeight));
    schedule();
  }
  const observer = new ResizeObserver(size);
  function dispose() {
    disposed = true;
    cancelAnimationFrame(requestId);
    observer.disconnect();
    window.removeEventListener('scroll', travel);
    host.removeEventListener('pointermove', point);
    host.removeEventListener('pointerdown', startDrag);
    host.removeEventListener('pointerleave', leave);
    for (const type of dragEndEvents) host.removeEventListener(type, endDrag);
    canvas.removeEventListener('webglcontextlost', onLoss);
    canvas.remove();
    scene.traverse((obj) => {
      obj.geometry?.dispose();
      if (obj.isInstancedMesh) obj.dispose();
    });
    for (const material of Object.values(mat)) material.dispose();
    for (const frame of frames) frame.texture.dispose();
    uniforms.labels.value.dispose();
    optics.dispose();
    renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
  }
  const dragEndEvents = ['pointerup', 'pointercancel', 'lostpointercapture'];
  try {
    canvas.addEventListener('webglcontextlost', onLoss);
    host.addEventListener('pointermove', point, { passive: true });
    host.addEventListener('pointerdown', startDrag, { passive: true });
    host.addEventListener('pointerleave', leave);
    for (const type of dragEndEvents) host.addEventListener(type, endDrag);
    window.addEventListener('scroll', travel, { passive: true });
    observer.observe(element);
    size();
    travel();
    position.scroll = target.scroll;
    compose();
  } catch (error) {
    dispose();
    throw error;
  }
  return {
    select(i) {
      if (i === active) return;
      if (change > 0.25) from = active;
      active = i;
      change = 0;
      schedule();
    },
    setSeat(seat) {
      journey.select(seat);
      reset();
    },
    setView(value) {
      target.view = value ? 1 : 0;
      reset();
    },
    setVisible(value) {
      visible = value;
      if (visible) travel();
      else {
        drag = null;
        cancelAnimationFrame(requestId);
        requestId = 0;
        lastTime = 0;
      }
    },
    dispose,
  };
}
