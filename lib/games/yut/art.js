// 윷놀이 그림: 별자리 윷판, 말(작은 비행기), 윷가락, 멍석을 "모양 목록"으로 만든다 (그리는 부품은 components/games/YutArt.js).
// 윷판은 밤하늘의 별을 이은 모양이다. 둘레를 별자리 28개, 가운데를 북극성으로 본 옛 풀이에서 가져왔다.
// 단위: 윷판 1000×1000, 말 100×100 (코가 위), 윷가락 40×200 (세로로 놓인 모양), 멍석 300×200
import { CENTER_SPOT, FINISH_SPOT, ROUTES } from "./yut.js";
import { BOARD, headingFrom, LOT_SIZE, SPOT_AT, TURN_SPOTS } from "./layout.js";
/** 그림 색 (밤하늘 테마와 같은 물감). 편 색(빨강·하늘·초록·노랑)과 헷갈리지 않게 도착 자리는 보라 */
const INK = "#0b1030";
const LINE = "#6f7fe6";
const DOT = "#aab6ff";
const GOLD = "#ffd23f";
const FINISH = "#b26bff";
const WHITE = "#f4f5ff";
/** 윷가락 그림의 크기 */
export const STICK_W = 40;
export const STICK_H = 200;
/** 멍석 그림의 크기 */
export const MAT_W = 300;
export const MAT_H = 200;
const n = (value) => Math.round(value * 10) / 10;
/** 뾰족한 별 (points개의 꼭지) */
function starPath([cx, cy], outer, inner, points) {
  const corners = Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    return `${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`;
  });
  return `M${corners.join(" L")} Z`;
}
/** a에서 b로 가는 길 가운데쯤의 꺾쇠 (가는 방향) */
function chevron(a, b, color) {
  const at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return {
    t: "g",
    transform: `translate(${n(at[0])} ${n(at[1])}) rotate(${n(headingFrom(a, b))})`,
    children: [{ t: "path", d: "M-13 8 L0 -8 L13 8", stroke: color, sw: 8 }],
  };
}
const along = (spots) => `M${spots.map((spot) => `${n(SPOT_AT[spot][0])} ${n(SPOT_AT[spot][1])}`).join(" L")}`;
/** 배경에 흩어진 잔별 (늘 같은 자리. 간단한 난수로 고르게 흩뿌린다) */
const DUST = (() => {
  let seed = 20270207;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 70 }, () => ({
    t: "circle",
    cx: n(30 + random() * 940),
    cy: n(30 + random() * 940),
    r: n(1.4 + random() * 2.6),
    fill: "#ffffff",
    opacity: n(1 + random() * 5) / 10,
  }));
})();
/** 주기장 한 곳 (편 색으로 흐리게). 말이 서는 자리는 화면이 얹는다 */
export function lotShapes(center, color) {
  const half = LOT_SIZE / 2;
  const box = { x: center[0] - half, y: center[1] - half, w: LOT_SIZE, h: LOT_SIZE, r: 50 };
  return [
    { t: "rect", ...box, fill: INK, opacity: 0.55 },
    { t: "rect", ...box, fill: color, opacity: 0.1 },
    { t: "rect", ...box, stroke: color, sw: 4, opacity: 0.5 },
  ];
}
/** 밤하늘 바탕 */
const skyShapes = () => [
  {
    t: "linear",
    id: "yutSky",
    stops: [
      [0, "#1c2266"],
      [0.55, "#10164a"],
      [1, "#0a0e33"],
    ],
  },
  {
    t: "radial",
    id: "yutViolet",
    stops: [
      [0, "#b26bff", 0.3],
      [0.5, "#b26bff", 0.11],
      [1, "#b26bff", 0],
    ],
  },
  {
    t: "radial",
    id: "yutTeal",
    stops: [
      [0, "#3ee6ff", 0.2],
      [0.5, "#3ee6ff", 0.07],
      [1, "#3ee6ff", 0],
    ],
  },
  {
    t: "radial",
    id: "yutGold",
    stops: [
      [0, GOLD, 0.5],
      [0.5, GOLD, 0.16],
      [1, GOLD, 0],
    ],
  },
  { t: "rect", x: 4, y: 4, w: BOARD - 8, h: BOARD - 8, r: 56, fill: "url(#yutSky)", stroke: "#2b3480", sw: 8 },
  // 은하수처럼 번지는 빛
  { t: "ellipse", cx: 660, cy: 330, rx: 330, ry: 280, fill: "url(#yutViolet)" },
  { t: "ellipse", cx: 330, cy: 690, rx: 320, ry: 270, fill: "url(#yutTeal)" },
  ...DUST,
];
/** 출발·도착 자리: 보랏빛 동그라미 안의 바둑판무늬 깃발 */
const flagShapes = ([cx, cy]) => [
  { t: "circle", cx, cy, r: 76, fill: FINISH, opacity: 0.2 },
  { t: "circle", cx, cy, r: 58, fill: "#2a1b55", stroke: FINISH, sw: 9 },
  { t: "path", d: `M${cx - 24} ${cy + 32} L${cx - 24} ${cy - 30}`, stroke: WHITE, sw: 7 },
  { t: "rect", x: cx - 21, y: cy - 30, w: 48, h: 33, fill: WHITE },
  ...[0, 2, 4].map((i) => ({
    t: "rect",
    x: cx - 21 + (i % 3) * 16,
    y: cy - 30 + Math.floor(i / 3) * 16.5,
    w: 16,
    h: 16.5,
    fill: INK,
  })),
];
/** 윷판 (말·주기장·글자는 따로 얹는다) */
export function boardShapes() {
  const shapes = [
    ...skyShapes(),
    // 둘레와 지름길
    { t: "path", d: along(ROUTES[0]), stroke: LINE, sw: 26, opacity: 0.16 },
    { t: "path", d: along(ROUTES[0]), stroke: LINE, sw: 6, opacity: 0.9 },
    ...[ROUTES[1].slice(5, 12), ROUTES[3].slice(10)].flatMap((spots) => [
      { t: "path", d: along(spots), stroke: GOLD, sw: 22, opacity: 0.1 },
      { t: "path", d: along(spots), stroke: GOLD, sw: 5, opacity: 0.55 },
    ]),
    // 가는 방향: 첫 칸, 그리고 꺾는 자리마다 지름길 쪽으로
    chevron(SPOT_AT[0], SPOT_AT[1], WHITE),
    ...[
      [5, 20],
      [10, 25],
      [CENTER_SPOT, 27],
    ].map(([a, b]) => chevron(SPOT_AT[a], SPOT_AT[b], GOLD)),
  ];
  SPOT_AT.forEach(([cx, cy], spot) => {
    if (spot === FINISH_SPOT) {
      shapes.push(...flagShapes([cx, cy]));
    } else if (TURN_SPOTS.includes(spot)) {
      const center = spot === CENTER_SPOT;
      shapes.push(
        { t: "circle", cx, cy, r: center ? 118 : 96, fill: "url(#yutGold)" },
        { t: "circle", cx, cy, r: 55, fill: "#232a6e", stroke: GOLD, sw: 8 },
        // 가운데는 북극성: 네 갈래로 길게 빛난다
        { t: "path", d: center ? starPath([cx, cy], 42, 12, 4) : starPath([cx, cy], 33, 14, 5), fill: GOLD },
      );
    } else {
      // 네 번째 모서리는 지름길이 없어도 모서리답게 조금 크게
      const corner = spot === 15;
      shapes.push(
        { t: "circle", cx, cy, r: corner ? 48 : 38, fill: "#1a205a", stroke: DOT, sw: corner ? 7 : 5 },
        { t: "path", d: starPath([cx, cy], corner ? 23 : 17, corner ? 7 : 5, 4), fill: "#dfe5ff", opacity: 0.9 },
      );
    }
  });
  return shapes;
}
const PLANE =
  "M50 7 C57 8 60 19 60 29 L60 39 L93 60 C95 62 95 66 94 70 L60 62 L57 79 L69 88 C70 90 70 92 69 94 L50 89 " +
  "L31 94 C30 92 30 90 31 88 L43 79 L40 62 L6 70 C5 66 5 62 7 60 L40 39 L40 29 C40 19 43 8 50 7 Z";
