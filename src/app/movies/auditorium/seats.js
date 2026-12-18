// Shared by the auditorium mesh, the virtual seating chart and the camera only.
export const stepHeight = 0.31;
const pitch = 1.23;
const front = 5.8;
const sag = (x) => 0.013 * x * x;
export const rowDepth = (row, x) => front + row * pitch - sag(x);
export const floorAt = (x, z) => ((z + sag(x) - front) * stepHeight) / pitch;

export const rows = Array.from({ length: 12 }, (_, row) => {
  const letter = String.fromCharCode(65 + row);
  const seats = [];
  for (let col = -12; col <= 12; col++) {
    if (Math.abs(col) === 5) continue;
    const x = col * 0.96;
    const number = seats.length + 1;
    seats.push({
      id: letter + number,
      letter,
      row,
      number,
      section: col < -5 ? 0 : col > 5 ? 2 : 1,
      x,
      y: row * stepHeight,
      z: rowDepth(row, x),
      yaw: x * 0.026,
    });
  }
  return seats;
});
