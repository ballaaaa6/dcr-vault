// Adapted from Alphenex Holo Card Pack, https://alphenex.com/lab/holo-card-pack
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const lerp = (start: number, end: number, amount: number) => start + (end - start) * amount;
const smooth = (start: number, end: number, value: number) => {
  const amount = clamp((value - start) / (end - start), 0, 1);
  return amount * amount * (3 - 2 * amount);
};

const rowRotation = [-2.2, -1.2, 0, 1.6, 3];
const rowYaw = [9, 4, 0, -4, -9];
const initialAngles = [230, 210, 200, 175, 130];
const destinations = [[780, 345, -3], [1007, 421, 3], [650, 313, -6], [1104, 324, 5], [953, 216, -2]];

export function cardFlightPose(slot: number, time: number) {
  const destination = destinations[slot];
  const emergence = clamp((time - 0.025 * slot) / 0.3, 0, 1);
  const easedEmergence = 1 - (1 - emergence) ** 3;
  const startX = 963;
  const startY = 605 + slot * 5;
  const emergeX = lerp(startX, destination[0], easedEmergence);
  const emergeY = lerp(startY, destination[1], easedEmergence) - Math.sin(emergence * Math.PI) * 40;
  const progress = clamp((time - 0.3) / 1.15, 0, 1);
  const eased = 1 - (1 - progress) ** 2.3;
  const angle = (180 - 45 * slot + initialAngles[slot] * (1 - eased)) * Math.PI / 180;
  const radiusX = lerp(300, 630, eased);
  const radiusY = 170 * (1 - smooth(0.45, 0.88, progress));
  const centerX = lerp(910, 960, eased);
  const centerY = lerp(470, 528, smooth(0.25, 0.9, progress));
  const flat = smooth(0.52, 1, progress);
  const ringX = lerp(centerX + radiusX * Math.cos(angle), 330 + slot * 315, flat);
  const ringY = centerY + radiusY * Math.sin(angle) + (slot === 0 || slot === 4 ? 6 * flat : 0);
  const transition = smooth(0.24, 0.52, time);
  const depth = Math.sin(angle) * radiusY / 170;
  return {
    x: lerp(emergeX, ringX, transition),
    y: lerp(emergeY, ringY, transition),
    scale: lerp(lerp(0.94, 1.06, easedEmergence), lerp(1.08, 1, smooth(0.55, 1, progress)) + 0.2 * depth, transition),
    rotation: lerp(destination[2] * easedEmergence, lerp(6 * Math.cos(angle), rowRotation[slot], smooth(0.55, 1, progress)), transition),
    yaw: lerp(0, lerp(-Math.cos(angle) * 14, rowYaw[slot], smooth(0.5, 1, progress)), transition),
    pitch: lerp(8 * (1 - easedEmergence), 2, transition),
    depth: lerp(10 - slot, depth * 10 + 10, transition) * (1 - smooth(0.85, 1, progress)) + (10 - Math.abs(slot - 2)) * smooth(0.85, 1, progress)
  };
}
