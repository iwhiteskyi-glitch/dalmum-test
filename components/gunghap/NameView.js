"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import styles from "@/components/fortune/fortune.module.css";
import t from "@/components/fortune/today.module.css";
import g from "./gunghap.module.css";
import n from "./name.module.css";
import NamePaper, { writeTime } from "./NamePaper";
import TEXTS from "@/lib/name/nameTexts.json";
import { cleanName, compareNames, letterStrokes, nameProblem, nameReading, nameStrokes } from "@/lib/name/gunghap";
import { shareResult } from "@/lib/fortune/shareResult";
import { SITE } from "@/lib/site";
import { gwaWa } from "@/lib/korean";
import { keepResult, restoreOnBack } from "@/lib/backRestore";

const ORDERS = [
  ["me", "내 이름 먼저"],
  ["partner", "상대 이름 먼저"],
];
const METHODS = [
  ["line", "꺾인 선도 따로", "ㄱ 2획 · ㅁ 4획"],
  ["pen", "이어 쓰면 한 획", "ㄱ 1획 · ㅁ 3획"],
];
const METHOD_NOTE = {
  line: "꺾인 선도 따로 세서 ㄱ은 2획이에요.",
  pen: "손을 떼지 않고 이어 쓴 선은 한 획으로 세서 ㄱ은 1획이에요.",
};
/** 자음의 이름. 낱자만 늘어놓으면 줄임말처럼 읽힐 수 있어서 이름을 함께 적어요 */
const JAMO_NAMES = {
  ㄱ: "기역", ㄲ: "쌍기역", ㄴ: "니은", ㄷ: "디귿", ㄸ: "쌍디귿", ㄹ: "리을", ㅁ: "미음", ㅂ: "비읍", ㅃ: "쌍비읍", ㅅ: "시옷",
  ㅆ: "쌍시옷", ㅇ: "이응", ㅈ: "지읒", ㅉ: "쌍지읒", ㅊ: "치읓", ㅋ: "키읔", ㅌ: "티읕", ㅍ: "피읖", ㅎ: "히읗",
};

const textOf = (score) => (score === 99 ? TEXTS.top : score === 0 ? TEXTS.bottom : TEXTS.tens[Math.floor(score / 10)]);
const samePair = (a, b) => a.me === b.me && a.partner === b.partner;
/** 획수 칸을 한 줄에 몇 개 놓을지: 세 개까지, 네 글자 이름은 두 개씩 */
const columns = (letters) => (letters === 4 ? 2 : Math.min(3, Math.max(2, letters)));

