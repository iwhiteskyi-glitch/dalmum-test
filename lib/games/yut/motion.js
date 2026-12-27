// 윷판 위 말과 윷가락이 어떻게 움직이는지: "몇 밀리초에 어디, 어느 쪽, 얼마나 크게"의 목록을 만든다.
// 그리는 부품은 이 목록을 그대로 따라가기만 한다 (components/games/YutBoard.js · YutSticks.js).
import { CAUGHT_MS, landMs, LEAD_MS, legsOf, STICK_LANDS_MS } from "./timing.js";
import { HOME, isOnBoard, spotOf, WAITING } from "./yut.js";
import { EXIT_AT, headingFrom, lotOf, pointOf, restHeading, slotShift, SPOT_AT, stackShift, turnTo } from "./layout.js";
/** 판 위의 말, 주기장의 말 크기 */
export const PIECE_SIZE = 122;
export const SLOT_SIZE = 82;
/** 같은 자리에 업힌 말들 가운데 아래에서 몇 번째인지 */
const stackIndex = (mine, k) => {
  const spot = spotOf(mine[k]);
  return mine.slice(0, k).filter((place) => isOnBoard(place) && spotOf(place) === spot).length;
};
/** 멈춰 있는 말의 모습. me는 이 화면에서 보는 편 (주기장이 오른쪽에 온다) */
export function poseOf(sides, side, k, me) {
  const mine = sides[side];
  const place = mine[k];
  if (place === HOME) return { x: EXIT_AT[0], y: EXIT_AT[1], turn: 135, size: PIECE_SIZE, alpha: 0 };
  if (!isOnBoard(place)) {
    const [x, y] = lotOf(side, me, sides.length);
    const [dx, dy] = slotShift(k, mine.length);
    return { x: x + dx, y: y + dy, turn: 0, size: SLOT_SIZE, alpha: 1 };
  }
  const [x, y] = SPOT_AT[spotOf(place)];
  const [dx, dy] = stackShift(stackIndex(mine, k));
  return { x: x + dx, y: y + dy, turn: restHeading(place), size: PIECE_SIZE, alpha: 1 };
}
const samePose = (a, b) => a.x === b.x && a.y === b.y && a.turn === b.turn && a.size === b.size;
/** 처음과 끝이 부드러운 속도 */
const ease = (f) => f * f * (3 - 2 * f);
const mix = (a, b, f) => a + (b - a) * f;
/** 말의 이름표 (편-번호) */
export const pieceKey = (side, k) => `${side}-${k}`;
/**
 * 말을 움직이는 일 하나의 연출: 모습이 바뀌는 말마다 목록 하나.
 * 움직인 말은 길을 따라 한 칸씩, 잡힌 말은 빙글 돌며 주기장으로, 업힌 말은 자리를 살짝 비켜 준다
 */
