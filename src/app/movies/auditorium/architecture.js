import { rows, stepHeight, rowDepth } from './seats';
import { BufferGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh } from 'three';

// Parametric surfaces share one buffer per finish, even for the curved joinery.
class Surface {
  points = [];
  uv = [];
  index = [];

  patch(cols, rows, sample) {
    const start = this.points.length / 3;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows;
        this.points.push(...sample(u, v));
        this.uv.push(u, v);
        if (i < cols && j < rows) {
          const a = start + j * (cols + 1) + i,
            b = a + cols + 1;
          this.index.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
  }

  geometry() {
    const geo = new BufferGeometry();
    geo.setIndex(this.index);
    geo.setAttribute('position', new Float32BufferAttribute(this.points, 3));
    geo.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    geo.computeVertexNormals();
    return geo;
  }
}

const tau = 2 * Math.PI;
const arc = (x) => 1.15 * (x / 11) ** 2;

export function buildHall(scene, m, compact) {
  const surfaces = new Map();
  function surface(name) {
    if (!surfaces.has(name)) surfaces.set(name, new Surface());
    return surfaces.get(name);
  }
  // Concave silver screen and a recessed, stepped proscenium.
  surface('screen').patch(80, 1, (u, v) => {
    const x = (u - 0.5) * 22;
    return [x, 2.1 + v * 9.85, arc(x)];
  });
  const band = (name, y, h, z, span = 11.2) =>
    surface(name).patch(80, 1, (u, v) => {
      const x = (u - 0.5) * 2 * span;
      return [x, y + h * v, arc(x) + z];
    });
  band('black', 1.68, 10.76, -0.07, 11.44);
  band('trim', 1.64, 0.3, 0.04);
  band('trim', 12.08, 0.3, 0.04);
  band('black', 0, 1.83, -0.38, 14);
  for (let i = 0; i < 4; i++) {
    const d = i * 0.56,
      h = 1.38 - i * 0.31;
    const edge = (x) => 1.9 + d + 0.55 * arc(x);
    surface('stage').patch(80, 1, (u, v) => {
      const x = (u - 0.5) * 27.8;
      return [x, h, edge(x) - (1 - v) * (i ? 0.56 : 2.34)];
    });
    surface('riser').patch(80, 1, (u, v) => {
      const x = (u - 0.5) * 27.8;
      return [x, h - v * 0.32, edge(x)];
    });
  }

  // Deep pleats with a slight flare at the hem. Separate brass returns at the sides.
  for (const side of [-1, 1]) {
    surface('curtain').patch(210, 24, (u, v) => {
      const fold = u * 10 * tau + 0.4 * Math.sin(u * 19) + 0.23 * Math.sin(v * 3);
      return [
        side * (11.25 + u * 3.35 + 0.17 * v),
        v * 14,
        1.42 + Math.sin(fold) * (0.13 + 0.02 * v) + Math.sin(fold * 2) * 0.026 + 0.5 * u * u,
      ];
    });
    for (const x of [11.11, 11.23]) {
      surface('metal').patch(8, 1, (u, v) => [
        side * (x + 0.035 * Math.cos(u * tau)),
        1 + 12 * v,
        1.2 + 0.034 * Math.sin(u * tau),
      ]);
    }
    for (let bay = 0; bay < 10; bay++) {
      const z = 1.7 + bay * 2.35;
      surface('panel').patch(28, 1, (u, v) => [
        side * (13.9 - 0.38 * Math.sin(u * Math.PI) - 0.08 * u),
        0.3 + v * 13.4,
        z + u * 2.35,
      ]);
      for (const inset of [0, 0.16, 0.245]) {
        surface('metal').patch(6, 1, (u, v) => [
          side * (13.42 - 0.042 * Math.sin(u * tau)),
          0.42 + v * 13.1,
          z + inset + 0.04 * Math.cos(u * tau),
        ]);
      }
      surface('lamp').patch(1, 1, (u, v) => [side * 13.36, 1.53 + v * 10.94, z + 0.04 + u * 0.068]);
      surface('led').patch(1, 1, (u, v) => [side * 13.37, 1 + v * 11.96, z + 0.31 + u * 0.016]);
      for (let j = 0; j < 2; j++) {
        surface('led').patch(1, 1, (u, v) => [side * 13.3, 1.54 + j * 10.98 + 0.022 * v, z + u * 2.35]);
      }
    }
  }

  // Floating ceiling baffles, with a warm line of indirect light behind each lip.
  for (let i = 0; i < 9; i++) {
    const z = 1.1 + i * 2.55;
    const curve = (x) => z + arc(x) * 0.92;
    for (const [name, y, h] of [
      ['roof', 12.84, 0.66],
      ['led', 12.89, 0.078],
      ['metal', 12.82, 0.043],
    ]) {
      surface(name).patch(64, 1, (u, v) => {
        const x = (u - 0.5) * 28;
        return [x, y + h * v, curve(x) + (name === 'roof' ? 0 : 0.02)];
      });
    }
    surface('soffit').patch(64, 1, (u, v) => {
      const x = (u - 0.5) * 28;
      return [x, 12.82 + v * 0.49, curve(x) + v * 2.55];
    });
    for (let j = -9; j <= 9; j++) {
      const x = j * 1.48;
      if (Math.abs(x) < 4 && j % 2) continue;
      surface('lamp').patch(16, 1, (u, v) => [
        x + Math.sin(tau * u) * v * 0.047,
        12.93,
        curve(x) + 0.68 + Math.cos(tau * u) * v * 0.047,
      ]);
    }
  }

  surface('stage').patch(1, 1, (u, v) => [(u - 0.5) * 28, 0, v * 22]);
  const chairs = [];
  for (const seats of rows) {
    const { row, y } = seats[0];
    const curve = (x) => rowDepth(row, x);
    // Curved risers and stair treads, split twice per row at the aisles.
    for (let k = 0; k < 2; k++) {
      const front = (x) => curve(x) - 0.85 + k * 0.615;
      const h = y + stepHeight * 0.5 * k;
      surface('carpet').patch(64, 1, (u, v) => {
        const x = (u - 0.5) * 27;
        return [x, h, front(x) + 0.615 * v];
      });
      surface('black').patch(64, 1, (u, v) => {
        const x = (u - 0.5) * 27;
        return [x, h - 0.155 * v, front(x)];
      });
      for (const center of [-4.84, 4.84, -12.56, 12.56]) {
        for (const sign of [-1, 1]) {
          const offset = center + sign * 0.71;
          surface('lamp').patch(2, 1, (u, v) => {
            const x = offset + sign * (u - 0.5) * 0.24;
            return [x, h + 0.012, front(x) + 0.042 + v * 0.045];
          });
          surface('metal').patch(2, 1, (u, v) => {
            const x = offset + sign * (u - 0.5) * 0.035;
            return [x, h + 0.009, front(x) + v * 0.615];
          });
        }
        surface('led').patch(5, 1, (u, v) => {
          const x = center + (u - 0.5) * 1.58;
          return [x, h + 0.012, front(x) + 0.036 + v * 0.032];
        });
      }
    }
    for (const { x, z, yaw } of seats) {
      const matrix = new Matrix4().makeRotationY(yaw);
      matrix.setPosition(x, y, z);
      chairs.push(matrix);
    }
  }
  for (const [name, s] of surfaces) scene.add(new Mesh(s.geometry(), m[name]));
  buildSeats(scene, m, chairs, compact);
}

// Cross sections of the upholstered parts. The back is bowed towards the viewer
// at its centre, tapers below the shoulder and leans away from the screen.
function buildSeats(scene, m, chairs, compact) {
  function batch(surface, material, transforms = chairs) {
    const seats = new InstancedMesh(surface.geometry(), material, transforms.length);
    transforms.forEach((mat, i) => seats.setMatrixAt(i, mat));
    scene.add(seats);
  }
  const sq = (x, p) => Math.sign(x) * Math.abs(x) ** p;
  const cushion = new Surface();
  const profile = [
    [0.24, 0.6, 0.45],
    [0.29, 0.87, 0.82],
    [0.52, 0.98, 1],
    [0.98, 1, 1],
    [1.13, 0.983, 0.99],
    [1.207, 0.93, 0.95],
    [1.254, 0.848, 0.86],
    [1.285, 0.72, 0.68],
    [1.3, 0.53, 0.45],
    [1.314, 0.23, 0.22],
    [1.316, 0, 0],
  ];
  cushion.patch(compact ? 14 : 24, profile.length - 1, (u, v) => {
    const [y, s, t] = profile[Math.round(v * (profile.length - 1))];
    const x = 0.403 * s * sq(Math.sin(tau * u), 0.64);
    return [x, y, 0.11 + 0.14 * y - 0.44 * x * x + 0.119 * t * sq(Math.cos(tau * u), 0.58)];
  });
  batch(cushion, m.velvet);
  const number = new Surface();
  number.patch(4, 1, (u, v) => {
    const x = (u - 0.5) * 0.216,
      y = 0.985 + v * 0.097;
    return [x, y, 0.11 + 0.14 * y - 0.44 * x * x + 0.122];
  });
  batch(number, m.number);
  // Raised cord follows the shoulders of each backrest.
  const piping = new Surface();
  piping.patch(compact ? 12 : 22, compact ? 2 : 4, (u, v) => {
    const t = (u - 0.5) * Math.PI;
    const offset = 0.008 * Math.cos(v * tau);
    const x = (0.365 + offset) * sq(Math.sin(t), 0.51);
    const y = 0.67 + (0.57 + offset) * sq(Math.cos(t), 0.36);
    return [
      x,
      y,
      0.11 +
        0.14 * y -
        0.44 * x * x +
        0.114 +
        0.006 * Math.sin(v * tau) -
        0.025 * Math.pow(x / 0.365, 8),
    ];
  });
  batch(piping, m.thread);
  const base = new Surface();
  base.patch(compact ? 8 : 14, compact ? 4 : 7, (u, v) => {
    const lat = v * Math.PI - Math.PI / 2;
    return [
      0.375 * sq(Math.sin(tau * u) * Math.cos(lat), 0.46),
      0.46 + 0.115 * sq(Math.sin(lat), 0.52),
      -0.19 + 0.34 * sq(Math.cos(tau * u) * Math.cos(lat), 0.48),
    ];
  });
  batch(base, m.arm);
  const arm = new Surface(),
    cup = new Surface();
  arm.patch(compact ? 8 : 12, compact ? 4 : 6, (u, v) => {
    const t = (v - 0.5) * Math.PI;
    return [
      0.48 + 0.079 * sq(Math.cos(t) * Math.sin(u * tau), 0.36),
      0.425 + 0.295 * sq(Math.sin(t), 0.4),
      -0.105 + 0.346 * sq(Math.cos(t) * Math.cos(u * tau), 0.35),
    ];
  });
  cup.patch(compact ? 8 : 12, 1, (u, v) => [
    0.48 + (0.048 + 0.014 * v) * Math.cos(u * tau),
    0.728,
    -0.287 + (0.048 + 0.014 * v) * Math.sin(u * tau),
  ]);
  const arms = [...chairs];
  for (const mat of chairs) {
    if ([-12, -4, 6].includes(Math.round(mat.elements[12] / 0.96)))
      arms.push(mat.clone().multiply(new Matrix4().makeTranslation(-0.96, 0, 0)));
  }
  batch(arm, m.arm, arms);
  batch(cup, m.metal, arms);
}
