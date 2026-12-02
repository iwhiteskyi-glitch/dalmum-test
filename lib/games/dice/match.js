// 족보 주사위 방 대결(2~4명): 한 명씩 돌아가며 한 차례(3번까지 굴리고 한 칸 적기)를 하고, 모두 12칸을 채우면 판이 끝난다.
// 방장 폰만 이 상태를 바꾸고 모두에게 그대로 알린다 (숨길 것이 없다: 주사위·찜·점수판 모두 공개).
// 주사위는 방장 폰이 굴려서 폰마다 같은 눈이 보인다. 첫 판 선공은 룰렛, 다음 판은 이긴 사람부터.
import { pickOpener, SPIN_MS } from "../opening.js";
import { BOT_LEVELS } from "./ai.js";
import {
  bestOpenCategory,
  canRoll,
  canWrite,
  DICE_COUNT,
  isSheetFull,
  newTurn,
  randomFace,
  rollTurn,
  scoreFor,
  toggleHold,
  totalOf,
  writeScore,
} from "./dice.js";
export const WINS_OPTIONS = [1, 2, 3];
/** 차례 시간(초). 0은 제한 없음 (혼자 하기도 0) */
export const TURN_SECONDS = [30, 60, 0];
/** 대기실에서 고르는 컴퓨터 실력: 쉬움·보통·어려움 (ai.ts의 단계 번호) */
export const BOT_LEVEL_OPTIONS = [2, 6, 9];
export const DEFAULT_DICE_SETTINGS = { winsToChampion: 2, turnSeconds: 60, botLevel: 6 };
export function isValidDiceSettings(value) {
  const v = value;
  return (
    typeof v === "object" &&
    v !== null &&
    WINS_OPTIONS.includes(v.winsToChampion) &&
    TURN_SECONDS.includes(v.turnSeconds) &&
    Number.isInteger(v.botLevel) &&
    v.botLevel >= 1 &&
    v.botLevel <= BOT_LEVELS
  );
}
export const isRoundOver = (match) => match.round.winners !== null;
export const isMatchOver = (match) => match.champions.length > 0;
const endsAt = (settings, from) => (settings.turnSeconds > 0 ? from + settings.turnSeconds * 1000 : 0);
/** 선공부터 자리 순서대로 */
function orderFrom(players, starter) {
  const i = Math.max(0, players.indexOf(starter));
  return [...players.slice(i), ...players.slice(0, i)];
}
function roundFor(settings, players, starter, now, opening) {
  const order = orderFrom(players, starter);
  const round = {
    order,
    turn: order[0],
    current: newTurn(),
    rollSeq: 0,
    holds: 0,
    sheets: Object.fromEntries(order.map((id) => [id, {}])),
    written: null,
    turnEndsAt: endsAt(settings, opening ? now + SPIN_MS : now),
    opening,
    winners: null,
  };
  return round;
}
export function startMatch(settings, players, now, random) {
  return {
    settings,
    players,
    roundNumber: 1,
    wins: Object.fromEntries(players.map((p) => [p, 0])),
    champions: [],
    // 첫 판 선공은 무작위로 정하고, 화면에서 룰렛이 멈출 때까지 차례 시간을 미룬다
    round: roundFor(settings, players, pickOpener(players, random), now, true),
  };
}
export function nextRound(match, now) {
  if (!isRoundOver(match) || isMatchOver(match)) return null;
  // 다음 판은 지난 판에 이긴 사람부터 (여럿이면 그중 차례가 빨랐던 사람)
  const starter = match.round.winners[0] ?? match.players[0];
  return {
    ...match,
    roundNumber: match.roundNumber + 1,
    round: roundFor(match.settings, match.players, starter, now, false),
  };
}
export const restartMatch = (match, now, random) => startMatch(match.settings, match.players, now, random);
const myTurn = (match, id) => !isRoundOver(match) && match.round.turn === id;
/** 총점이 가장 높은 사람들이 1승씩 */
function endRound(match) {
  const { order, sheets } = match.round;
  const best = Math.max(...order.map((id) => totalOf(sheets[id])));
  const winners = order.filter((id) => totalOf(sheets[id]) === best);
  const wins = { ...match.wins };
  for (const id of winners) wins[id] = (wins[id] ?? 0) + 1;
  const champions = match.players.filter((p) => wins[p] >= match.settings.winsToChampion);
  return { ...match, wins, champions, round: { ...match.round, winners, turnEndsAt: 0 } };
}
/** 다음 사람에게 차례를 넘긴다. 다음 사람의 점수판이 다 찼으면 (모두 12차례를 끝냈으면) 판이 끝난다 */
function passTurn(match, nextId, now) {
  if (isSheetFull(match.round.sheets[nextId])) return endRound(match);
  return {
    ...match,
    round: { ...match.round, turn: nextId, current: newTurn(), holds: 0, turnEndsAt: endsAt(match.settings, now) },
  };
}
const nextOf = (order, id) => order[(order.indexOf(id) + 1) % order.length];
/** 굴리기. rolls는 보낸 폰이 본 굴린 횟수 (두 번 눌러서 두 번 굴러가지 않게). 못 굴리면 null */
export function roll(match, from, rolls, random) {
  const { round } = match;
  if (!myTurn(match, from) || round.current.rolls !== rolls || !canRoll(round.current)) return null;
  return {
    ...match,
    round: {
      ...round,
      current: rollTurn(round.current, randomFace(random)),
      rollSeq: round.rollSeq + 1,
      holds: 0,
      opening: false,
    },
  };
}
/** 찜 켜고 끄기 (on으로 정해서 보낸다: 늦게 와도 뒤집히지 않게) */
export function hold(match, from, slot, on) {
  const { current } = match.round;
  if (!myTurn(match, from) || !Number.isInteger(slot) || slot < 0 || slot >= DICE_COUNT) return null;
  if (current.held[slot] === on) return null;
  const next = toggleHold(current, slot);
  return next === current ? null : { ...match, round: { ...match.round, current: next, holds: match.round.holds + 1 } };
}
/** 칸에 적고 다음 사람에게 넘긴다. 못 적으면 null */
export function write(match, from, category, now) {
  const { round } = match;
  if (!myTurn(match, from)) return null;
  const sheet = round.sheets[from];
  if (!canWrite(sheet, round.current, category)) return null;
  const written = {
    seq: (round.written?.seq ?? 0) + 1,
    id: from,
    category,
    points: scoreFor(category, round.current.dice),
  };
  const next = {
    ...match,
    round: {
      ...round,
      sheets: { ...round.sheets, [from]: writeScore(sheet, round.current, category) },
      written,
      opening: false,
    },
  };
  return passTurn(next, nextOf(round.order, from), now);
}
/** 시간이 흐름: 차례 시간이 다 되면 (안 굴렸으면 한 번 굴린 뒤) 가장 점수가 높은 빈칸에 저절로 적는다. 바뀐 게 없으면 null */
export function advanceTime(match, now, random) {
  const { round } = match;
  if (isRoundOver(match) || match.settings.turnSeconds === 0 || now < round.turnEndsAt) return null;
  const rolled = round.current.rolls > 0 ? match : roll(match, round.turn, 0, random);
  const { current, sheets, turn } = rolled.round;
  return write(rolled, turn, bestOpenCategory(sheets[turn], current.dice), now);
}
/** 경기 도중 나간 사람을 뺀다. 그 사람 차례였으면 다음 사람에게 (남은 사람이 2명 이상일 때만 불린다) */
export function removePlayer(match, id, now) {
  if (!match.players.includes(id)) return match;
  const { round } = match;
  const without = (record) => Object.fromEntries(Object.entries(record).filter(([p]) => p !== id));
  const next = {
    ...match,
    players: match.players.filter((p) => p !== id),
    wins: without(match.wins),
    champions: match.champions.filter((p) => p !== id),
    round: {
      ...round,
      order: round.order.filter((p) => p !== id),
      sheets: without(round.sheets),
      winners: round.winners && round.winners.filter((p) => p !== id),
    },
  };
  // 끝난 판의 승자가 모두 나갔으면 다음 판은 첫 자리 사람부터 (nextRound)
  if (isRoundOver(match)) return next;
  return round.turn === id ? passTurn(next, nextOf(round.order, id), now) : next;
}
