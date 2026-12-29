// 족보 주사위 검증: 점수 규칙·굴리기·찜·적기·대결 진행·컴퓨터. 실행: node scripts/games/check-dice.mjs
// 읽을거리(dice-tips)와 단계 설명(평균 점수)에 쓴 숫자도 여기서 계산해 보여 줘요(씨앗 고정이라 다시 돌려도 같아요).
import {
  BONUS_LINE,
  canRoll,
  CATEGORIES,
  isSheetFull,
  newTurn,
  randomFace,
  rollTurn,
  scoreFor,
  toggleHold,
  totalOf,
  upperSum,
  writeScore,
} from "../../lib/games/dice/dice.js";
import { botMoveAt } from "../../lib/games/dice/ai.js";
import { diceBot } from "../../lib/games/dice/bot.js";
import { hold, isRoundOver, roll, startMatch, write } from "../../lib/games/dice/match.js";
import { VS_AVERAGE } from "../../lib/games/dice/record.js";
import { seededRandom } from "../../lib/games/slide/slide.js";
import {
  dailyBotScore,
  dailyFace,
  dailyFaces,
  dailyProgress,
  dailyStatus,
  dailyTarget,
  DAILY_BOT_LEVEL,
  loadDailySaves,
  saveDaily,
} from "../../lib/games/dice/daily.js";
import { addDays, levelOf } from "../../lib/games/daily.js";

let failed = 0;
const check = (name, ok) => {
  console.log(`${ok ? "통과" : "실패"}  ${name}`);
  if (!ok) failed++;
};
const pct = (x, digits = 1) => `${(x * 100).toFixed(digits)}%`;

/* ---------- 점수 규칙 ---------- */
check("칸 12개", CATEGORIES.length === 12);
check("숫자 칸: 3 셋이면 9점", scoreFor("threes", [3, 3, 3, 1, 6]) === 9);
check("아무거나: 다섯 개 합", scoreFor("choice", [6, 6, 5, 4, 1]) === 22);
check("넷 같은: 같은 눈 4개면 다섯 개 합", scoreFor("four", [2, 2, 2, 2, 6]) === 14 && scoreFor("four", [2, 2, 2, 6, 6]) === 0);
check("셋·둘: 3+2면 합, 다섯 같은 눈도 됨", scoreFor("full", [5, 5, 5, 2, 2]) === 19 && scoreFor("full", [4, 4, 4, 4, 4]) === 20 && scoreFor("full", [4, 4, 4, 4, 2]) === 0);
check("작은 줄: 이어진 4개면 15점(같은 눈 섞여도)", scoreFor("small", [1, 2, 3, 4, 4]) === 15 && scoreFor("small", [3, 4, 5, 6, 1]) === 15 && scoreFor("small", [1, 2, 3, 5, 6]) === 0);
check("큰 줄: 이어진 5개면 30점", scoreFor("large", [2, 3, 4, 5, 6]) === 30 && scoreFor("large", [1, 2, 3, 4, 6]) === 0);
check("다섯 같은: 50점", scoreFor("five", [6, 6, 6, 6, 6]) === 50);
const bonusSheet = { ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 };
check("보너스: 위쪽 63이면 +35", upperSum(bonusSheet) === 63 && totalOf(bonusSheet) === 98);
check("보너스: 62면 없음", totalOf({ ...bonusSheet, ones: 2 }) === 62);
const perfect = writeScore(writeScore(writeScore(writeScore(writeScore(writeScore({}, { dice: [1, 1, 1, 1, 1], held: [], rolls: 1 }, "ones"), { dice: [2, 2, 2, 2, 2], held: [], rolls: 1 }, "twos"), { dice: [3, 3, 3, 3, 3], held: [], rolls: 1 }, "threes"), { dice: [4, 4, 4, 4, 4], held: [], rolls: 1 }, "fours"), { dice: [5, 5, 5, 5, 5], held: [], rolls: 1 }, "fives"), { dice: [6, 6, 6, 6, 6], held: [], rolls: 1 }, "sixes");
const six = { dice: [6, 6, 6, 6, 6], held: [], rolls: 1 };
let best = perfect;
for (const c of ["choice", "four", "full", "five"]) best = writeScore(best, six, c);
best = writeScore(writeScore(best, { dice: [2, 3, 4, 5, 6], held: [], rolls: 1 }, "small"), { dice: [2, 3, 4, 5, 6], held: [], rolls: 1 }, "large");
check(`가장 높은 점수 ${totalOf(best)}점(숫자 105 + 보너스 35 + 족보 185)`, totalOf(best) === 325);

