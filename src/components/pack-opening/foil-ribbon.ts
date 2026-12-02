// Adapted from Alphenex Holo Card Pack, https://alphenex.com/lab/holo-card-pack
export type RibbonPoint = {x: number; y: number; previousX: number; previousY: number};
export type Ribbon = {points: RibbonPoint[]; segmentLength: number; held: boolean};

export function createFoilRibbon(x: number, y: number, width: number): Ribbon {
  const count = 24;
  const segmentLength = width / (count - 1);
  const points = Array.from({length: count}, (_, index) => {
    const pointX = x - index * segmentLength;
    return {x: pointX, y, previousX: pointX, previousY: y};
  });
  return {points, segmentLength, held: true};
}

export function updateFoilRibbon(ribbon: Ribbon, dt: number, anchor: {x: number; y: number} | null) {
  if (!anchor) ribbon.held = false;
  const damping = ribbon.held ? 0.975 : Math.exp(-2.2 * dt);
  for (const point of ribbon.points) {
    const velocityX = (point.x - point.previousX) * damping;
    const velocityY = (point.y - point.previousY) * damping;
    point.previousX = point.x;
    point.previousY = point.y;
    point.x += velocityX;
    point.y += velocityY + 2600 * dt * dt;
  }
  for (let iteration = 0; iteration < 12; iteration++) {
    for (let index = 1; index < ribbon.points.length; index++) {
      const previous = ribbon.points[index - 1], current = ribbon.points[index];
      const dx = current.x - previous.x, dy = current.y - previous.y;
      const distance = Math.hypot(dx, dy) || 1;
      const correction = (distance - ribbon.segmentLength) / distance;
      if (index === 1 && ribbon.held) {
        current.x -= dx * correction;
        current.y -= dy * correction;
      } else {
        previous.x += dx * correction * 0.5;
        previous.y += dy * correction * 0.5;
        current.x -= dx * correction * 0.5;
        current.y -= dy * correction * 0.5;
      }
    }
    for (let index = 2; index < ribbon.points.length; index++) {
      const previous = ribbon.points[index - 2], current = ribbon.points[index];
      const dx = current.x - previous.x, dy = current.y - previous.y;
      const distance = Math.hypot(dx, dy) || 1;
      const minimum = ribbon.segmentLength * 1.82;
      if (distance < minimum) {
        const correction = (distance - minimum) / distance * 0.25;
        previous.x += dx * correction;
        previous.y += dy * correction;
        current.x -= dx * correction;
        current.y -= dy * correction;
      }
    }
    if (ribbon.held && anchor) {
      ribbon.points[0].x = anchor.x;
      ribbon.points[0].y = anchor.y;
    }
  }
}
