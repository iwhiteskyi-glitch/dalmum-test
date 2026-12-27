"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { track } from "@vercel/analytics";
import base from "./fortune.module.css";
import t from "./today.module.css";
import styles from "./tarot.module.css";
import { reveal } from "./TarotBook";
import { TarotFront, TarotMini } from "./TarotCard";
import { CARDS, SPREAD, artSrc, loadDraws, saveDraw, shuffled } from "@/lib/fortune/tarot";
import { dateLabel, todayKey } from "@/lib/games/daily";

const ROW = SPREAD / 2; // 두 줄로 늘어놓아요
const FLY_MS = 650;
const FLIP_MS = 700;
const AREAS = [
  ["mind", "마음"],
  ["people", "사람"],
  ["work", "일·공부"],
];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 큰 그림을 다 받을 때까지(길어도 4초) 기다려요. 뒤집었는데 빈 카드가 보이지 않게요 */
function pictureReady(no) {
  const img = new Image();
  img.src = artSrc(no);
  return Promise.race([img.decode().catch(() => {}), wait(4000)]);
}

/** 카드 사전에서 이 카드를 펼치고 그리로 가요(접힌 바깥 상자도 함께 열어요) */
function openInBook(e, no) {
  const entry = document.getElementById(`tarot-${no}`);
  if (!entry) return;
  e.preventDefault();
  for (let el = entry; el; el = el.parentElement) if (el.tagName === "DETAILS") el.open = true;
  reveal(entry);
  entry.querySelector("summary").focus({ preventScroll: true });
}

/**
 * 하루 한 장 뽑기.
 * wait(준비) → spread(늘어놓음) → fly(고른 카드가 가운데로 와서 뒤집힘) → done(풀이)
 * 오늘 이미 뽑았으면 바로 done이에요.
 */