/* ---------- 굴리기·찜·적기 ---------- */
let t = newTurn();
check("처음엔 찜 못 함", toggleHold(t, 0) === t);
t = rollTurn(t, () => 4);
check("굴리면 1번 굴린 것", t.rolls === 1 && t.dice.every((d) => d === 4));
t = toggleHold(t, 2);
t = rollTurn(t, () => 1);
check("찜한 자리는 그대로", t.dice[2] === 4 && t.dice[0] === 1 && t.rolls === 2);
t = rollTurn(t, () => 2);
check("3번 굴리면 더 못 굴림", t.rolls === 3 && !canRoll(t) && rollTurn(t, () => 6) === t);
check("3번째 뒤엔 찜도 못 바꿈", toggleHold(t, 0) === t);
const s1 = writeScore({}, t, "twos");
check("적은 칸은 다시 못 적음", writeScore(s1, t, "twos") === s1);

/* ---------- 컴퓨터와 대결 진행(화면과 같은 방식) ---------- */
function playVs(level, seed) {
  const rnd = seededRandom(seed);
  let m = startMatch({ winsToChampion: 1, turnSeconds: 0, botLevel: level }, ["me", "bot"], 0, rnd);
  m = { ...m, round: { ...m.round, order: ["me", "bot"], turn: "me", opening: false } };
  let steps = 0;
  while (!isRoundOver(m) && steps++ < 2000) {
    // 사람 자리도 컴퓨터(10단계)가 대신 둬요
    const who = m.round.turn;
    const msg = diceBot.act(who === "bot" ? m : { ...m, settings: { ...m.settings, botLevel: 10 } }, who, rnd);
    if (!msg) break;
    const next = msg.type === "roll" ? roll(m, who, msg.rolls, rnd) : msg.type === "hold" ? hold(m, who, msg.slot, msg.on) : write(m, who, msg.category, 0);
    if (!next) break;
    m = next;
  }
  return m;
}
const vs = playVs(5, 7);
check("대결: 둘 다 12칸을 채우고 끝남", isRoundOver(vs) && isSheetFull(vs.round.sheets.me) && isSheetFull(vs.round.sheets.bot));
check("대결: 이긴 쪽 점수가 가장 높음", vs.round.winners.every((id) => totalOf(vs.round.sheets[id]) === Math.max(totalOf(vs.round.sheets.me), totalOf(vs.round.sheets.bot))));
check("내 차례가 아니면 못 굴림", roll(startMatch({ winsToChampion: 1, turnSeconds: 0, botLevel: 1 }, ["me", "bot"], 0, () => 0.9), "x", 0, Math.random) === null);

/* ---------- 정확한 확률(한 번 굴릴 때, 7,776가지 모두 세기) ---------- */
const all = [];
for (let n = 0; n < 6 ** 5; n++) {
  const d = [];
  let x = n;
  for (let i = 0; i < 5; i++) {
    d.push((x % 6) + 1);
    x = Math.floor(x / 6);
  }
  all.push(d);
}
const once = (cat) => all.filter((d) => scoreFor(cat, d) > 0).length;
const threeTwo = all.filter((d) => scoreFor("full", d) > 0 && scoreFor("five", d) === 0).length;
console.log("\n[한 번 굴려 바로 나올 확률] (모두 7,776가지)");
console.log(`  다섯 같은 눈: ${once("five")}가지 = ${pct(once("five") / 7776, 2)} (1/${7776 / once("five")})`);
console.log(`  넷 같은 눈 이상: ${once("four")}가지 = ${pct(once("four") / 7776, 2)}`);
console.log(`  셋·둘(3+2): ${threeTwo}가지 = ${pct(threeTwo / 7776, 2)}`);
console.log(`  작은 줄(이어진 4개 이상): ${once("small")}가지 = ${pct(once("small") / 7776, 2)}`);
console.log(`  큰 줄(이어진 5개): ${once("large")}가지 = ${pct(once("large") / 7776, 2)}`);
check("다섯 같은 눈 6가지, 큰 줄 240가지", once("five") === 6 && once("large") === 240);