/** 말: 위에서 본 작은 비행기 (코가 위) */
export const planeShapes = (color) => [
  // 어두운 테 → 흰 테 → 색: 어느 바탕에서도 잘 보이게
  { t: "path", d: PLANE, fill: INK, stroke: INK, sw: 15 },
  { t: "path", d: PLANE, fill: "#ffffff", stroke: "#ffffff", sw: 7 },
  { t: "path", d: PLANE, fill: color },
  // 날개와 꼬리의 그늘, 등줄기의 빛, 앞창
  { t: "path", d: "M60 47 L88 64 L60 56 Z M40 47 L12 64 L40 56 Z", fill: INK, opacity: 0.22 },
  { t: "path", d: "M47 26 L53 26 L52 80 L48 80 Z", fill: "#ffffff", opacity: 0.55 },
  { t: "path", d: "M43.5 24 C45 16 55 16 56.5 24 C54 27 46 27 43.5 24 Z", fill: INK, opacity: 0.8 },
];
/** 주기장의 빈자리: 판에 나가 있는 말의 자국 */
export const emptySlotShapes = (color) => [{ t: "path", d: PLANE, stroke: color, sw: 5, opacity: 0.35 }];
/** 주기장에서 난 말의 자리: 금빛 별 */
export const homeSlotShapes = () => [
  { t: "circle", cx: 50, cy: 50, r: 44, fill: GOLD, opacity: 0.16 },
  { t: "path", d: starPath([50, 52], 40, 17, 5), fill: GOLD, stroke: "#8a5a00", sw: 4 },
  { t: "path", d: starPath([50, 52], 40, 17, 5), fill: GOLD },
  { t: "path", d: "M38 40 L50 24 L50 44 Z", fill: "#fff6c9", opacity: 0.9 },
];
/** "뒤로 가기" 화살표 (되돌이표). 가운데가 (cx, cy)이고, k가 1이면 폭 22·높이 23쯤 */
const turnBack = (cx, cy, k, color, sw) => {
  const at = (x, y) => `${n(cx + x * k)} ${n(cy + y * k)}`;
  return {
    t: "path",
    d:
      `M${at(10, 11)} L${at(10, -2.5)} A${n(8 * k)} ${n(8 * k)} 0 0 0 ${at(-6, -2.5)} L${at(-6, 9)} ` +
      `M${at(-12, 3.5)} L${at(-6, 10)} L${at(0, 3.5)}`,
    stroke: color,
    sw,
  };
};
export function stickShapes(face) {
  if (face === "round") {
    return [
      { t: "rect", x: 4, y: 4, w: 32, h: 192, r: 15, fill: "#7a4522", stroke: "#2f1707", sw: 6 },
      { t: "rect", x: 10, y: 14, w: 8, h: 172, r: 4, fill: "#b9794a", opacity: 0.85 },
      { t: "rect", x: 28, y: 14, w: 5, h: 172, r: 2.5, fill: "#4c280f", opacity: 0.8 },
      ...[52, 100, 148].map((y) => ({
        t: "path",
        d: `M13 ${y - 10} L27 ${y + 10} M27 ${y - 10} L13 ${y + 10}`,
        stroke: "#ffe3b0",
        sw: 5.5,
      })),
    ];
  }
  if (face === "back") {
    // 다른 윷과 한눈에 구별되게 배 전체가 붉다
    return [
      { t: "rect", x: 4, y: 4, w: 32, h: 192, r: 11, fill: "#b81d3c", stroke: "#5c0c20", sw: 6 },
      { t: "rect", x: 9.5, y: 10, w: 21, h: 180, r: 7, fill: "#f0415f" },
      {
        t: "path",
        d: "M14.5 42 C13.5 56 15.5 62 14.5 74 M14.5 126 C13.5 140 15.5 146 14.5 158",
        stroke: "#ff8a9d",
        sw: 3,
        opacity: 0.9,
      },
      ...[22, 30, 170, 178].map((y) => ({ t: "path", d: `M10 ${y} L30 ${y}`, stroke: "#ffe3b0", sw: 3 })),
      { t: "circle", cx: 20, cy: 100, r: 16.5, fill: "#ffffff" },
      turnBack(20.5, 99.5, 0.72, "#d92b4b", 5),
    ];
  }
  return [
    { t: "rect", x: 4, y: 4, w: 32, h: 192, r: 11, fill: "#f0c67f", stroke: "#8f5b27", sw: 6 },
    { t: "rect", x: 9.5, y: 10, w: 21, h: 180, r: 7, fill: "#ffeac2" },
    {
      t: "path",
      d: "M15 24 C17 60 13 90 15 118 M24 40 C22 84 26 120 24 172",
      stroke: "#e6bd78",
      sw: 2.4,
      opacity: 0.9,
    },
  ];
}
/** 멍석: 윷이 떨어지는 자리 (짚으로 둥글게 엮은 모양을 밤하늘 색으로) */
export function matShapes() {
  const cx = MAT_W / 2;
  const cy = MAT_H / 2;
  const ring = (k) => ({
    t: "ellipse",
    cx,
    cy,
    rx: cx - 10 - k * 24,
    ry: cy - 8 - k * 16,
    stroke: k % 2 === 0 ? "#5b63b8" : "#3d4596",
    sw: 3,
    opacity: 0.75,
  });
  // 짚을 엮은 짧은 줄
  const ticks = Array.from({ length: 40 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 40;
    const at = (k) => `${n(cx + (cx - k) * Math.cos(a))} ${n(cy + (cy - k * 0.72) * Math.sin(a))}`;
    return { t: "path", d: `M${at(13)} L${at(31)}`, stroke: "#7079cf", sw: 3, opacity: 0.6 };
  });
  return [
    { t: "ellipse", cx, cy, rx: cx - 2, ry: cy - 2, fill: "#1b2158" },
    { t: "ellipse", cx, cy, rx: cx - 8, ry: cy - 7, fill: "#262d70", stroke: "#6a73cc", sw: 5 },
    ...ticks,
    ...[1, 2, 3, 4].map(ring),
  ];
}
