// 이름 궁합 계산 — 두 이름을 한 글자씩 번갈아 놓고 글자마다 획수를 적은 뒤, 이웃한 두 수를 더해 끝자리만
// 아랫줄에 적는 일을 두 자리가 남을 때까지 되풀이해요. 남은 두 자리를 나란히 읽은 것이 점수(0~99점)예요.
// 화면에서 계산 과정을 그대로 보여 주기 때문에, 점수만이 아니라 줄마다의 숫자도 함께 돌려줘요.

const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ".split("");
const JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ".split("");
const JONG = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ".split("")];

/** 겹쳐 쓴 자음·모음은 쪼갠 조각의 획수를 더해요 */
const PIECES = {
  ㄲ: "ㄱㄱ", ㄸ: "ㄷㄷ", ㅃ: "ㅂㅂ", ㅆ: "ㅅㅅ", ㅉ: "ㅈㅈ",
  ㄳ: "ㄱㅅ", ㄵ: "ㄴㅈ", ㄶ: "ㄴㅎ", ㄺ: "ㄹㄱ", ㄻ: "ㄹㅁ", ㄼ: "ㄹㅂ", ㄽ: "ㄹㅅ", ㄾ: "ㄹㅌ", ㄿ: "ㄹㅍ", ㅀ: "ㄹㅎ", ㅄ: "ㅂㅅ",
  ㅐ: "ㅏㅣ", ㅒ: "ㅑㅣ", ㅔ: "ㅓㅣ", ㅖ: "ㅕㅣ", ㅘ: "ㅗㅏ", ㅙ: "ㅗㅏㅣ", ㅚ: "ㅗㅣ", ㅝ: "ㅜㅓ", ㅞ: "ㅜㅓㅣ", ㅟ: "ㅜㅣ", ㅢ: "ㅡㅣ",
};

/** 모음은 두 방법 모두 똑같이 세요 */
export const VOWELS = { ㅏ: 2, ㅑ: 3, ㅓ: 2, ㅕ: 3, ㅗ: 2, ㅛ: 3, ㅜ: 2, ㅠ: 3, ㅡ: 1, ㅣ: 1 };

/**
 * 획수 세는 법 두 가지. 정해진 표준이 없어서 곳마다 다르게 세요.
 *  - line: 꺾인 선도 따로 한 획(ㄱ 2획, ㅁ 4획). 공개된 이름 궁합 계산기들이 주로 쓰는 방법이라 기본으로 삼았어요.
 *  - pen: 손을 떼지 않고 이어 쓰면 한 획(ㄱ 1획, ㅁ 3획).
 */
export const METHODS = {
  line: { ㄱ: 2, ㄴ: 2, ㄷ: 3, ㄹ: 5, ㅁ: 4, ㅂ: 4, ㅅ: 2, ㅇ: 1, ㅈ: 3, ㅊ: 4, ㅋ: 3, ㅌ: 4, ㅍ: 4, ㅎ: 3 },
  pen: { ㄱ: 1, ㄴ: 1, ㄷ: 2, ㄹ: 3, ㅁ: 3, ㅂ: 4, ㅅ: 2, ㅇ: 1, ㅈ: 2, ㅊ: 3, ㅋ: 2, ㅌ: 3, ㅍ: 4, ㅎ: 3 },
};

export const MAX_LETTERS = 6;

/** 자음·모음 하나의 획수 */
export function jamoStrokes(jamo, method = "line") {
  const table = METHODS[method];
  return [...(PIECES[jamo] || jamo)].reduce((sum, p) => sum + (table[p] ?? VOWELS[p]), 0);
}

/** 한글 한 글자를 자음·모음으로 나눠요: "홍" → ["ㅎ", "ㅗ", "ㅇ"] */
export function splitLetter(letter) {
  const i = letter.charCodeAt(0) - 0xac00;
  return [CHO[Math.floor(i / 588)], JUNG[Math.floor((i % 588) / 28)], JONG[i % 28]].filter(Boolean);
}

