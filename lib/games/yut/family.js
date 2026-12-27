"use client";

/**
 * 가족끼리(한 화면에서 2~4편이 돌아가며) 하는 판의 설정과, 하던 판 저장.
 * 명절에 하다가 화면이 꺼지거나 다른 앱을 봐도 이어서 할 수 있게, 던지거나 옮길 때마다 이 브라우저에만 저장해요.
 */
import { DEFAULT_YUT_RULES, PIECE_OPTIONS } from "./game.js";
import { BACK, HOME, WAITING, walk } from "./yut.js";

const KEY = "jmb-yut-family-v1";

/** 집에 있는 것: 아무것도 없음(화면에서 다 해요) · 윷이 있음(화면은 말판만) · 말판이 있음(화면은 윷만) */
export const HAVE = ["none", "sticks", "board"];
export const SIDE_OPTIONS = [2, 3, 4];
export const DEFAULT_OPTIONS = { have: "none", sides: 2, pieces: DEFAULT_YUT_RULES.pieces, back: true };
/** 쉬지 않고 했을 때 한 판에 걸리는 시간(분) 어림: 편 수 → 말 개수 → 분. scripts/games/check-yut.mjs가 실제로 돌려서 맞는지 봐요 */
export const MINUTES = { 2: { 4: 4, 3: 3, 2: 2 }, 3: { 4: 9, 3: 5, 2: 3 }, 4: { 4: 14, 3: 8, 2: 4 } };

const THROWS = [BACK, 1, 2, 3, 4, 5];

/** 말이 있을 수 있는 자리 전부(대기에서 시작해 어떤 윷으로든 갈 수 있는 자리) */
const PLACES = (() => {
  const all = [WAITING, HOME];
  for (const place of all) {
    for (const result of THROWS) {
      const to = walk(place, result);
      if (to !== null && !all.includes(to)) all.push(to);
    }
  }
  return new Set(all);
})();

/** 진짜 윷을 던지고 결과만 고를 때 쓰는 윷가락 모양(0번 가락에 빽도 표시가 있어요) */
export const sticksFor = (result) =>
  ({
    [BACK]: [true, false, false, false],
    1: [false, true, false, false],
    2: [false, true, true, false],
    3: [false, true, true, true],
    4: [true, true, true, true],
    5: [false, false, false, false],
  })[result];

function cleanOptions(v) {
  const o = v && typeof v === "object" ? v : {};
  return {
    have: HAVE.includes(o.have) ? o.have : DEFAULT_OPTIONS.have,
    sides: SIDE_OPTIONS.includes(o.sides) ? o.sides : DEFAULT_OPTIONS.sides,
    pieces: PIECE_OPTIONS.includes(o.pieces) ? o.pieces : DEFAULT_OPTIONS.pieces,
    back: typeof o.back === "boolean" ? o.back : DEFAULT_OPTIONS.back,
  };
}

/** 저장된 판이 설정과 맞고 끝나지 않은 판이면 그대로, 아니면 null */
function cleanGame(v, options) {
  const p = v?.play;
  const wins = v?.wins;
  const ok =
    options.have !== "board" &&
    p &&
    typeof p === "object" &&
    Array.isArray(p.sides) &&
    p.sides.length === options.sides &&
    p.sides.every(
      (mine) => Array.isArray(mine) && mine.length === options.pieces && mine.every((x) => PLACES.has(x)),
    ) &&
    p.sides.every((mine) => mine.some((x) => x !== HOME)) &&
    Number.isInteger(p.turn) &&
    p.turn >= 0 &&
    p.turn < options.sides &&
    Number.isInteger(p.throws) &&
    p.throws >= 0 &&
    p.throws <= 1 &&
    Array.isArray(p.tray) &&
    p.tray.every((t) => THROWS.includes(t)) &&
    (p.throws > 0 || p.tray.length > 0) &&
    Array.isArray(wins) &&
    wins.length === options.sides &&
    wins.every((n) => Number.isInteger(n) && n >= 0);
  if (!ok) return null;
  return {
    wins: [...wins],
    play: {
      rules: { pieces: options.pieces, back: options.back },
      sides: p.sides.map((mine) => [...mine]),
      turn: p.turn,
      throws: p.throws,
      tray: [...p.tray],
      seq: 0,
      last: null,
      winner: null,
    },
  };
}

/** { options, game } — game은 이어서 할 판({ play, wins })이 없으면 null */
export function loadFamily() {
  let raw = {};
  try {
    raw = JSON.parse(window.localStorage.getItem(KEY) || "{}") || {};
  } catch {
    raw = {};
  }
  const options = cleanOptions(raw.options);
  return { options, game: cleanGame(raw.game, options) };
}

/** game이 null이면 하던 판을 지우고 설정만 남겨요 */
export function saveFamily(options, game) {
  try {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({ options, game: game && { play: { ...game.play, last: null }, wins: game.wins } }),
    );
  } catch {
    /* 저장이 안 되는 환경이면 이어서 할 수 없을 뿐, 판은 그대로 할 수 있어요 */
  }
}
