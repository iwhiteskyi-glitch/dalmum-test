// 바다 대결 그림: 배·바다 칸·표시를 "모양 목록"으로 만들어요(비행기오락실 앱 seaArt.ts를 웹으로. 그리는 부품은 components/games/Art.js).
// 단위: 칸 한 변 = 100. 배는 가로로 놓인 모양(뱃머리가 오른쪽)으로 만들고, 세로 배는 그릴 때 돌려요.
// 귀여운 유람선·화물선·요트·통통배예요. 군함이나 대포는 넣지 않아요.
import { colOf, FLEET, rowOf } from "./sea.js";

/** 칸 한 변 */
export const U = 100;

const INK = "#14224a";
const WHITE = "#fbfcff";
const CREAM = "#fff1c9";
const PINK = "#ff5fa8";
const CYAN = "#45d4f5";
const YELLOW = "#ffd23f";
const ORANGE = "#ff8a3d";
const RED = "#f8485e";

/* ---------- 배 ---------- */

/** 배 이름(배 번호 순서. 길이는 FLEET와 같아요) */
export const SHIP_NAMES = ["유람선", "화물선", "요트", "통통배"];

/**
 * 위에서 본 배 몸통(뱃머리가 오른쪽). W 배 길이, inset 안쪽으로 줄인 만큼(갑판 등), top·bottom 배 폭,
 * bow 뱃머리가 좁아지기 시작하는 길이, sharp 뱃머리가 뾰족한 정도(0~1)
 */
function hull(W, inset, top, bottom, bow, sharp) {
  const t = top + inset;
  const b = bottom - inset;
  const l = 8 + inset;
  const tip = W - 6 - inset * 1.3;
  const m = (t + b) / 2;
  const r = Math.min(18, (b - t) / 2);
  const s = W - bow;
  const c2x = tip - (bow - inset) * (0.08 + sharp * 0.3);
  const c2dy = (m - t) * (0.5 - sharp * 0.4);
  return (
    `M${l + r},${t} L${s},${t} C${s + bow * 0.5},${t} ${c2x},${m - c2dy} ${tip},${m} ` +
    `C${c2x},${m + c2dy} ${s + bow * 0.5},${b} ${s},${b} L${l + r},${b} ` +
    `Q${l},${b} ${l},${b - r} L${l},${t + r} Q${l},${t} ${l + r},${t} Z`
  );
}

/** 유람선(4칸): 하얀 배, 분홍 줄, 구명보트, 노란 굴뚝, 수영장 */
function cruise() {
  const at = (inset) => hull(400, inset, 13, 87, 105, 0.5);
  const lifeboats = [86, 136, 186, 236].flatMap((x) => [20, 71].map((y) => ({ t: "rect", x, y, w: 30, h: 9, r: 4.5, fill: ORANGE, stroke: INK, sw: 2 })));
  return {
    hull: at(0),
    body: [
      { t: "path", d: at(0), fill: WHITE, stroke: INK, sw: 5 },
      { t: "path", d: at(6), stroke: PINK, sw: 4 },
      { t: "path", d: at(11), fill: "#dfe7ff" },
      ...lifeboats,
      { t: "rect", x: 62, y: 32, w: 236, h: 36, r: 14, fill: WHITE, stroke: INK, sw: 4 },
      { t: "rect", x: 93, y: 39, w: 38, h: 22, r: 11, fill: YELLOW, stroke: INK, sw: 3.5 },
      { t: "rect", x: 109, y: 40.5, w: 8, h: 19, fill: PINK },
      { t: "rect", x: 196, y: 39, w: 76, h: 22, r: 9, fill: CYAN, stroke: INK, sw: 3 },
      { t: "path", d: "M206,48 q8,-5 16,0 t16,0 t16,0", stroke: WHITE, sw: 3, opacity: 0.8 },
    ],
  };
}

