import { MathUtils, Quaternion, Vector3 } from 'three';
import { floorAt } from './seats';

const { lerp, smootherstep, clamp, radToDeg } = MathUtils;
const eyeHeight = 1.34;
const look = new Vector3();

export function seatEye(seat) {
  // Seat pans extend towards local -Z. Sit just forward of the inclined backrest.
  return new Vector3(
    seat.x - 0.16 * Math.sin(seat.yaw),
    seat.y + eyeHeight,
    seat.z - 0.16 * Math.cos(seat.yaw),
  );
}

function clearance(p) {
  return Math.max(0, floorAt(p.x, p.z) + 1.98 - p.y);
}

// Keep the entire sideways leg above the raked floor, including when crossing
// from one wing to the other. Only rise and descend inside the chosen seat.
export function flightPoint(out, a, b, t) {
  const u = smootherstep(t, 0.13, 0.86);
  const x = lerp(a.x, b.x, u),
    z = lerp(a.z, b.z, u);
  const start = a.y + clearance(a) * smootherstep(t, 0, 0.24);
  const end = b.y + clearance(b) * (1 - smootherstep(t, 0.73, 1));
  const bow = floorAt(x, z) - lerp(floorAt(a.x, a.z), floorAt(b.x, b.z), u);
  return out.set(x, lerp(start, end, u) + bow + 0.21 * Math.sin(Math.PI * u), z);
}

function faceScreen(camera, horizontal, vertical) {
  const point = camera.position;
  // Blend the direction to the centre with the angular bisector of the curved
  // screen. The near edge stays in view even from the first seats by the wall.
  const left = Math.atan2(-11 - point.x, point.z - 1.15);
  const right = Math.atan2(11 - point.x, point.z - 1.15);
  const yaw = lerp(Math.atan2(-point.x, point.z), (left + right) * 0.5, 0.57) + horizontal * 0.145;
  const distance = Math.hypot(point.x, point.z);
  const tilt = Math.atan2(5.5 - point.y, distance) - vertical * 0.092;
  camera.lookAt(look.set(point.x + Math.sin(yaw), point.y + Math.tan(tilt), point.z - Math.cos(yaw)));
}

export function createJourney(camera) {
  const start = new Vector3(),
    rotation = new Quaternion(),
    framing = new Quaternion();
  let destination = null,
    elapsed = 0,
    duration = 0,
    shiftX = 0,
    shiftY = 0,
    fov = 0;
  let current = null;
  return {
    select(seat) {
      if (current === seat) return;
      current = seat;
      // Snapshot the actual rendered pose so a second selection can interrupt a flight.
      start.copy(camera.position);
      rotation.copy(camera.quaternion);
      fov = camera.fov;
      shiftX = camera.projectionMatrix.elements[8];
      shiftY = camera.projectionMatrix.elements[9];
      destination = seat ? seatEye(seat) : null;
      elapsed = 0;
      duration = destination ? 1650 + Math.min(1550, start.distanceTo(destination) * 95) : 2200;
    },
    apply(dt, horizontal, vertical, offsetX, offsetY) {
      if (destination) {
        camera.position.copy(destination);
        faceScreen(camera, horizontal, vertical);
        const near = 1 - smootherstep(destination.z, 5, 16);
        camera.fov = clamp(radToDeg(2 * Math.atan(1.31 / camera.aspect)), 59 + 14 * near, 96);
      }
      elapsed = Math.min(duration, elapsed + dt);
      const t = duration ? elapsed / duration : 1;
      const ease = smootherstep(t, 0, 1);
      if (t < 1) {
        flightPoint(camera.position, start, camera.position, t);
        // Follow the projection through the arc; a pure rotation blend can point
        // at the side wall on diagonal journeys between opposite corners.
        framing.copy(camera.quaternion).slerp(rotation, 1 - ease);
        faceScreen(camera, 0, 0);
        camera.quaternion.slerp(framing, 1 - 0.94 * Math.sin(Math.PI * t) ** 2);
        camera.fov = lerp(fov, camera.fov, ease);
      }
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[8] = lerp(shiftX, destination ? 0 : offsetX, ease);
      camera.projectionMatrix.elements[9] = lerp(shiftY, destination ? -0.055 : offsetY, ease);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      return t < 1;
    },
  };
}