export default function NameView() {
  // view: { me, partner, first, method, seen } — 화면에만 두고 저장하지 않아요(뒤로 가기로 돌아올 때만 다시 보여 줘요)
  const [view, setView] = useState(() => restoreOnBack("name"));
  const [me, setMe] = useState(view?.me ?? "");
  const [partner, setPartner] = useState(view?.partner ?? "");
  const [problem, setProblem] = useState(null);
  // 공책을 새로 적을 때마다 하나씩 늘어요. first: 새 이름이면 다 적힐 때까지 점수를 가려 둬요
  const [writing, setWriting] = useState({ run: 0, first: false });
  const inputs = { "내 이름": useRef(null), "상대 이름": useRef(null) };

  function change(next, { write = false, first = false } = {}) {
    setView(next);
    keepResult("name", next);
    setWriting((w) => ({ run: write ? w.run + 1 : w.run, first }));
  }

  function submit(e) {
    e.preventDefault();
    const pair = { me: cleanName(me), partner: cleanName(partner) };
    const wrong = nameProblem(pair.me, pair.partner);
    setProblem(wrong);
    if (wrong) {
      inputs[wrong.who].current?.focus();
      return;
    }
    setMe(pair.me);
    setPartner(pair.partner);
    const seen = [pair, ...(view?.seen ?? []).filter((x) => !samePair(x, pair))].slice(0, 10);
    change({ ...pair, first: "me", method: view?.method ?? "line", seen }, { write: true, first: true });
    track("name_result_viewed");
    document.activeElement?.blur?.();
    showResult();
  }

  function scrollTo(id) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }
  const showResult = () => requestAnimationFrame(() => scrollTo("name-result"));

  /** '이번에 본 이름'에서 고르면 위 이름 칸도 그 이름으로 바꿔요 */
  function pickSeen(pair) {
    setMe(pair.me);
    setPartner(pair.partner);
    setProblem(null);
    change({ ...view, ...pair, first: "me" }, { write: true });
    showResult();
  }

  function tryAnother() {
    setPartner("");
    setProblem(null);
    scrollTo("name-form");
    inputs["상대 이름"].current?.focus({ preventScroll: true });
  }

  const field = (who, value, set, example, enter) => (
    <label className={n.field}>
      <span>{who}</span>
      <input
        ref={inputs[who]}
        type="text"
        value={value}
        placeholder={example}
        onChange={(e) => {
          set(e.target.value);
          setProblem(null);
        }}
        aria-invalid={problem?.who === who || undefined}
        aria-describedby={problem?.who === who ? "name-problem" : undefined}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint={enter}
        style={{ fontSize: value.length > 5 ? 16 : value.length > 4 ? 18 : undefined }}
        onKeyDown={(e) => {
          // 내 이름만 적고 엔터(폰의 '다음')를 누르면 상대 이름 칸으로 넘어가요. 한글을 조합하는 중의 엔터는 건드리지 않아요
          if (who !== "내 이름" || e.key !== "Enter" || e.nativeEvent.isComposing || !cleanName(me) || cleanName(partner)) return;
          e.preventDefault();
          inputs["상대 이름"].current?.focus();
        }}
      />
    </label>
  );

  return (
    <>
      <form id="name-form" className={styles.form} onSubmit={submit} noValidate>
        <div className={n.fields}>
          {field("내 이름", me, setMe, "홍길동", "next")}
          <span className={n.times} aria-hidden="true">
            ×
          </span>
          {field("상대 이름", partner, setPartner, "성춘향", "go")}
        </div>
        {problem && (
          <p id="name-problem" className={styles.error} role="alert">
            {problem.text}
          </p>
        )}
        <button type="submit" className={styles.cta}>
          이름 궁합 보기
        </button>
        <p className={styles.formNote}>
          성까지 한글로 적어 주세요. 두 이름은 서버로 보내지 않고, 이 기기에도 남기지 않아요.
        </p>
      </form>

      {/* 화면 낭독기에는 긴 결과 대신 점수 한 줄만 알려요 */}
      <p className={g.srOnly} role="status">
        {view && `${view.me}${gwaWa(view.me)} ${view.partner}의 이름 궁합은 ${nameReading(view.me, view.partner, view).score}점이에요.`}
      </p>
      <div id="name-result" className={styles.result}>
        {view && (
          <div className={t.zone}>
            <p className={t.zoneLabel}>우리 이름 궁합 결과</p>
            <NameResult view={view} writing={writing} onChange={change} onAnother={tryAnother} onPick={pickSeen} />
          </div>
        )}
      </div>
    </>
  );
}