/** 글자 하나의 획수와 그 속사정 */
export function letterStrokes(letter, method = "line") {
  const parts = splitLetter(letter).map((jamo) => ({ jamo, n: jamoStrokes(jamo, method) }));
  return { letter, parts, total: parts.reduce((sum, p) => sum + p.n, 0) };
}

/** 적은 이름 다듬기: 띄어쓰기를 빼고, 맥에서 붙여 넣은 풀린 한글(ㅎㅗㅇ)은 한 글자로 모아요 */
export const cleanName = (raw) => String(raw ?? "").normalize("NFC").replace(/\s+/g, "");

/** 계산할 수 없는 이름이면 이유를 글로, 괜찮으면 null */
export function nameProblem(me, partner) {
  for (const [name, who] of [[me, "내 이름"], [partner, "상대 이름"]]) {
    if (!name) return { who, text: `${who}을 적어 주세요.` };
    if (/[ㄱ-ㅎㅏ-ㅣ]/.test(name)) return { who, text: `${who}에 덜 적힌 글자가 있어요. '홍길동'처럼 끝까지 적어 주세요.` };
    if (!/^[가-힣]+$/.test(name)) return { who, text: `${who}은 한글로만 적어 주세요. 영어 이름은 '제임스'처럼 소리 나는 대로 적으면 돼요.` };
    if (name.length > MAX_LETTERS) return { who, text: `${who}은 여섯 글자까지 적을 수 있어요.` };
  }
  if (me.length + partner.length < 3)
    return { who: "내 이름", text: "두 이름이 모두 한 글자면 더할 숫자가 없어요. 한쪽에 성을 붙여서 적어 주세요." };
  return null;
}

/** 두 이름을 한 글자씩 번갈아 놓기. 길이가 다르면 남는 글자를 뒤에 이어 적어요 */
function interleave(first, second) {
  const out = [];
  for (let i = 0; i < Math.max(first.length, second.length); i++) {
    if (first[i]) out.push([first[i], true]);
    if (second[i]) out.push([second[i], false]);
  }
  return out;
}

/** 숫자 한 줄에서 시작해 두 자리가 남을 때까지. 첫 줄(획수)부터 마지막 줄까지 모두 돌려줘요 */
export function addDown(numbers) {
  const rows = [numbers];
  while (rows.at(-1).length > 2) {
    const row = rows.at(-1);
    rows.push(row.slice(1).map((n, i) => (row[i] + n) % 10));
  }
  return rows;
}

/**
 * 이름 궁합 하나. first는 먼저 쓰는 이름("me"·"partner"), method는 획수 세는 법("line"·"pen").
 * letters: 번갈아 놓은 글자(누구 이름인지 포함), rows: 획수 줄부터 마지막 두 자리까지
 */
export function nameReading(me, partner, { first = "me", method = "line" } = {}) {
  const mineFirst = first === "me";
  const letters = interleave(mineFirst ? me : partner, mineFirst ? partner : me).map(([letter, isFirst]) => ({
    letter,
    mine: isFirst === mineFirst,
  }));
  const rows = addDown(letters.map((l) => letterStrokes(l.letter, method).total));
  const [tens, ones] = rows.at(-1);
  return { letters, rows, tens, ones, score: tens * 10 + ones };
}

/** 이름 전체의 획수 */
export const nameStrokes = (name, method = "line") => [...name].reduce((sum, l) => sum + letterStrokes(l, method).total, 0);

/** 두 이름을 글자로 견줘 본 것: 첫소리, 함께 든 글자·자음·모음 */
export function compareNames(me, partner) {
  const jamo = (name) => [...new Set([...name].flatMap(splitLetter))];
  const theirs = new Set(jamo(partner));
  const both = jamo(me).filter((j) => theirs.has(j));
  return {
    initials: [me, partner].map((name) => [...name].map((l) => splitLetter(l)[0]).join("")),
    letters: [...new Set(me)].filter((l) => partner.includes(l)),
    consonants: both.filter((j) => !JUNG.includes(j)),
    vowels: both.filter((j) => JUNG.includes(j)),
  };
}
