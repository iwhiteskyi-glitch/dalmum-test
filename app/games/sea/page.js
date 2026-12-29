import Link from "next/link";
import styles from "@/components/fortune/fortune.module.css";
import SeaGame from "@/components/games/SeaGame";
import CrossCards from "@/components/fortune/CrossCards";
import { MoreInfo, Fold } from "@/components/fortune/MoreInfo";
import { fortuneMetadata } from "@/lib/fortune/seo";

// 본문의 숫자는 모두 scripts/games/check-sea.mjs가 찍어 주는 값이에요(규칙이나 컴퓨터 실력을 바꾸면 다시 돌려서 고쳐요).
export const metadata = fortuneMetadata({
  title: "바다 대결 | 숨은 배를 먼저 찾는 무료 배 찾기 게임, 10단계와 오늘의 바다",
  description:
    "설치 없이 바로 하는 무료 배 찾기 게임. 가로세로 8칸 바다에 내 배 4척을 숨기고, 컴퓨터와 번갈아 한 칸씩 쏴서 상대 배를 먼저 다 찾아보세요. 10단계와 무한 연승, 하루 한 번 도전하는 오늘의 바다가 있어요.",
  path: "/games/sea",
  image: "games",
});

/** 줄이 바뀔 때 가운데서 갈라지면 읽기 어려운 말 */
const Keep = ({ children }) => <span style={{ whiteSpace: "nowrap" }}>{children}</span>;