export function moveFrames(before, after, event, me) {
  const all = new Map();
  const land = landMs(event);
  const spot = spotOf(event.to);
  const first = before[event.side].indexOf(event.from);
  before.forEach((places, side) =>
    places.forEach((place, k) => {
      if (after[side].length === 0) return;
      const a = poseOf(before, side, k, me);
      const b = poseOf(after, side, k, me);
      const moving = side === event.side && (event.from === WAITING ? k === first : place === event.from);
      const caught = event.caught?.side === side && spot !== null && isOnBoard(place) && spotOf(place) === spot;
      if (moving) all.set(pieceKey(side, k), travel(a, b, event));
      else if (caught) all.set(pieceKey(side, k), knockBack(a, b, land));
      else if (!samePose(a, b))
        all.set(pieceKey(side, k), [
          { at: 0, ...a },
          { at: land, ...a },
          { at: land + 140, ...b, turn: turnTo(a.turn, b.turn) },
        ]);
    }),
  );
  return all;
}
/** 길을 따라 한 칸씩 (칸마다 살짝 떠올랐다가 앉는다) */
function travel(a, b, event) {
  const frames = [
    { at: 0, ...a },
    { at: LEAD_MS, ...a },
  ];
  const back = event.result < 0;
  const legs = legsOf(event.from, event.result);
  // 업은 말끼리는 어긋난 만큼 그대로 함께 간다
  const start = event.from === WAITING ? [a.x, a.y] : pointOf(spotOf(event.from));
  const shift = event.from === WAITING ? [0, 0] : [a.x - start[0], a.y - start[1]];
  let at = LEAD_MS;
  let from = start;
  let { turn, size } = a;
  legs.forEach((leg, i) => {
    const last = i === legs.length - 1;
    const to = pointOf(leg.spot);
    // 뒤로 갈 때는 돌아서지 않고 그대로 물러난다
    const heading = back ? turn : turnTo(turn, headingFrom(from, to));
    const home = leg.spot === HOME;
    const endShift = last && !home ? [b.x - to[0], b.y - to[1]] : shift;
    for (const f of [0.2, 0.4, 0.6, 0.8, 1]) {
      const e = home ? f * f : ease(f);
      frames.push({
        at: Math.round(at + leg.ms * f),
        x: mix(from[0] + shift[0], to[0] + endShift[0], e),
        y: mix(from[1] + shift[1], to[1] + endShift[1], e),
        turn: mix(turn, heading, Math.min(1, f * 2)),
        size: mix(size, PIECE_SIZE, f) * (1 + (home ? 0.35 * f : 0.16 * Math.sin(Math.PI * f))),
        alpha: home ? 1 - Math.max(0, f - 0.4) / 0.6 : 1,
      });
    }
    at += leg.ms;
    from = to;
    turn = heading;
    size = PIECE_SIZE;
  });
  // 멈춘 뒤 다음에 갈 쪽으로 돌아선다 (모서리에서는 지름길 쪽)
  if (event.to !== HOME) frames.push({ at: at + 140, ...b, turn: turnTo(turn, b.turn) });
  return frames;
}
/** 잡힌 말: 튕겨 올라 빙글 돌며 주기장으로 */
function knockBack(a, b, land) {
  const frames = [
    { at: 0, ...a },
    { at: land, ...a },
  ];
  for (const f of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1]) {
    frames.push({
      at: Math.round(land + CAUGHT_MS * 0.94 * f),
      x: mix(a.x, b.x, ease(f)),
      y: mix(a.y, b.y, ease(f)) - 130 * Math.sin(Math.PI * f),
      turn: mix(a.turn, b.turn + 720, f),
      size: mix(a.size, b.size, f) * (1 + 0.45 * Math.sin(Math.PI * f)),
      alpha: 1,
    });
  }
  return frames;
}
/** 번호마다 늘 같은 어긋남 (-1~1). 같은 번호면 다시 그려도 같은 모양으로 떨어지게 */
const wobble = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};
/** seq번째 던진 뒤 i번 윷가락이 누운 모습 */
export const stickRest = (seq, i) => ({
  x: (i - 1.5) * 0.33 + wobble(seq * 7 + i) * 0.035,
  y: wobble(seq * 11 + i + 50) * 0.05,
  turn: wobble(seq * 13 + i + 90) * 11,
});
/** i번 윷가락이 날아올라 구르다가 떨어지는 길. 높이와 lean(꼭대기에서 오른쪽으로 치우치는 만큼)은 윷 길이의 배수 */
export function stickMotion(i, from, to, wasFlat, isFlat, lean = 0) {
  const land = STICK_LANDS_MS[i];
  const height = 2.7 + 0.22 * ((i * 2) % 3);
  const spin = (i % 2 === 0 ? 1 : -1) * 720;
  // 반 바퀴마다 배와 등이 바뀐다. 처음 면에서 시작해 나온 면으로 끝나는 횟수로
  const flips = 8 + (wasFlat === isFlat ? 0 : 1) + (i === 3 ? 4 : 0);
  const y = { at: [], value: [] };
  for (let s = 0; s <= 12; s++) {
    const p = s / 12;
    y.at.push(Math.round(land * p));
    y.value.push(mix(from.y, to.y, p) - height * 4 * p * (1 - p));
  }
  // 떨어져서 한 번 통 튄다
  y.at.push(land + 45, land + 100);
  y.value.push(to.y - 0.07, to.y);
  const width = { at: [0], value: [1] };
  const flat = { at: [0], value: [wasFlat ? 1 : 0] };
  let up = wasFlat;
  for (let k = 0; k < flips; k++) {
    const edge = (land * (k + 0.5)) / flips;
    width.at.push(edge, (land * (k + 1)) / flips);
    width.value.push(0.12, 1);
    flat.at.push(edge - 0.5, edge + 0.5);
    flat.value.push(up ? 1 : 0, up ? 0 : 1);
    up = !up;
  }
  return {
    x: {
      at: [0, land * 0.25, land / 2, land * 0.75, land],
      value: [
        from.x,
        mix(from.x, to.x, 0.25) + ((i - 1.5) * 0.2 + lean) * 0.75,
        mix(from.x, to.x, 0.5) + (i - 1.5) * 0.2 + lean,
        mix(from.x, to.x, 0.75) + ((i - 1.5) * 0.2 + lean) * 0.75,
        to.x,
      ],
    },
    y,
    turn: { at: [0, land], value: [from.turn, to.turn + spin] },
    scale: { at: [0, land * 0.45, land], value: [1, 1.4, 1] },
    width,
    flat,
  };
}