/** 화물선(3칸): 초록 배, 뒤쪽 조타실, 알록달록 컨테이너 */
function cargo() {
  const at = (inset) => hull(300, inset, 15, 85, 80, 0.45);
  const PURPLE = "#b07bff";
  const rows = [
    [PINK, YELLOW, CYAN, ORANGE],
    [PURPLE, CYAN, PINK, YELLOW],
  ];
  const boxes = rows.flatMap((row, r) =>
    row.flatMap((fill, c) => {
      const x = 74 + c * 40;
      const y = 27 + r * 24;
      return [
        { t: "rect", x, y, w: 37, h: 22, r: 3, fill, stroke: INK, sw: 2.5 },
        { t: "path", d: `M${x + 12},${y + 5} L${x + 12},${y + 17} M${x + 25},${y + 5} L${x + 25},${y + 17}`, stroke: INK, sw: 1.5, opacity: 0.35 },
      ];
    }),
  );
  return {
    hull: at(0),
    body: [
      { t: "path", d: at(0), fill: "#35c27f", stroke: INK, sw: 5 },
      { t: "path", d: at(9), fill: "#1f9460" },
      { t: "rect", x: 22, y: 27, w: 42, h: 46, r: 9, fill: WHITE, stroke: INK, sw: 3.5 },
      { t: "rect", x: 52, y: 33, w: 7, h: 34, r: 3, fill: CYAN },
      ...boxes,
    ],
  };
}

/** 요트(3칸): 하얀 배, 하늘색 줄, 나무 갑판, 바람을 받은 분홍 돛 */
function yacht() {
  const at = (inset) => hull(300, inset, 22, 78, 115, 0.7);
  return {
    hull: at(0),
    body: [
      { t: "path", d: at(0), fill: WHITE, stroke: INK, sw: 5 },
      { t: "path", d: at(6), stroke: CYAN, sw: 4 },
      { t: "path", d: at(11), fill: "#f2c48d" },
      { t: "rect", x: 26, y: 37, w: 64, h: 26, r: 10, fill: "#d9955a", stroke: INK, sw: 3 },
      { t: "path", d: "M176,50 C158,2 88,0 46,38 C92,30 140,34 176,50 Z", fill: PINK, stroke: INK, sw: 4 },
      { t: "path", d: "M160,30 C140,14 104,12 78,26", stroke: WHITE, sw: 4, opacity: 0.6 },
      { t: "path", d: "M184,48 C204,14 244,14 268,44 C240,36 212,38 184,48 Z", fill: "#bff3ff", stroke: INK, sw: 3.5 },
      { t: "circle", cx: 178, cy: 50, r: 7, fill: INK },
    ],
  };
}

/** 통통배(2칸): 빨간 배, 노란 테, 웃는 조타실, 줄무늬 굴뚝 */
function tugboat() {
  const at = (inset) => hull(200, inset, 14, 86, 72, 0.35);
  return {
    hull: at(0),
    body: [
      { t: "path", d: at(0), fill: RED, stroke: INK, sw: 5 },
      { t: "path", d: at(9), fill: YELLOW },
      { t: "path", d: at(16), fill: CREAM },
      { t: "rect", x: 34, y: 29, w: 74, h: 42, r: 13, fill: WHITE, stroke: INK, sw: 4 },
      { t: "path", d: "M54,49 Q59,42 64,49", stroke: INK, sw: 3.5 },
      { t: "path", d: "M78,49 Q83,42 88,49", stroke: INK, sw: 3.5 },
      { t: "path", d: "M64,56 Q71,63 78,56", stroke: INK, sw: 3.5 },
      { t: "circle", cx: 49, cy: 57, r: 4, fill: PINK, opacity: 0.8 },
      { t: "circle", cx: 93, cy: 57, r: 4, fill: PINK, opacity: 0.8 },
      { t: "circle", cx: 136, cy: 50, r: 15, fill: RED, stroke: INK, sw: 4 },
      { t: "circle", cx: 136, cy: 50, r: 9.5, fill: WHITE },
      { t: "circle", cx: 136, cy: 50, r: 5, fill: INK },
    ],
  };
}

const BOATS = [cruise(), cargo(), yacht(), tugboat()];

/**
 * 배의 모습: own 내 배 · found 다 찾은 상대 배 · lost 상대가 다 찾은 내 배(어둡게) · reveal 판이 끝나서 보여 주는 못 찾은 배(흐리게) ·
 * held 끌고 있는 배(놓을 수 있는 자리) · bad 놓을 수 없는 자리 · ghost 끌고 있는 배의 원래 자리
 */
const TONES = {
  own: {},
  found: {},
  lost: { cover: INK, coverOpacity: 0.5 },
  reveal: { opacity: 0.55 },
  held: { edge: "#ffe066" },
  bad: { edge: "#ff3b4e", cover: "#ff3b4e", coverOpacity: 0.5 },
  ghost: { opacity: 0.35 },
};

