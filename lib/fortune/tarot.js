/**
 * 타로 '오늘의 한 장'.
 *  - 22장의 글: tarot.json (직접 쓴 고정 문장)
 *  - 그림이 있는 번호: tarotArt.json (scripts/fortune/tarot-art.mjs가 적어요). 그림이 없는 카드는 뽑히지 않아요.
 *  - 뽑은 카드는 날짜와 번호만 이 브라우저에 남겨요(서버로 보내지 않아요).
 */
import DATA from "./tarot.json";
import ART from "./tarotArt.json";
import { addDays, isValidKey } from "@/lib/games/daily";

// ‘곶감’이라는 → 닫는 따옴표 바로 뒤에서 줄이 바뀌지 않게, 보이지 않는 이음표(U+2060)를 끼워요
const joined = (v) => (typeof v === "string" ? v.replace(/’(?=[가-힣])/g, "’\u2060") : v);
export const CARDS = DATA.cards.map((card) => Object.fromEntries(Object.entries(card).map(([k, v]) => [k, joined(v)])));
export const SPREAD = CARDS.length;
export const hasArt = (no) => ART.cards.includes(no);
export const artSrc = (no, small = false) => `/tarot/${small ? "s/" : ""}${no}.webp`;

/** 섞어서 늘어놓을 카드 번호 22개. 그림이 다 모이기 전에는 있는 카드로 자리를 채워요. */
export function shuffled(random = Math.random) {
  const deck = Array.from({ length: SPREAD }, (_, i) => ART.cards[i % ART.cards.length]);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/* ---------- 뽑은 카드(이 브라우저에만) ---------- */

const KEY = "jmb-tarot-v1";
const KEEP_DAYS = 31;
let session = {}; // 저장이 막힌 브라우저(비공개 창 등)에서도 창을 닫기 전까지는 기억해요

/** { "2026-12-27": 8, … } — 날짜와 번호가 맞는 것만 */
export function loadDraws() {
  let saved = null;
  try {
    saved = JSON.parse(window.localStorage.getItem(KEY));
  } catch {
    /* 저장이 막혔거나 내용이 깨짐 */
  }
  return Object.fromEntries(Object.entries({ ...session, ...saved }).filter(([day, no]) => isValidKey(day) && hasArt(no)));
}

/** 오늘 카드를 적고, 오늘까지 한 달(31일) 안의 카드만 남겨요 */
export function saveDraw(day, no) {
  const oldest = addDays(day, -KEEP_DAYS);
  session = Object.fromEntries(Object.entries({ ...loadDraws(), [day]: no }).filter(([d]) => d > oldest && d <= day));
  try {
    window.localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    /* 저장이 막힌 브라우저 */
  }
  return session;
}
