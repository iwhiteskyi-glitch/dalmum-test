"use client";

import { useRef, useState } from "react";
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
import { keepResult, restoreOnBack } from "@/lib/backRestore";

const ORDERS = [
  ["me", "내 이름 먼저"],
  ["partner", "상대 이름 먼저"],
];
const METHODS = [
  ["line", "꺾인 선도 따로", "ㄱ 2획 · ㅁ 4획"],
  ["pen", "이어 쓰면 한 획", "ㄱ 1획 · ㅁ 3획"],
];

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

  function showResult() {
    requestAnimationFrame(() =>
      document.getElementById("name-result")?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
  }

  function tryAnother() {
    setPartner("");
    setProblem(null);
    document.getElementById("name-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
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

      <div id="name-result" className={styles.result} aria-live="polite">
        {view && (
          <div className={t.zone}>
            <p className={t.zoneLabel}>우리 이름 궁합 결과</p>
            <NameResult view={view} writing={writing} onChange={change} onAnother={tryAnother} onShow={showResult} />
          </div>
        )}
      </div>
    </>
  );
}

function NameResult({ view, writing, onChange, onAnother, onShow }) {
  const { me, partner, first, method, seen } = view;
  const [hint, setHint] = useState("");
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
    const head = `${names[0]} × ${names[1]} 이름 궁합 ${r.score}점\n"${title}"`;
    setHint("");
    try {
      const res = await shareResult({
        title: "재미로봄 이름 궁합",
        shortText: head,
        fullText: `${head}\n\n이름 순서를 바꾸면 ${swapped}점\n\n— 재미로봄 이름 궁합`,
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
            이웃한 두 수를 더해 끝자리만 아랫줄에 적어요. <Example letters={r.letters} rows={r.rows} />
          </p>
        </div>
        <div {...waiting}>
          <p className={n.score}>
            <b>{r.score}</b>점
          </p>
          <h2 id="name-title" className={t.title}>
            {title}
          </h2>
          <p className={t.overall}>{text}</p>
          <p className={t.rel}>
            <span className={t.relHead}>끝자리 {r.ones} · 둘이 해 보면 좋은 것</span>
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
            <OrderNote me={me} partner={partner} a={scoreOf("me")} b={scoreOf("partner")} />
          </p>
        </div>
      </section>

      <section className={`${t.card} ${g.cScore}`} aria-labelledby="name-strokes-title">
        <h2 id="name-strokes-title" className={t.cardTitle}>
          획수는 이렇게 셌어요
        </h2>
        <p className={t.cardLead}>글자를 자음과 모음으로 나눠 저마다 몇 획인지 세고 더했어요.</p>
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
          획수는 사람마다 세는 법이 달라요. 어릴 때 세던 쪽을 고르면 위 공책도 그 방법으로 다시 계산해요.
        </p>
      </section>

      <section className={`${t.card} ${g.cDay}`} aria-labelledby="name-same-title">
        <h2 id="name-same-title" className={t.cardTitle}>
          두 이름에서 닮은 곳
        </h2>
        <dl className={n.facts}>
          <div>
            <dt>첫소리만 모으면</dt>
            <dd>
              <b className={n.jamo}>{same.initials[0]}</b> × <b className={n.jamo}>{same.initials[1]}</b>
            </dd>
          </div>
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
              {sameJamo.length > 0 ? <b className={n.jamo}>{sameJamo.join(" ")}</b> : "하나도 겹치지 않아요"}
              {sameJamo.length === 0 && <small>서로 다른 소리로만 된 두 이름이에요.</small>}
            </dd>
          </div>
          <div>
            <dt>이름 전체 획수</dt>
            <dd>
              <b>
                {strokes[0]}획 × {strokes[1]}획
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
          <p className={t.cardLead}>점수가 높은 순서예요. 이 화면에만 있고, 다른 데로 가거나 창을 닫으면 사라져요.</p>
          <ul className={n.seen}>
            {seen
              .map((pair) => ({ pair, score: scoreOf("me", method, pair) }))
              .sort((x, y) => y.score - x.score)
              .map(({ pair, score }) => (
                <li key={`${pair.me}|${pair.partner}`}>
                  <button
                    type="button"
                    aria-pressed={samePair(pair, view)}
                    onClick={() => {
                      onChange({ ...view, ...pair, first: "me" }, { write: true });
                      onShow();
                    }}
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

function OrderNote({ me, partner, a, b }) {
  const lead = "번갈아 쓰는 순서가 달라지면 점수도 달라져요. 먼저 쓴 사람이 상대를 생각하는 마음으로 읽기도 해요. ";
  if (a === b) return "이름 순서를 바꿔도 점수가 똑같아요. 먼저 쓴 사람의 마음으로 읽는다면, 서로 생각하는 크기가 같은 셈이에요.";
  if (Math.abs(a - b) <= 10) return `${lead}그렇게 읽으면 두 사람이 비슷비슷하네요.`;
  return `${lead}그렇게 읽으면 ${a > b ? me : partner} 쪽 숫자가 ${Math.abs(a - b)}점 더 커요.`;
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
