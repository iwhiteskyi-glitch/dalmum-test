"use client";

import { useEffect, useState } from "react";
import { track } from "@vercel/analytics";
import styles from "@/components/fortune/fortune.module.css";
import t from "@/components/fortune/today.module.css";
import g from "./gunghap.module.css";
import m from "./mbti.module.css";
import TEXTS from "@/lib/mbti/mbtiTexts.json";
import {
  AXES,
  LETTER_PLAIN,
  BASE,
  isType,
  mbtiReading,
  scoreBand,
  temperament,
  encodeMbtiLink,
  decodeMbtiLink,
} from "@/lib/mbti/mbti";
import { shareResult, copyText } from "@/lib/fortune/shareResult";
import { SITE } from "@/lib/site";
import { keepResult, restoreOnBack } from "@/lib/backRestore";
import { Stars } from "@/components/fortune/parts";
import { RELATION_LABELS } from "./GunghapForm";

const AREAS = RELATION_LABELS.filter(([key]) => key !== "all");
const REL_NAME = Object.fromEntries(RELATION_LABELS);
const SAVE_KEY = "jmb-mbti-me-v1";
const EMPTY = [null, null, null, null];

const loadMine = () => {
  try {
    const v = window.localStorage.getItem(SAVE_KEY);
    return isType(v) ? v : null;
  } catch {
    return null;
  }
};
const saveMine = (type) => {
  try {
    if (type) window.localStorage.setItem(SAVE_KEY, type);
    else window.localStorage.removeItem(SAVE_KEY);
  } catch {
    /* 저장할 수 없는 브라우저면 기억하지 않아요 */
  }
};

