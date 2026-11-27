// MBTI 궁합 계산 — 두 사람의 네 글자를 줄마다 견주고(같음/다름), 고른 사이에 맞는 점수표로 점수를 매겨요.
// 점수표는 이 사이트가 재미로 정한 것이라, 화면에서 줄마다 무엇을 몇 점 받았는지 그대로 보여 줘요.

/** 네 줄. letters[0]·letters[1]이 그 줄의 두 글자 */
export const AXES = [
  { key: "EI", letters: ["E", "I"], name: "힘을 얻는 곳" },
  { key: "SN", letters: ["S", "N"], name: "세상을 보는 눈" },
  { key: "TF", letters: ["T", "F"], name: "결정하는 기준" },
  { key: "JP", letters: ["J", "P"], name: "생활하는 방식" },
];

/** 글자마다 처음 보는 사람도 고를 수 있는 쉬운 설명 */
export const LETTER_PLAIN = {
  E: ["외향", "사람들과 어울리면 힘이 나요"],
  I: ["내향", "혼자 있는 시간에 힘이 차요"],
  S: ["감각", "눈앞의 사실과 경험을 믿어요"],
  N: ["직관", "숨은 뜻과 가능성을 먼저 봐요"],
  T: ["사고", "논리와 원칙으로 따져서 정해요"],
  F: ["감정", "사람의 마음과 관계를 먼저 생각해요"],
  J: ["판단", "계획을 세우고 정한 대로 해요"],
  P: ["인식", "그때그때 상황에 맞춰 움직여요"],
};

export const TYPES = [
  "ISTJ", "ISFJ", "INFJ", "INTJ",
  "ISTP", "ISFP", "INFP", "INTP",
  "ESTP", "ESFP", "ENFP", "ENTP",
  "ESTJ", "ESFJ", "ENFJ", "ENTJ",
];

export const RELATIONS = ["love", "friend", "family", "work"];

export const BASE = 45;

/**
 * 사이마다 줄별 점수 [같을 때, 다를 때]. 사이마다 네 줄 최고점의 합이 55라 최고 100점이에요.
 *  - 연인: S/N(가장 크게)·J/P는 같을수록, E/I·T/F는 다르면 서로 채워 준다고 보고 더 줘요.
 *  - 친구: 네 줄 모두 같을수록(S/N이 가장 커요).
 *  - 가족: 네 줄 모두 같을수록(함께 지내는 생활 방식 J/P가 가장 커요).
 *  - 일: E/I·T/F는 다르면 역할이 나뉜다고 보고, J/P(가장 크게)·S/N은 같을수록 더 줘요.
 *  화면의 "점수표는 어떻게 정했어요?"와 /gunghap/mbti 설명이 이 표를 글로 옮긴 것이라, 표를 바꾸면 그 글도 고쳐야 해요.
 */
export const SCORE_TABLE = {
  love: { EI: [6, 13], SN: [18, 2], TF: [7, 12], JP: [12, 3] },
  friend: { EI: [13, 6], SN: [19, 3], TF: [12, 6], JP: [11, 7] },
  family: { EI: [9, 7], SN: [15, 5], TF: [13, 7], JP: [18, 3] },
  work: { EI: [8, 12], SN: [12, 6], TF: [7, 14], JP: [17, 6] },
};
// '전부 보기'는 네 사이의 평균(반올림)
SCORE_TABLE.all = Object.fromEntries(
  AXES.map(({ key }) => [
    key,
    [0, 1].map((i) => Math.round(RELATIONS.reduce((s, r) => s + SCORE_TABLE[r][key][i], 0) / RELATIONS.length)),
  ])
);

export const isType = (s) => typeof s === "string" && TYPES.includes(s);

/** 기질 네 묶음: S+J, S+P, N+F, N+T */
export function temperament(type) {
  return type[1] === "S" ? `S${type[3]}` : `N${type[2]}`;
}
export const TEMPERAMENTS = ["SJ", "SP", "NF", "NT"];
/** 순서와 상관없는 기질 짝 이름(예: "SJ-NF") */
export function temperamentPair(a, b) {
  const [x, y] = [temperament(a), temperament(b)].sort((p, q) => TEMPERAMENTS.indexOf(p) - TEMPERAMENTS.indexOf(q));
  return `${x}-${y}`;
}

/**
 * 줄마다 상태: "same0"(둘 다 앞 글자) · "same1"(둘 다 뒤 글자) · "diff"(서로 다름)
 */
export function axisState(me, partner, i) {
  const { letters } = AXES[i];
  if (me[i] !== partner[i]) return "diff";
  return me[i] === letters[0] ? "same0" : "same1";
}

/** 두 사람 궁합 계산. relation은 love/friend/family/work/all */
export function mbtiReading(me, partner, relation = "all") {
  if (!isType(me) || !isType(partner)) return null;
  const table = SCORE_TABLE[relation] || SCORE_TABLE.all;
  const axes = AXES.map((axis, i) => {
    const state = axisState(me, partner, i);
    const [same, diff] = table[axis.key];
    return { key: axis.key, state, same: state !== "diff", points: state === "diff" ? diff : same, rule: [same, diff], max: Math.max(same, diff) };
  });
  const sameCount = axes.filter((a) => a.same).length;
  const score = Math.min(100, BASE + axes.reduce((s, a) => s + a.points, 0));
  return { me, partner, relation, axes, sameCount, score, temperaments: temperamentPair(me, partner) };
}

/** 점수대 이름(제목 고르기용) */
export function scoreBand(score) {
  if (score >= 92) return 0;
  if (score >= 84) return 1;
  if (score >= 76) return 2;
  if (score >= 68) return 3;
  return 4;
}

// 결과 링크: #m=INFP-ESTJ-love (유형과 고른 사이만 담아요)
export function encodeMbtiLink(me, partner, relation) {
  return `#m=${me}-${partner}-${relation}`;
}
export function decodeMbtiLink(hash) {
  const m = /^#m=([A-Z]{4})-([A-Z]{4})-(love|friend|family|work|all)$/.exec(hash || "");
  if (!m || !isType(m[1]) || !isType(m[2])) return null;
  return { me: m[1], partner: m[2], relation: m[3] };
}