/** 배 하나의 그림. 가로 배는 (길이×100)×100, 세로 배는 100×(길이×100) 크기예요(세로는 뱃머리가 위로) */
function boatShapes(index, vertical, tone) {
  const boat = BOATS[index];
  const { edge, cover, coverOpacity, opacity } = TONES[tone];
  return [
    {
      t: "g",
      transform: vertical ? `translate(0 ${FLEET[index] * U}) rotate(-90)` : undefined,
      opacity,
      children: [
        ...(edge ? [{ t: "path", d: boat.hull, stroke: edge, sw: 18 }] : []),
        ...boat.body,
        ...(cover ? [{ t: "path", d: boat.hull, fill: cover, opacity: coverOpacity }] : []),
      ],
    },
  ];
}
/** 같은 배·방향·모습이면 같은 목록을 돌려줘요(다시 그리지 않게) */
const drawn = new Map();
export function boatArt(index, vertical, tone) {
  const key = `${index}${vertical}${tone}`;
  if (!drawn.has(key)) drawn.set(key, boatShapes(index, vertical, tone));
  return drawn.get(key);
}

/* ---------- 바다 칸 ---------- */

/** 칸 색: 아직 모르는 칸은 짙은 바다, 빈 바다는 밝게, 배를 찾은 칸은 산호색 */
const WATER = {
  dark: { base: "#2f78bd", top: "#4a93d6", wave: "#7fb9ea" },
  light: { base: "#c9ecf8", top: "#e2f6fc", wave: "#ffffff" },
  coral: { base: "#ff9a84", top: "#ffb3a1", wave: "#ffc9bb" },
};
const waterOf = (mark) => WATER[mark === "unknown" ? "dark" : mark === "miss" || mark === "water" ? "light" : "coral"];

/** 바다 칸 하나(왼쪽 위 자리 x, y) */
export function tileShapes(mark, x = 0, y = 0) {
  const { base, top, wave } = waterOf(mark);
  return [
    { t: "rect", x: x + 4, y: y + 4, w: 92, h: 92, r: 15, fill: base },
    { t: "rect", x: x + 14, y: y + 12, w: 34, h: 9, r: 4.5, fill: top },
    { t: "path", d: `M${x + 23},${y + 68} q9,-8 18,0 t18,0 t18,0`, stroke: wave, sw: 4.5 },
  ];
}
/** 바다 전체 */
export const seaShapes = (marks) => marks.flatMap((mark, cell) => tileShapes(mark, colOf(cell) * U, rowOf(cell) * U));

/* ---------- 표시 ---------- */

function star(cx, cy, outer, inner, points = 8) {
  const corners = Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI * i) / points - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  });
  return `M${corners.join(" L")} Z`;
}

/** 배를 찾은 자리: 번쩍 터지는 빛 */
export const burstShapes = (cx = U / 2, cy = U / 2, scale = 1) => [
  { t: "path", d: star(cx, cy, 38 * scale, 18 * scale), fill: ORANGE, stroke: INK, sw: 4 * scale },
  { t: "path", d: star(cx, cy, 22 * scale, 10.5 * scale), fill: YELLOW },
  { t: "circle", cx, cy, r: 5 * scale, fill: WHITE },
];

/** 쏘려고 고른 칸: 노란 과녁 */
const AIM_RING = "M50,6 L50,24 M50,76 L50,94 M6,50 L24,50 M76,50 L94,50 M50,20 A30,30 0 1 1 49.9,20";
export const AIM = [
  { t: "path", d: AIM_RING, stroke: INK, sw: 17 },
  { t: "path", d: AIM_RING, stroke: YELLOW, sw: 9 },
  { t: "circle", cx: 50, cy: 50, r: 8, fill: YELLOW, stroke: INK, sw: 4 },
];

/** 칸마다의 표시. 빈 바다에 쏜 자리는 퍼지는 물결, 배를 찾은 자리는 번쩍. mine이면 다 찾힌 내 배에도 작게 남겨요 */
export function markShapes(marks, mine = false) {
  return marks.flatMap((mark, cell) => {
    const cx = colOf(cell) * U + U / 2;
    const cy = rowOf(cell) * U + U / 2;
    if (mark === "miss")
      return [
        { t: "circle", cx, cy, r: 27, stroke: "#4a9cc9", sw: 5 },
        { t: "circle", cx, cy, r: 9, fill: "#4a9cc9" },
      ];
    if (mark === "water") return [{ t: "circle", cx, cy, r: 6, fill: "#8cc6e0" }];
    if (mark === "hit") return burstShapes(cx, cy);
    return mark === "sunk" && mine ? burstShapes(cx, cy, 0.6) : [];
  });
}
