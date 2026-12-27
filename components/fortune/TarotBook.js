import styles from "./tarot.module.css";
import { TarotMini } from "./TarotCard";
import { CARDS } from "@/lib/fortune/tarot";

/** 스물두 장의 뜻. 접힌 글도 HTML에 그대로 들어 있어요. '지난 카드'를 누르면 여기 해당 카드가 펼쳐져요 */
export default function TarotBook() {
  return (
    <ul className={styles.book}>
      {CARDS.map((c) => (
        <li key={c.no}>
          <details id={`tarot-${c.no}`} className={styles.entry}>
            <summary>
              <TarotMini card={c} />
              <span className={styles.entryHead}>
                <strong>
                  <i>{c.no}</i> {c.name}
                </strong>
                <small lang="en">{c.en}</small>
                <span>{c.key.join(" · ")}</span>
              </span>
            </summary>
            <div className={styles.entryBody}>
              <p>{c.mean}</p>
              <h4>그림 이야기</h4>
              <p>{c.tale}</p>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
