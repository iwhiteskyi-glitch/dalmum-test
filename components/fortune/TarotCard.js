import localFont from "next/font/local";
import styles from "./tarot.module.css";
import { artSrc, hasArt } from "@/lib/fortune/tarot";

// 카드 이름에 쓰는 글꼴. 카드 이름과 숫자에 나오는 글자만 담아서 11KB예요(고운바탕, OFL — fonts/GowunBatang-OFL.txt).
// 카드 이름을 바꾸면 글꼴도 다시 잘라야 해요: docs/fortune/tarot/계획.md '글꼴'
const cardFont = localFont({ src: "./fonts/GowunBatang-cards.woff", weight: "700", display: "swap", preload: false });

/** 카드 앞면: 한지색 테두리 + 그림 + 번호와 이름. 크기는 바깥에서 --w로 정해요 */
export function TarotFront({ card }) {
  return (
    <span className={styles.front}>
      {hasArt(card.no) && <img src={artSrc(card.no)} alt={card.alt} width={480} height={720} draggable="false" />}
      <span className={`${styles.plate} ${cardFont.className}`} aria-hidden="true">
        <i>{card.no}</i>
        {card.name}
      </span>
    </span>
  );
}

/** 작은 카드(지난 카드·카드 사전): 이름은 옆이나 아래에 따로 적고 여기서는 그림만 */
export function TarotMini({ card }) {
  return (
    <span className={styles.mini}>
      {hasArt(card.no) ? (
        <img src={artSrc(card.no, true)} alt="" width={216} height={324} loading="lazy" draggable="false" />
      ) : (
        <span className={styles.noArt}>{card.no}</span>
      )}
    </span>
  );
}