// 다섯 같은 눈만 노려서 3번 굴릴 때: 가장 많은 눈을 남기고 나머지를 다시 굴려요(남은 개수만 따지는 정확한 계산)
// p[k][j]: 같은 눈 k개를 남기고 나머지를 굴렸을 때 같은 눈이 j개가 될 확률 — 1번째 굴리기의 가장 많은 눈 분포부터 시작
const firstMost = [0, 0, 0, 0, 0, 0];
for (const d of all) {
  const c = [0, 0, 0, 0, 0, 0, 0];
  for (const v of d) c[v]++;
  firstMost[Math.max(...c)]++;
}
function step(dist) {
  const out = [0, 0, 0, 0, 0, 0];
  for (let k = 1; k <= 5; k++) {
    if (!dist[k]) continue;
    if (k === 5) {
      out[5] += dist[5];
      continue;
    }
    // 남은 5-k개를 굴려서 같은 눈이 몇 개 더 나오는지(남긴 눈과 같은 눈)
    const n = 5 - k;
    for (let r = 0; r < 6 ** n; r++) {
      let x = r;
      const rolled = [];
      for (let i = 0; i < n; i++) {
        rolled.push((x % 6) + 1);
        x = Math.floor(x / 6);
      }
      const hit = rolled.filter((v) => v === 1).length; // 남긴 눈을 1이라고 봐요
      // 새로 굴린 것끼리 더 많이 모이면 그쪽으로 바꿀 수도 있어요(k보다 많을 때만)
      const c = [0, 0, 0, 0, 0, 0, 0];
      for (const v of rolled) if (v !== 1) c[v]++;
      const best = Math.max(k + hit, ...c);
      out[best] += dist[k] / 6 ** n;
    }
  }
  return out;
}
const d1 = firstMost.map((v) => v / 7776);
const d3 = step(step(d1));
console.log(`\n[다섯 같은 눈만 노려 3번까지 굴리면] ${pct(d3[5], 2)} (한 번에는 ${pct(d1[5], 2)}, 2번까지는 ${pct(step(d1)[5], 2)})`);
console.log(`  12차례 모두 다섯 같은 눈만 노리면 한 판에 한 번 이상 나올 확률: ${pct(1 - (1 - d3[5]) ** 12)}`);