function NameResult({ view, writing, onChange, onAnother, onPick }) {
  const { me, partner, first, method, seen } = view;
  const [hint, setHint] = useState("");
  // 이름·순서·세는 법을 바꾸면 '복사했어요'를 지워요. 남아 있으면 지금 결과를 복사한 줄 알거든요
  useEffect(() => setHint(""), [view]);
  const scoreOf = (order, how = method, pair = view) => nameReading(pair.me, pair.partner, { first: order, method: how }).score;
  const r = nameReading(me, partner, { first, method });
  const { title, text } = textOf(r.score);
  const suggestion = TEXTS.ones[r.ones];
  const swapped = scoreOf(first === "me" ? "partner" : "me");
  const same = compareNames(me, partner);
  const sameJamo = [...same.consonants, ...same.vowels];
  const strokes = [me, partner].map((name) => nameStrokes(name, method));
  const names = first === "me" ? [me, partner] : [partner, me];
  const waiting = writing.first ? { className: n.later, style: { "--after": `${writeTime(r.rows)}ms` } } : {};

  async function share() {
    const head = `${names.join(" × ")} 이름 궁합 ${r.score}점\n"${title}"`;
    const how = method === "pen" ? "\n획수는 이어 쓴 선을 한 획으로 셌어요(ㄱ 1획)" : "";
    setHint("");
    try {
      const res = await shareResult({
        title: "재미로봄 이름 궁합",
        shortText: head,
        fullText: `${head}\n\n이름 순서를 바꾸면 ${swapped}점${how}\n\n— 재미로봄 이름 궁합`,
        url: `${SITE.url}/gunghap/name`,
      });
      track("name_shared", { mode: res.mode });
      if (res.mode === "copied") setHint("결과 글과 페이지 주소를 복사했어요. 붙여넣어 보내 주세요.");
    } catch (e) {
      if (e.name !== "AbortError") setHint("결과를 보내지 못했어요. 화면을 찍어서 보내 주세요.");
    }
  }

  return (
    <>
      <section className={`${t.panel} ${g.panel} ${n.panel}`} aria-labelledby="name-title">
        <div>
          <NamePaper key={writing.run} letters={r.letters} rows={r.rows} animate={writing.run > 0} />
          <p className={n.how}>
            이름 아래 숫자는 글자마다 센 획수예요. 이웃한 두 수를 더해 끝자리만 아랫줄에 적고, 마지막에 남은 두 자리가
            점수예요.
            <Example letters={r.letters} rows={r.rows} />
          </p>
        </div>
        <div {...waiting}>
          <p className={n.pair}>{names.join(" × ")}</p>
          <p className={n.score}>
            <b>{r.score}</b>점
          </p>
          <h2 id="name-title" className={t.title}>
            {title}
          </h2>
          <p className={t.overall}>{text}</p>
          <p className={t.rel}>
            <span className={t.relHead}>점수 끝자리 {r.ones} · 둘이 해 보면 좋은&nbsp;것</span>
            <b>{suggestion.href ? <Link href={suggestion.href}>{suggestion.todo}</Link> : suggestion.todo}</b>
          </p>
        </div>
        <div className={`${n.orders} ${waiting.className ?? ""}`} style={waiting.style}>
          <Choice
            label="누구 이름을 먼저 쓸까요?"
            options={ORDERS.map(([key, name]) => [key, name, null, scoreOf(key)])}
            value={first}
            onPick={(key) => onChange({ ...view, first: key }, { write: true })}
          />
          <p className={n.note}>
            {r.score === swapped
              ? "이름 순서를 바꿔도 점수가 똑같이 나왔어요."
              : "이름 순서가 바뀌면 이웃하는 글자가 달라져서 점수도 달라져요. 정해진 순서는 없으니 마음에 드는 쪽으로 보세요."}
          </p>
        </div>
      </section>

      <section className={`${t.card} ${g.cScore}`} aria-labelledby="name-strokes-title">
        <h2 id="name-strokes-title" className={t.cardTitle}>
          획수는 이렇게 셌어요
        </h2>
        <p className={t.cardLead}>글자를 자음과 모음으로 나눠 저마다 몇 획인지 세고 더했어요. {METHOD_NOTE[method]}</p>
        <div className={n.people}>
          {[
            ["나", me, n.mine],
            ["상대", partner, n.theirs],
          ].map(([who, name, color], i) => (
            <div key={who}>
              <p className={n.personHead}>
                <span className={color}>{who}</span> {name} <small>모두 {strokes[i]}획</small>
              </p>
              <ul className={n.letters} style={{ "--cols": columns(name.length) }}>
                {[...name].map((letter, j) => {
                  const s = letterStrokes(letter, method);
                  return (
                    <li key={j}>
                      <b className={color}>{letter}</b>
                      <strong>{s.total}획</strong>
                      <span>{s.parts.map((p) => `${p.jamo}${p.n}`).join(" ")}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <h3 className={g.subTitle}>획수를 다르게 세면</h3>
        <Choice
          light
          label="획수 세는 법"
          options={METHODS.map(([key, name, hint2]) => [key, name, hint2, scoreOf(first, key)])}
          value={method}
          onPick={(key) => onChange({ ...view, method: key })}
        />
        <p className={g.small}>
          획수는 사람마다 세는 법이 달라요. 평소에 세던 쪽을 고르면 위 공책도 그 방법으로 다시 계산해요.
        </p>
      </section>

      <section className={`${t.card} ${g.cDay}`} aria-labelledby="name-same-title">
        <h2 id="name-same-title" className={t.cardTitle}>
          두 이름에서 닮은 곳
        </h2>
        <dl className={n.facts}>
          {same.letters.length > 0 && (
            <div>
              <dt>함께 든 글자</dt>
              <dd>
                <b>{same.letters.join(", ")}</b>
              </dd>
            </div>
          )}
          <div>
            <dt>함께 든 자음·모음</dt>
            <dd>
              {sameJamo.length > 0 ? (
                <ul className={n.jamo}>
                  {sameJamo.map((j) => (
                    <li key={j}>
                      <b>{j}</b>
                      {JAMO_NAMES[j] && <span>{JAMO_NAMES[j]}</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <>
                  하나도 겹치지 않아요
                  <small>서로 다른 소리로만 된 두 이름이에요.</small>
                </>
              )}
            </dd>
          </div>
          <div>
            <dt>이름 전체 획수</dt>
            <dd>
              <b>
                나 {strokes[0]}획 · 상대 {strokes[1]}획
              </b>
              <small>{strokes[0] === strokes[1] ? "획수까지 똑같아요." : `${Math.abs(strokes[0] - strokes[1])}획 차이예요.`}</small>
            </dd>
          </div>
        </dl>
      </section>

      {seen.length > 1 && (
        <section className={`${t.card} ${g.cPoints}`} aria-labelledby="name-seen-title">
          <h2 id="name-seen-title" className={t.cardTitle}>
            이번에 본 이름
          </h2>
          <p className={t.cardLead}>내 이름을 먼저 쓴 점수로, 높은 순서예요. 저장하지 않아서 창을 닫거나 새로 고치면 사라져요.</p>
          <ul className={n.seen}>
            {seen
              .map((pair) => ({ pair, score: scoreOf("me", method, pair) }))
              .sort((x, y) => y.score - x.score)
              .map(({ pair, score }) => (
                <li key={`${pair.me}|${pair.partner}`}>
                  <button
                    type="button"
                    aria-pressed={samePair(pair, view)}
                    onClick={() => onPick(pair)}
                  >
                    <span>
                      {pair.me} × {pair.partner}
                    </span>
                    <b>{score}점</b>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      )}

      <div className={n.actions}>
        <button type="button" className={styles.cta} onClick={onAnother}>
          다른 이름으로 또 보기
        </button>
        <button type="button" className={styles.ghostSm} onClick={share}>
          결과 보내기
        </button>
      </div>
      {hint && (
        <p className={styles.shareHint} role="status">
          {hint}
        </p>
      )}

      <p className={g.disclaimer}>
        이름 획수로 하는 놀이예요. 이름이 좋고 나쁜지, 두 사람의 마음이나 관계가 어떤지는 이 숫자로 알 수 없어요.
      </p>
    </>
  );
}

/** 더하는 규칙을 이 이름의 숫자로 보여 줘요. 10이 넘는 곳이 있으면 그 자리를 골라 끝자리만 적는 까닭까지 보이게 해요 */
function Example({ letters, rows }) {
  const [strokes] = rows;
  const over = strokes.findIndex((s, i) => i > 0 && strokes[i - 1] + s > 9);
  const i = over > 0 ? over : 1;
  const sum = strokes[i - 1] + strokes[i];
  return (
    <span className={n.example}>
      {letters[i - 1].letter} {strokes[i - 1]} + {letters[i].letter} {strokes[i]} = {sum}
      {sum > 9 && ` → ${sum % 10}`}
    </span>
  );
}

/** 점수가 함께 적힌 고르기 단추 두 개. 고르기 전에도 바꾸면 몇 점인지 보여요 */
function Choice({ label, options, value, onPick, light = false }) {
  return (
    <div className={`${n.choice} ${light ? n.choiceLight : ""}`} role="group" aria-label={label}>
      {options.map(([key, name, hint, score]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => value !== key && onPick(key)}>
          <span>{name}</span>
          {hint && <small>{hint}</small>}
          <b>{score}점</b>
        </button>
      ))}
    </div>
  );
}