/** 한 사람의 네 글자 고르기 — 줄마다 두 글자 중 하나 */
function TypePicker({ who, letters, onPick }) {
  const type = letters.every(Boolean) ? letters.join("") : null;
  return (
    <fieldset className={m.picker}>
      <legend className={m.pickerHead}>
        <span>{who}의 MBTI</span>
        <b className={type ? m.typeOn : m.typeOff} aria-live="polite">
          {letters.map((l, i) => l || "_").join("")}
        </b>
      </legend>
      {AXES.map((axis, i) => (
        <div key={axis.key} className={m.axisRow} role="radiogroup" aria-label={`${who} · ${axis.name}`}>
          <p className={m.axisName}>{axis.name}</p>
          <div className={m.axisBtns}>
            {axis.letters.map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={letters[i] === l}
                className={`${m.letterBtn} ${letters[i] === l ? m.letterOn : ""}`}
                onClick={() => onPick(i, l)}
              >
                <b>
                  {l} <small>{LETTER_PLAIN[l][0]}</small>
                </b>
                <span>{LETTER_PLAIN[l][1]}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </fieldset>
  );
}

function MbtiForm({ onSubmitted }) {
  const [me, setMe] = useState(EMPTY);
  const [partner, setPartner] = useState(EMPTY);
  const [remember, setRemember] = useState(false);
  const [relation, setRelation] = useState("all");
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = loadMine();
    if (saved) {
      setMe(saved.split(""));
      setRemember(true);
    }
  }, []);

  const pick = (set) => (i, l) => {
    set((cur) => cur.map((x, j) => (j === i ? l : x)));
    setError("");
  };

  function submit(e) {
    e.preventDefault();
    const a = me.join("");
    const b = partner.join("");
    if (!isType(a)) {
      setError("나의 네 글자를 모두 골라 주세요.");
      return;
    }
    if (!isType(b)) {
      setError("상대의 네 글자를 모두 골라 주세요.");
      return;
    }
    saveMine(remember ? a : null);
    onSubmitted(a, b, relation);
  }

  return (
    <form id="mbti-form" className={styles.form} onSubmit={submit} noValidate>
      <p className={m.formLead}>
        줄마다 더 가까운 쪽을 하나씩 눌러 주세요. 알고 있는 유형이 있으면 그 글자를 그대로 고르면 돼요.
      </p>
      <TypePicker who="나" letters={me} onPick={pick(setMe)} />
      <label className={styles.check}>
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        <span>
          내 유형만 이 기기에 기억하기
          <small className={styles.checkHelp}>상대 유형은 저장하지 않아요. 선택하면 내 네 글자만 이 기기(브라우저)에 남아요.</small>
        </span>
      </label>

      <p className={styles.sectionDivider}>상대방 유형</p>
      <TypePicker who="상대" letters={partner} onPick={pick(setPartner)} />

      <div className={styles.fieldset}>
        <p className={styles.legend}>두 사람은 어떤 사이인가요?</p>
        <div className={styles.areaChecks} role="radiogroup" aria-label="두 사람의 관계">
          {RELATION_LABELS.map(([key, label]) => (
            <label key={key} className={`${styles.areaCheck} ${relation === key ? styles.areaCheckOn : ""}`}>
              <input type="radio" name="mbti-relation" checked={relation === key} onChange={() => setRelation(key)} />
              {label}
            </label>
          ))}
        </div>
        <p className={styles.checkHelp} style={{ marginTop: 6 }}>
          사이마다 점수 매기는 방식이 달라요. 고른 사이의 풀이를 먼저 보여 드리고, 다른 사이의 풀이도 아래에서 펼쳐 볼 수 있어요.
        </p>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <button type="submit" className={styles.cta}>
        MBTI 궁합 보기
      </button>
      <p className={styles.formNote}>고른 유형은 서버로 보내지 않고 이 화면 안에서만 계산해요.</p>
    </form>
  );
}

export default function MbtiView() {
  const [result, setResult] = useState(() => restoreOnBack("mbti"));
  const [shared, setShared] = useState(null);

  useEffect(() => {
    const got = decodeMbtiLink(window.location.hash);
    if (!got) return;
    setShared(got);
    track("mbti_shared_link_opened");
  }, []);

  function onSubmitted(me, partner, relation) {
    const next = { me, partner, relation };
    setResult(next);
    keepResult("mbti", next);
    setShared(null);
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    track("mbti_result_viewed", { relation });
    requestAnimationFrame(() => document.getElementById("mbti-result")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <>
      {shared && (
        <>
          <p className={styles.sharedNote}>
            친구가 보낸 <b>MBTI 궁합 결과</b>예요. 아래에서 나도 바로 볼 수 있어요.
          </p>
          <div className={styles.result}>
            <div className={t.zone}>
              <p className={t.zoneLabel}>친구가 보낸 MBTI 궁합 결과</p>
              <MbtiResult {...shared} snapshot />
            </div>
          </div>
          <p className={styles.sectionDivider}>나도 MBTI 궁합 보기</p>
        </>
      )}
      <MbtiForm onSubmitted={onSubmitted} />
      <div id="mbti-result" className={styles.result} aria-live="polite">
        {result && (
          <div className={t.zone}>
            <p className={t.zoneLabel}>우리 MBTI 궁합 결과</p>
            <MbtiResult key={`${result.me}-${result.partner}-${result.relation}`} {...result} />
          </div>
        )}
      </div>
    </>
  );
}

/** 줄 하나에서 두 사람이 어땠는지: "나 I · 상대 E" */
const whoLine = (me, partner, i) => `나 ${me[i]}(${LETTER_PLAIN[me[i]][0]}) · 상대 ${partner[i]}(${LETTER_PLAIN[partner[i]][0]})`;

function MbtiResult({ me, partner, relation, snapshot = false }) {
  const r = mbtiReading(me, partner, relation);
  const [hint, setHint] = useState("");
  if (!r) return null;
  const title = TEXTS.bands[scoreBand(r.score)];
  const summary = TEXTS.sameSummary[r.sameCount];
  const stars = Math.min(5, Math.max(1, Math.round(r.score / 20)));
  const tA = temperament(me);
  const tB = temperament(partner);
  const [pairName, pairText] = TEXTS.temperamentPairs[r.temperaments];
  const states = r.axes.map((a) => TEXTS.axes[a.key][a.state]);
  const mainAreas = relation === "all" ? AREAS : AREAS.filter(([key]) => key === relation);
  const otherAreas = relation === "all" ? [] : AREAS.filter(([key]) => key !== relation);
  const sameLetters = r.axes.map((a, i) => (a.same ? me[i] : null)).filter(Boolean);
  const url = `${SITE.url}/gunghap/mbti${encodeMbtiLink(me, partner, relation)}`;

  async function share() {
    const head = `우리 MBTI 궁합 ${r.score}점\n${me} × ${partner} · "${title}"`;
    const shortText = `${head}\n\n${summary}`;
    const fullText = [
      head,
      summary,
      `[두 사람의 기질 · ${pairName}]\n${pairText}`,
      `[잘 맞는 점]\n${states.map((s) => `- ${s.good}`).join("\n")}`,
      `[조심할 점]\n${states.map((s) => `- ${s.care}`).join("\n")}`,
      "— 재미로봄 MBTI 궁합",
    ].join("\n\n");
    setHint("");
    try {
      const res = await shareResult({ title: "재미로봄 MBTI 궁합", shortText, fullText, url });
      track("mbti_shared", { mode: res.mode });
      if (res.mode === "copied") setHint("공유 글과 링크를 복사했어요. 붙여넣어 보내 주세요.");
    } catch (e) {
      if (e.name !== "AbortError") setHint("공유하지 못했어요. '링크 복사' 버튼을 이용해 주세요.");
    }
  }
  async function copyLink() {
    setHint((await copyText(url)) ? "링크를 복사했어요." : "링크를 복사하지 못했어요.");
  }

  return (
    <>
      <section className={`${t.panel} ${g.panel}`} aria-labelledby="mbti-title">
        <p className={t.date}>두 사람의 MBTI 네 글자를 줄마다 견줘 본 궁합</p>
        <div className={t.match}>
          <div className={t.matchRow}>
            <span className={t.matchChip}>
              <small>나</small>
              {me}
            </span>
            <span className={t.matchOp} aria-hidden="true">
              ×
            </span>
            <span className={t.matchChip}>
              <small>상대</small>
              {partner}
            </span>
          </div>
          <p className={t.matchResult}>
            {r.sameCount > 0 && (
              <>
                같은 글자는 <b>{sameLetters.join(" · ")}</b>예요.{" "}
              </>
            )}
            {relation === "all" ? "네 사이 점수표의 평균" : `${REL_NAME[relation]} 점수표`}로 점수를 매겼어요.
          </p>
        </div>

        <div className={t.scoreRow}>
          <div className={t.ring} style={{ "--p": r.score }} role="img" aria-label={`MBTI 궁합 점수 100점 중 ${r.score}점`}>
            <span className={t.ringNum}>
              {r.score}
              <small>점</small>
            </span>
          </div>
          <div className={t.scoreSide}>
            <p className={t.god}>{relation === "all" ? "네 사이 평균으로 본 궁합" : `${REL_NAME[relation]}로 본 궁합`}</p>
            <h2 id="mbti-title" className={t.title}>
              {title}
            </h2>
            <Stars n={stars} label="MBTI 궁합" />
          </div>
        </div>
        <p className={t.overall}>{summary}</p>
      </section>

      <section className={`${t.card} ${g.cScore}`} aria-labelledby="mbti-score-title">
        <h2 id="mbti-score-title" className={t.cardTitle}>
          점수는 이렇게 나왔어요
        </h2>
        <p className={t.cardLead}>
          기본 {BASE}점에서 시작해 네 글자 줄마다 점수를 더해요.{" "}
          {relation === "all"
            ? "사이를 고르지 않아서 네 사이 점수표의 평균을 썼어요. 평균을 내면 결정하는 기준(T/F)은 같아도 달라도 점수가 같아요."
            : `${REL_NAME[relation]} 점수표는 줄마다 같을 때와 다를 때 점수가 이렇게 달라요.`}
        </p>
        <ul className={g.scoreList}>
          {r.axes.map((a, i) => (
            <li key={a.key}>
              <span className={g.scoreName}>
                {AXES[i].name} ({AXES[i].letters.join("/")})
                <span className={g.scoreWhat}>
                  {whoLine(me, partner, i)} — {a.same ? "같아요" : "서로 달라요"}
                </span>
                <small>
                  같으면 +{a.rule[0]} · 다르면 +{a.rule[1]}
                </small>
              </span>
              <span className={g.scoreBar} aria-hidden="true">
                <i style={{ width: `${(a.points / a.max) * 100}%` }} />
              </span>
              <b>+{a.points}</b>
            </li>
          ))}
        </ul>
        <p className={g.scoreSum}>
          {BASE} {r.axes.map((a) => `+ ${a.points}`).join(" ")} = <b>{r.score}점</b>
        </p>
        <details className={t.more}>
          <summary>점수표는 어떻게 정했어요?</summary>
          <p className={g.small}>
            이 사이트가 재미로 정한 점수표예요. 연인·썸은 세상을 보는 눈(S/N)과 생활하는 방식(J/P)이 같으면 더 주고(S/N이
            가장 커요), 힘을 얻는 곳(E/I)과 결정하는 기준(T/F)은 서로 다르면 채워 준다고 보고 더 줘요. 친구와 가족은 네 줄
            모두 같을수록 더 주는데, 친구는 S/N을, 가족은 J/P를 가장 크게 봐요. 일로 만난 사이는 E/I와 T/F가 다르면 역할이
            나뉜다고 보고 더 주고, 일정을 맞추는 J/P와 S/N은 같을수록 더 줘요(J/P가 가장 커요). 네 사이 모두 줄마다 높은 쪽
            점수를 합하면 55점이라 최고 100점이에요. &lsquo;전부 보기&rsquo;는 네 사이 점수를 줄마다 평균 내서, 가장 높아도
            96점이에요.
          </p>
          <p className={g.small}>
            성격 유형이 같거나 다르다고 관계가 좋고 나쁨이 정해지지는 않아요. 점수보다 아래 풀이에서 두 사람이 어떻게
            다른지 살펴보는 데 써 주세요.
          </p>
        </details>
      </section>

      <section className={`${t.card} ${g.cArea}`} aria-labelledby="mbti-axes-title">
        <h2 id="mbti-axes-title" className={t.cardTitle}>
          네 글자씩 견줘 보면
        </h2>
        <p className={t.cardLead}>MBTI는 네 줄에서 한 글자씩 골라 네 글자를 만들어요. 줄마다 두 사람이 어떤지 풀었어요.</p>
        {r.axes.map((a, i) => {
          const s = states[i];
          return (
            <div key={a.key} className={m.axisCard}>
              <h3 className={m.axisTitle}>
                <span className={m.axisNo}>{i + 1}</span>
                {AXES[i].name} · {a.state === "diff" ? `나 ${me[i]}, 상대 ${partner[i]}` : s.label}
              </h3>
              <p className={m.axisPlain}>
                {AXES[i].letters.map((l) => `${l}(${LETTER_PLAIN[l][0]}): ${LETTER_PLAIN[l][1]}`).join(" / ")}
              </p>
              <p className={g.para}>{s.text}</p>
              <dl className={t.areas}>
                {mainAreas.map(([key, label]) => (
                  <div key={key} className={t.area}>
                    <dt>
                      <span className={`${g.tag} ${g[`tag_${key}`]}`}>{label}</span>
                    </dt>
                    <dd>{s.rel[key]}</dd>
                  </div>
                ))}
              </dl>
              {otherAreas.length > 0 && (
                <details className={t.more}>
                  <summary>다른 사이로 보면</summary>
                  <dl className={t.areas}>
                    {otherAreas.map(([key, label]) => (
                      <div key={key} className={t.area}>
                        <dt>
                          <span className={`${g.tag} ${g[`tag_${key}`]}`}>{label}</span>
                        </dt>
                        <dd>{s.rel[key]}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}
            </div>
          );
        })}
      </section>

      <section className={`${t.card} ${g.cPoints}`} aria-labelledby="mbti-points-title">
        <h2 id="mbti-points-title" className={t.cardTitle}>
          잘 맞는 점 · 조심할 점
        </h2>
        <div className={`${t.todo} ${g.todo}`}>
          <div className={t.doBox}>
            <h3>잘 맞는 점</h3>
            <ul>
              {states.map((s) => (
                <li key={s.good}>{s.good}</li>
              ))}
            </ul>
          </div>
          <div className={`${t.dontBox} ${g.care}`}>
            <h3>조심할 점</h3>
            <ul>
              {states.map((s) => (
                <li key={s.care}>{s.care}</li>
              ))}
            </ul>
          </div>
        </div>
        <h3 className={g.subTitle}>함께해 보면 좋은 것</h3>
        <ul className={g.chips}>
          {states.map((s) => (
            <li key={s.together}>{s.together}</li>
          ))}
        </ul>
      </section>

      <section className={`${t.card} ${g.cDay}`} aria-labelledby="mbti-temp-title">
        <h2 id="mbti-temp-title" className={t.cardTitle}>
          두 사람의 기질
        </h2>
        <p className={t.cardLead}>
          성향이 비슷한 유형끼리 네 묶음(기질)으로 나눠 보기도 해요. S인 사람은 마지막 글자(J·P)로, N인 사람은 세 번째 글자(T·F)로 묶어요.
        </p>
        <div className={g.dayRow}>
          {[
            ["나", me, tA],
            ["상대", partner, tB],
          ].map(([who, type, tp], i) => (
            <span key={who} style={{ display: "contents" }}>
              {i === 1 && (
                <span className={g.dayOp} aria-hidden="true">
                  ↔
                </span>
              )}
              <span className={g.dayChip}>
                <small>
                  {who} · {type}
                </small>
                {tp} {TEXTS.temperaments[tp][0]}
                <em>{TEXTS.temperaments[tp][1]}</em>
              </span>
            </span>
          ))}
        </div>
        <p className={g.dayName}>
          <b>{pairName}</b>
        </p>
        <p className={g.para}>{pairText}</p>
      </section>

      <section className={`${t.card} ${g.cElement}`} aria-labelledby="mbti-types-title">
        <h2 id="mbti-types-title" className={t.cardTitle}>
          각자의 유형 한눈에
        </h2>
        <p className={t.cardLead}>유형마다 흔히 이렇게 설명해요. 같은 유형이라도 사람마다 다를 수 있어요.</p>
        <div className={m.typeCards}>
          {[
            ["나", me],
            ["상대", partner],
          ].map(([who, type]) => {
            const info = TEXTS.types[type];
            return (
              <div key={who} className={m.typeCard}>
                <p className={m.typeHead}>
                  <small>{who}</small>
                  <b>{type}</b>
                </p>
                <p className={m.typeKeys}>{info.keywords.join(" · ")}</p>
                <p className={g.small}>{info.text}</p>
                <p className={m.typeWants}>
                  <b>이런 걸 고마워해요</b> {info.wants}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {!snapshot && (
        <section className={`${t.card} ${g.cShare}`} aria-labelledby="mbti-share-title">
          <h2 id="mbti-share-title" className={t.cardTitle}>
            결과 보내기
          </h2>
          <p className={t.cardLead}>링크에는 두 사람의 네 글자와 고른 사이만 담겨요. 받은 사람은 같은 결과를 바로 봐요.</p>
          <div className={styles.shareRow}>
            <button type="button" className={styles.cta} onClick={share}>
              친구에게 알려주기
            </button>
            <button type="button" className={styles.ghostSm} onClick={copyLink}>
              링크 복사
            </button>
          </div>
          {hint && <p className={styles.shareHint}>{hint}</p>}
        </section>
      )}

      <p className={g.disclaimer}>
        이미 알고 있는 MBTI 유형을 넣어 재미로 보는 풀이와 점수예요. 공식 검사가 아니고, 관계의 좋고 나쁨을 판정하지
        않아요. MBTI와 Myers-Briggs Type Indicator는 미국 The Myers &amp; Briggs Foundation의 상표 또는 등록 상표이며, 이
        사이트는 이 재단이나 검사를 펴내는 The Myers-Briggs Company와 관련이 없어요.
      </p>
    </>
  );
}