/* ---------- 컴퓨터 혼자 한 판(단계별) ---------- */
function soloGame(level, rnd) {
  let sheet = {};
  let fives = 0;
  while (!isSheetFull(sheet)) {
    let turn = newTurn();
    for (;;) {
      const move = botMoveAt(level, sheet, turn, rnd);
      if ("write" in move) {
        if (move.write === "five" && scoreFor("five", turn.dice) > 0) fives++;
        sheet = writeScore(sheet, turn, move.write);
        break;
      }
      turn = rollTurn({ ...turn, held: move.roll }, randomFace(rnd));
    }
  }
  return { total: totalOf(sheet), bonus: upperSum(sheet) >= BONUS_LINE, fives, sheet };
}
const GAMES = 2000;
console.log(`\n[단계별 컴퓨터 혼자 한 판] (단계마다 ${GAMES}판, 씨앗 고정)`);
const averages = [];
let top = null;
for (let level = 1; level <= 10; level++) {
  const rnd = seededRandom(1000 + level);
  const totals = [];
  let bonus = 0;
  let fiveGames = 0;
  const filled = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
  for (let g = 0; g < GAMES; g++) {
    const r = soloGame(level, rnd);
    totals.push(r.total);
    if (r.bonus) bonus++;
    if (r.fives > 0) fiveGames++;
    for (const c of CATEGORIES) if (r.sheet[c] > 0) filled[c]++;
  }
  const avg = totals.reduce((a, b) => a + b, 0) / GAMES;
  const sd = Math.sqrt(totals.reduce((a, b) => a + (b - avg) ** 2, 0) / GAMES);
  totals.sort((a, b) => a - b);
  averages.push(Math.round(avg));
  console.log(`  ${level}단계: 평균 ${avg.toFixed(1)}점 (흩어짐 ±${sd.toFixed(0)}, 가운데 ${totals[GAMES / 2]}, 최저 ${totals[0]}·최고 ${totals[GAMES - 1]}) · 보너스 ${pct(bonus / GAMES)} · 다섯 같은 눈 50점 ${pct(fiveGames / GAMES)}`);
  if (level === 10) top = { filled, totals, avg };
}
console.log("  10단계가 칸을 0점 아닌 점수로 채운 비율:");
console.log("   " + CATEGORIES.map((c) => `${c} ${pct(top.filled[c] / GAMES, 0)}`).join(" · "));
const over200 = top.totals.filter((x) => x >= 200).length;
const over250 = top.totals.filter((x) => x >= 250).length;
console.log(`  10단계 200점 이상 ${pct(over200 / GAMES)} · 250점 이상 ${pct(over250 / GAMES)}`);
check(`단계 설명의 평균 점수가 지금 계산과 같음 (${averages.join("·")})`, averages.every((v, i) => v === VS_AVERAGE[i]));
check("단계가 오를수록 평균이 높아짐", averages.every((v, i) => i === 0 || v > averages[i - 1]));

/* ---------- 단계별 컴퓨터끼리 겨루면: 10단계를 상대로 이길 확률 ---------- */
console.log("\n[10단계 컴퓨터와 각자 한 판씩 한 점수 견주기] (단계마다 1000번, 비기면 반 번. 실제 대결에서 10단계는 마지막 칸에 넘을 점수를 노려서 조금 더 세요)");
for (const level of [1, 4, 7, 9]) {
  const ra = seededRandom(5000 + level);
  const rb = seededRandom(9000 + level);
  let win = 0;
  for (let g = 0; g < 1000; g++) {
    const a = soloGame(level, ra).total;
    const b = soloGame(10, rb).total;
    win += a > b ? 1 : a === b ? 0.5 : 0;
  }
  console.log(`  ${level}단계: ${pct(win / 1000)}`);
}