export default function SeaPage() {
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroArt} aria-hidden="true">
          <span>海</span>
          <i style={{ top: 18, right: 26 }}>●</i>
          <i style={{ bottom: 24, left: 22, fontSize: 11 }}>✦</i>
        </div>
        <h1 className={styles.heroTitle}>
          바다 대결, <span style={{ display: "inline-block" }}>숨은 배를 먼저 찾아라!</span>
        </h1>
        <p className={styles.lead}>
          내 배 4척을 바다에 숨기고, 컴퓨터와 번갈아 한 칸씩 쏴서 상대 배를 찾아요. 빈 바다와 찾은 칸을 단서로, 상대보다 먼저 4척을 다 찾으면 이겨요.
        </p>
      </section>

      <SeaGame />

      <MoreInfo title="바다 대결이 궁금하다면" lead="규칙과 배 숨기는 법, 단계와 요령, 기록이 남는 방식을 모아 뒀어요.">
        <Fold title="규칙" hint="번갈아 한 칸씩 · 배 4척을 먼저 다 찾기">
          <p className={styles.sectionText}>
            바다는 가로세로 8칸이고, 서로 배를 4척씩 숨겨요. 유람선은 4칸, 화물선과 요트는 3칸, 통통배는 2칸이에요. 늘 내가 먼저 쏘고, 번갈아 한 칸씩 쏴요. 배를
            찾아도 한 번 더 쏘지는 않아요.
          </p>
          <ul className={styles.sectionText}>
            <li>빈 바다에 쏘면 물결이 남고, 배가 있는 칸에 쏘면 번쩍 표시가 남아요.</li>
            <li>배가 차지한 칸을 모두 찾으면 그 배가 모습을 드러내요.</li>
            <li>배끼리는 대각선까지 한 칸씩 떨어져 있어요. 그래서 다 찾은 배의 둘레는 저절로 빈 바다로 바뀌고, 거기는 쏘지 않아도 돼요.</li>
          </ul>
          <p className={styles.sectionText}>
            폰에서는 한 번 누르면 쏠 칸이 정해지고, 같은 칸을 한 번 더 누르면 쏴요. 옆 칸을 잘못 누르지 않게 하려고요. 마우스로는 한 번에 쏘고, 키보드로는
            방향키로 옮겨 Enter로 쏴요. 상대 차례에 다음 칸을 미리 눌러도 돼요(폰에서는 두 번). 노란 조준 표시가 남아 있다가, 상대가 쏘고 나면 그 칸을 바로
            쏴요. 결과를 보고 되돌리면 배 자리를 알게 되니 무르기는 없어요.
          </p>
        </Fold>
        <Fold title="배 숨기기" hint="끌면 옮기고, 누르면 돌아가요">
          <p className={styles.sectionText}>
            처음에는 배 4척이 아무렇게나 놓여 있어요. 그대로 시작해도 되고, 배를 끌어 옮기거나 눌러서 가로·세로를 바꿔도 돼요. 🎲 다시 섞기를 누르면 새로 놓아
            줘요. 다른 배와 닿는 자리는 빨갛게 보이고, 거기서 손을 떼면 제자리로 돌아가요. 키보드로는 Tab으로 배를 고르고 방향키로 옮기고 Enter로 돌려요.
          </p>
        </Fold>
        <Fold title="10단계와 ★, 무한 연승" hint="상대마다 찾는 솜씨가 달라요">
          <p className={styles.sectionText}>
            1단계 아기 갈매기는 아무 데나 쏴서, 배 4척을 다 찾는 데 평균 49번쯤 걸려요. 3단계는 37번, 6단계는 29번, 10단계 바다의 전설은 26번쯤이에요.
            7단계부터는 배도 잘 숨겨요. 컴퓨터는 어느 단계든 내 배 자리를 미리 보지 않아요. 나처럼 자기가 쏜 결과만 보고 골라요.
          </p>
          <p className={styles.sectionText}>
            앞 단계를 이겨야 다음 단계가 열리고, 30번 안에 다 찾고 이기면 ★을 받아요. 10단계를 이기면 가장 센 상대와 연달아 겨루는 무한 연승이 열려요. 판이 끝난
            뒤에 나가면 다음에 이어서 할 수 있고, 판 중간에 나가면 연승이 끝나요.
          </p>
        </Fold>
        <Fold title="잘하는 요령" hint="띄엄띄엄 쏘고 · 찾으면 이어서">
          <ul className={styles.sectionText}>
            <li>배는 적어도 2칸이라, 체스판의 한 가지 색처럼 한 칸씩 건너뛰며 쏴도 빠뜨리는 배가 없어요. 큰 배만 남았으면 더 띄엄띄엄 쏴도 돼요.</li>
            <li>
              6단계까지와 오늘의 바다에서는 구석보다 안쪽부터 쏴 보세요. 배를 아무렇게나 놓으면 한 칸에 배가 있을 확률이 안쪽은 20%쯤, 구석은{" "}
              <Keep>12%쯤이에요.</Keep> 7단계부터는 상대가 가장자리에 자주 숨기니 가장자리도 살펴보세요.
            </li>
            <li>한 칸을 찾으면 바로 옆 네 칸을, 두 칸이 이어지면 그 줄의 양 끝을 쏴요. 배는 늘 곧게 놓여 있어요.</li>
            <li>상대 바다 위의 작은 배 그림을 보면 몇 칸짜리가 남았는지 알 수 있어요. 남은 배가 못 들어가는 좁은 자리는 건너뛰어요.</li>
            <li>
              숨길 때는 가장자리에 붙이면 조금 유리해요. 배를 들킬 때마다 둘레도 빈 바다로 드러나는데, 가장자리에 붙이면 드러나는 칸이 적거든요. 10단계 컴퓨터가
              다 찾는 데 가운데에 모은 배는 25번, 가장자리에 붙인 배는 27번쯤 걸렸어요.
            </li>
          </ul>
          <p className={styles.sectionText}>
            이런 요령이 얼마나 도움이 되는지 컴퓨터로 단계마다 1000판씩 해 봤어요. 아무 데나 쏘다가 찾으면 쫓는 방식은 다 찾는 데 평균 37번이 걸렸고 10단계를 열
            판에 한 판쯤 이겼어요. 띄엄띄엄 쏘고, 찾으면 줄의 양 끝을 쏘고, 배가 못 들어가는 자리를 건너뛰니 평균 29번으로 줄고, 10단계도 열 판에 세 판을
            이겼어요.
          </p>
        </Fold>
        <Fold title="오늘의 바다" hint="하루 한 번 · 정해진 횟수 안에">
          <p className={styles.sectionText}>
            상대 없이 혼자 배 4척을 찾는 도전이에요. 바다는 한국 시간 자정마다 바뀌고, 같은 날에는 누구나 배 자리가 같아요. <Keep>월~목은</Keep> 35번,{" "}
            <Keep>금~일은</Keep> 31번 안에 다 찾으면 성공이에요. 다시 하면 배 자리를 알고 하게 되니 하루에 한 번만 할 수 있어요. 쏠 때마다 저장되어서, 중간에
            나갔다 와도 이어서 할 수 있어요.
          </p>
          <p className={styles.sectionText}>
            띄엄띄엄 쏘고 찾으면 줄의 양 끝을 쏘는 방식으로 1년 치 바다를 컴퓨터로 해 보니, <Keep>월~목은</Keep> 열 번에 아홉 번, <Keep>금~일은</Keep> 세 번에
            두 번 성공했어요.
          </p>
        </Fold>
        <Fold title="그림과 기록" hint="앱과 같은 게임 · 이 브라우저에만 저장">
          <p className={styles.sectionText}>
            바다 대결은 운영자가 만든 비행기오락실 앱의 같은 게임을 웹으로 옮긴 것이에요. 배와 바다 그림도 앱과 같아요. 이긴 단계와 ★, 무한 연승 기록, 오늘의
            바다에서 쏜 칸은 지금 쓰는 브라우저에만 저장되고 서버로 보내지 않아요. 브라우저의 사이트 데이터를 지우면 함께 지워져요.
          </p>
        </Fold>
      </MoreInfo>

      <Link href="/games" className={styles.nextCard}>
        <span>
          <small>다른 게임도 있어요</small>
          <strong>미니게임 목록 보기</strong>
          <span>윷놀이·숫자 야구·층층 짝꿍·스도쿠·오목·장기에도 도전해 보세요</span>
        </span>
        <span className={styles.crossArrow} aria-hidden="true">
          →
        </span>
      </Link>

      <CrossCards />
    </>
  );
}