export default function TarotDay() {
  const [phase, setPhase] = useState("wait");
  const [day, setDay] = useState(null);
  const [draws, setDraws] = useState({});
  const [deck, setDeck] = useState([]);
  const [no, setNo] = useState(null);
  const [face, setFace] = useState("down"); // down(뒷면) → turning(뒤집히는 중) → up(앞면)
  const [guest, setGuest] = useState(false); // 옆 사람이 뽑는 중: 저장하지 않아요
  const stageRef = useRef(null);
  const flyRef = useRef(null);
  const guideRef = useRef(null);
  const nameRef = useRef(null);
  const from = useRef(null); // 고른 자리(가운데 좌표·너비·기울기)와 그때 무대 높이

  const spreadOut = useCallback((asGuest) => {
    setGuest(asGuest);
    setDeck(shuffled());
    setNo(null);
    setFace("down");
    setPhase("spread");
  }, []);

  const open = useCallback(() => {
    const today = todayKey();
    const saved = loadDraws();
    setDay(today);
    setDraws(saved);
    if (saved[today] == null) return spreadOut(false);
    from.current = null;
    setGuest(false);
    setNo(saved[today]);
    setFace("up");
    setPhase("done");
  }, [spreadOut]);

  useEffect(() => open(), [open]);

  // 이미 뽑은 사람은 새로고침하거나 뒤로 왔을 때 짧은 준비 화면에 긴 풀이가 끼어들어요. 그때 브라우저가
  // 자리를 맞춘다며 읽던 곳보다 한참 아래로 내려 버려서(스크롤 보정), 풀이가 그려질 때까지만 그 기능을 꺼 둬요
  const ready = phase !== "wait";
  useLayoutEffect(() => {
    const page = document.documentElement.style;
    const restore = () => page.removeProperty("overflow-anchor");
    page.setProperty("overflow-anchor", "none");
    if (!ready) return restore;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(restore);
    });
    return () => {
      cancelAnimationFrame(frame);
      restore();
    };
  }, [ready]);

  // 켜 둔 채 자정을 넘겼으면 새날 카드를 뽑을 수 있게 다시 펼쳐요
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible" && day && todayKey() !== day) open();
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
    };
  }, [day, open]);

  function pick(i, el) {
    if (phase !== "spread") return;
    const today = todayKey();
    // 다른 창에서 오늘 카드를 먼저 뽑았으면 그 카드를 보여 줘요(하루 한 장)
    const chosen = (guest ? null : loadDraws()[today]) ?? deck[i];
    const box = el.getBoundingClientRect();
    from.current = {
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      width: el.offsetWidth,
      turn: turnOf(i),
      height: stageRef.current.offsetHeight,
    };
    if (!guest) {
      setDay(today);
      setDraws(saveDraw(today, chosen));
    }
    setNo(chosen);
    setPhase("fly");
    track("tarot_drawn", { guest });
  }

  /** 풀이 아래의 단추를 눌렀을 때: 화면을 바꾸고, 무대를 맨 위로 올리고, 바뀐 제목으로 초점을 옮겨요 */
  function show(change) {
    flushSync(change);
    stageRef.current.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
    (nameRef.current ?? guideRef.current)?.focus({ preventScroll: true });
  }

  // 고른 카드가 늘어놓은 자리에서 가운데로 날아와 뒤집혀요
  useLayoutEffect(() => {
    if (phase !== "fly") return;
    let alive = true;
    const still = calm();
    const picture = pictureReady(no);
    const stage = stageRef.current;
    const card = flyRef.current;
    const f = from.current;
    // 움직이기 시작하면 날아오는 중의 자리가 재어지니까, 그 전에 재 둬요
    const box = card.getBoundingClientRect();
    const room = stage.getBoundingClientRect();
    if (!still && f && card.animate) {
      const dx = f.x - (box.left + box.width / 2);
      const dy = f.y - (box.top + box.height / 2);
      const easing = "cubic-bezier(0.2, 0.75, 0.25, 1)";
      stage.animate([{ height: `${f.height}px` }, { height: `${stage.offsetHeight}px` }], { duration: 450, easing });
      card.animate([{ transform: `translate(${dx}px, ${dy}px) rotate(${f.turn}deg) scale(${f.width / box.width})` }, { transform: "none" }], {
        duration: FLY_MS,
        easing,
      });
    }
    // 카드와 한마디가 한 화면에 안 들어오면 무대를 맨 위로 올려요(64는 붙어 있는 맨 위 메뉴의 높이)
    if (room.top < 64 || room.bottom > window.innerHeight) stage.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    (async () => {
      await Promise.all([picture, wait(still ? 0 : FLY_MS)]);
      if (!alive) return;
      setFace(still ? "up" : "turning");
      await wait(still ? 0 : FLIP_MS * 0.8);
      if (!alive) return;
      flushSync(() => setPhase("done")); // 풀이가 보인 다음에 초점을 줘야 화면 읽기 프로그램이 이름을 읽어요
      nameRef.current?.focus({ preventScroll: true });
    })();
    return () => {
      alive = false;
    };
  }, [phase, no]);

  const card = no == null ? null : CARDS[no];
  const past = Object.keys(draws)
    .filter((d) => d < day)
    .sort()
    .slice(-6)
    .reverse();

  return (
    <div className={t.zone}>
      <p className={t.zoneLabel}>
        {day ? `${dateLabel(day)} · ` : ""}
        {guest ? "옆 사람이 뽑는 카드" : "오늘의 한 장"}
      </p>

      <section ref={stageRef} className={styles.stage} aria-label="타로 카드 뽑기">
        {phase !== "done" && (
          <div className={`${styles.pickArea} ${phase === "wait" ? styles.unready : phase === "fly" ? styles.leaving : ""}`} inert={phase !== "spread"}>
            <h2 ref={guideRef} tabIndex={-1} className={styles.guide}>
              마음이 가는 카드를 한 장 눌러 보세요
            </h2>
            <p className={styles.guideSub}>방금 섞어서 뒤집어 놓았어요. 어디에 무엇이 있는지는 아무도 몰라요.</p>
            <div className={styles.spread} role="group" aria-label={`뒤집어 놓은 카드 ${SPREAD}장`}>
              {phase !== "wait" &&
                deck.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    className={styles.back}
                    style={{ "--t": placeOf(i), "--row": Math.floor(i / ROW), "--i": i }}
                    onClick={(e) => pick(i, e.currentTarget)}
                    aria-label={`${i + 1}번째 카드 고르기`}
                  />
                ))}
            </div>
          </div>
        )}

        {card && (
          <div className={styles.opened}>
            <div className={styles.holder}>
              <div ref={flyRef} className={styles.fly}>
                <div className={`${styles.flip} ${face === "down" ? "" : styles.faceUp} ${face === "turning" ? styles.turning : ""}`}>
                  <span className={styles.rear} aria-hidden="true" />
                  <TarotFront card={card} />
                </div>
              </div>
            </div>
            <div className={`${styles.words} ${phase === "done" ? styles.wordsOn : ""}`} aria-hidden={phase !== "done"}>
              <h2 ref={nameRef} tabIndex={-1} className={styles.name}>
                {card.name}
                <small lang="en">{card.en}</small>
              </h2>
              <ul className={styles.keys} aria-label="이 카드의 낱말">
                {card.key.map((k) => (
                  <li key={k}>{k}</li>
                ))}
              </ul>
              <div className={t.personal}>
                <p className={t.personalLabel}>오늘의 한마디</p>
                <p className={t.personalText}>{card.say}</p>
              </div>
            </div>
          </div>
        )}
      </section>

      {card && phase === "done" && (
        <div className={styles.reading}>
          <section className={`${t.card} ${t.cArea}`}>
            <h3 className={t.cardTitle}>이 카드는 이런 뜻이에요</h3>
            <p className={styles.text}>{card.mean}</p>
          </section>
          <section className={`${t.card} ${t.cTodo}`}>
            <h3 className={t.cardTitle}>오늘은 이렇게</h3>
            <p className={styles.text}>{card.day}</p>
            <dl className={styles.areas}>
              {AREAS.map(([k, label]) => (
                <div key={k}>
                  <dt>{label}</dt>
                  <dd>{card[k]}</dd>
                </div>
              ))}
            </dl>
            <p className={styles.ask}>
              <small>오늘 생각해 볼 것</small>
              {card.ask}
            </p>
          </section>
          <section className={`${t.card} ${t.cLucky}`}>
            <h3 className={t.cardTitle}>그림 이야기</h3>
            <p className={styles.text}>{card.tale}</p>
          </section>

          {!guest && past.length > 0 && (
            <section className={`${t.card} ${t.cWeek}`}>
              <h3 className={t.cardTitle}>지난 카드</h3>
              <ul className={styles.past}>
                {past.map((d) => (
                  <li key={d}>
                    <a href={`#tarot-${draws[d]}`} onClick={(e) => openInBook(e, draws[d])}>
                      <TarotMini card={CARDS[draws[d]]} />
                      <b>{CARDS[draws[d]].name}</b>
                      <small>{dateLabel(d)}</small>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className={styles.after}>
            <p>{guest ? "옆 사람이 뽑은 카드는 저장하지 않아요." : "오늘은 이 카드 한 장이에요. 밤 12시가 지나면 새 카드를 뽑을 수 있어요."}</p>
            <div className={styles.buttons}>
              {guest && (
                <button type="button" className={base.ghostSm} onClick={() => show(open)}>
                  내 카드 보기
                </button>
              )}
              <button type="button" className={base.ghostSm} onClick={() => show(() => spreadOut(true))}>
                {guest ? "한 장 더 뽑기" : "옆 사람도 한 장 뽑기"}
              </button>
            </div>
          </div>
          <p className={base.disclaimer}>재미로 보는 풀이예요. 중요한 결정은 카드에 맡기지 마세요.</p>
        </div>
      )}
    </div>
  );
}

/** 줄 안에서의 자리: 왼쪽 끝 -1, 가운데 0, 오른쪽 끝 1 */
function placeOf(i) {
  return ((i % ROW) - (ROW - 1) / 2) / ((ROW - 1) / 2);
}
/** 부채처럼 기울이는 각도(tarot.module.css의 .back과 같은 값) */
function turnOf(i) {
  return placeOf(i) * 7;
}