/* ---------- 오늘의 주사위 ---------- */
console.log("\n[오늘의 주사위]");
{
  const D = "2026-12-02";
  const facesOf = (date) =>
    Array.from({ length: 12 * 3 * 5 }, (_, i) => dailyFace(date, Math.floor(i / 15), Math.floor(i / 5) % 3, i % 5));
  check("같은 날은 늘 같은 눈", facesOf(D).join() === facesOf(D).join());
  check("다른 날은 다른 눈", facesOf(D).join() !== facesOf(addDays(D, 1)).join());
  check("눈은 1~6", facesOf(D).every((f) => f >= 1 && f <= 6));
  // 앱(비행기오락실 daily.test.ts)에 고정한 값과 같음: 11-27(앱은 금요일 보통 → 5단계) 144, 11-28·11-29(7단계) 127·163
  check(
    "앱과 같은 눈·같은 컴퓨터 점수",
    dailyBotScore("2026-11-27", 5) === 144 && dailyTarget("2026-11-28") === 127 && dailyTarget("2026-11-29") === 163,
  );
  check(
    "요일 난이도: 월~목 5단계 · 금·토·일 7단계",
    dailyTarget("2026-12-03") === dailyBotScore("2026-12-03", 5) && dailyTarget("2026-12-04") === dailyBotScore("2026-12-04", 7),
  );
  check("쉬움 날 단계표", DAILY_BOT_LEVEL.easy === 3);

  // 1년 동안의 목표 점수와, 단계별 컴퓨터가 같은 날 주사위로 했을 때 성공(목표 이상) 비율
  const days = Array.from({ length: 364 }, (_, i) => addDays("2026-12-07", i));
  const playDay = (date, level, random) => {
    let sheet = {};
    for (let t = 0; t < 12; t++) {
      let turn = newTurn();
      for (;;) {
        const move = botMoveAt(level, sheet, turn, random);
        if ("write" in move) {
          sheet = writeScore(sheet, turn, move.write);
          break;
        }
        const held = turn.rolls === 0 ? turn.held : move.roll;
        turn = rollTurn({ ...turn, held }, dailyFaces(date, t, turn.rolls));
      }
    }
    return totalOf(sheet);
  };
  check("목표 점수가 40~330점 사이", days.map(dailyTarget).every((x) => x > 40 && x < 330));
  for (const lv of ["medium", "hard"]) {
    const ds = days.filter((d) => levelOf(d) === lv);
    const avg = Math.round(ds.reduce((sum, d) => sum + dailyTarget(d), 0) / ds.length);
    const rates = [3, 5, 7, 10].map((level) => {
      const random = seededRandom(777 + level);
      const ok = ds.filter((d) => playDay(d, level, random) >= dailyTarget(d)).length;
      return `${level}단계 ${pct(ok / ds.length)}`;
    });
    console.log(
      `  ${lv === "medium" ? "보통 날(월~목, 5단계)" : "어려움 날(금·토·일, 7단계)"} ${ds.length}일: 목표 평균 ${avg}점 · 성공 비율 ${rates.join(" · ")}`,
    );
  }

  // 저장: 이어 하기, 끝난 날은 바뀌지 않음, 오래된 날 지우기
  const store = new Map();
  globalThis.window = { localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) } };
  check("처음엔 아직 안 함", dailyProgress(loadDailySaves(), D).kind === "new");
  let state = { sheet: {}, turn: rollTurn(newTurn(), dailyFaces(D, 0, 0)), target: dailyTarget(D) };
  saveDaily(D, state, D);
  check("굴리면 하는 중", dailyProgress(loadDailySaves(), D).kind === "playing" && loadDailySaves()[D].turn.rolls === 1);
  for (const cat of CATEGORIES) {
    const turn = rollTurn(newTurn(), dailyFaces(D, Object.keys(state.sheet).length, 0));
    state = { ...state, sheet: writeScore(state.sheet, turn, cat), turn: newTurn() };
  }
  saveDaily(D, state, D);
  const done = dailyProgress(loadDailySaves(), D);
  check(
    "12칸 채우면 끝·성공 여부",
    done.kind === "done" && done.total === totalOf(state.sheet) && done.success === done.total >= state.target,
  );
  saveDaily(D, { sheet: {}, turn: newTurn(), target: 0 }, D);
  check("끝난 날은 다시 저장해도 그대로", dailyProgress(loadDailySaves(), D).kind === "done");
  store.set(
    "jmb-dice-daily-v1",
    JSON.stringify({ ...JSON.parse(store.get("jmb-dice-daily-v1")), 어제: {}, "2026-12-01": { sheet: { ones: 99 } } }),
  );
  check("망가진 값은 버림", Object.keys(loadDailySaves()).join() === D);
  saveDaily(addDays(D, 367), { sheet: {}, turn: newTurn(), target: 100 }, addDays(D, 367));
  check("1년 지난 날은 지움", !loadDailySaves()[D]);
  // 연속 성공: 성공한 날만 세요
  store.clear();
  const win = (date) => {
    let sheet = {};
    for (const cat of CATEGORIES) sheet = writeScore(sheet, rollTurn(newTurn(), dailyFaces(date, 0, 0)), cat);
    saveDaily(date, { sheet, turn: newTurn(), target: 0 }, date);
  };
  win("2026-12-01");
  win("2026-12-02");
  check("이틀 연속 성공", dailyStatus("2026-12-02").streak === 2 && dailyStatus("2026-12-03").streak === 2);
  delete globalThis.window;
}

console.log(failed ? `\n실패 ${failed}개` : "\n모두 통과");
process.exit(failed ? 1 : 0);
