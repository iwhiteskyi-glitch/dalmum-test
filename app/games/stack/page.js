import Link from "next/link";
import styles from "@/components/fortune/fortune.module.css";
import StackGame from "@/components/games/StackGame";
import CrossCards from "@/components/fortune/CrossCards";
import { MoreInfo, Fold } from "@/components/fortune/MoreInfo";
import { fortuneMetadata } from "@/lib/fortune/seo";

export const metadata = fortuneMetadata({
  title: "층층 짝꿍 | 쌓인 타일에서 같은 그림을 골라 없애는 퍼즐, 10단계와 오늘의 판",
  description:
    "설치 없이 바로 하는 무료 타일 짝 맞추기 퍼즐. 층층이 쌓인 타일에서 위와 옆이 열린 같은 그림 두 개를 골라 모두 없애 보세요. 별·하트·로켓 모양 10단계, 무한 도전, 날마다 바뀌는 오늘의 판이 있어요.",
  path: "/games/stack",
  image: "games",
});

export default function StackPage() {
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroArt} aria-hidden="true">
          <span>層</span>
          <i style={{ top: 18, right: 26 }}>●</i>
          <i style={{ bottom: 24, left: 22, fontSize: 11 }}>✦</i>
        </div>
        <h1 className={styles.heroTitle}>층층 짝꿍, 쌓인 타일을 다 치울 수 있을까?</h1>
        <p className={styles.lead}>
          층층이 쌓인 타일에서 같은 그림 두 개를 골라 없애요. 위와 옆이 열린 타일만 뺄 수 있어서, 어느 짝을 먼저 빼느냐가
          중요해요.
        </p>
      </section>

      <StackGame />

      <MoreInfo title="층층 짝꿍이 궁금하다면" lead="뺄 수 있는 타일, 섞기와 힌트, 단계와 요령, 기록이 남는 방식을 모아 뒀어요.">
        <Fold title="규칙" hint="위가 비고 한쪽 옆이 빈 타일 · 같은 그림 두 개">
          <p className={styles.sectionText}>
            여러 층으로 쌓인 타일에서 같은 그림 두 개를 차례로 누르면 둘 다 사라져요. 타일을 모두 없애면 성공이에요. 아무
            타일이나 뺄 수 있는 건 아니고, 두 가지가 모두 맞아야 해요.
          </p>
          <ul className={styles.sectionText}>
            <li>위에 다른 타일이 걸쳐 있지 않아요. 위층 타일은 아래 네 장 가운데에 얹혀 있어서, 반만 걸쳐도 막힌 거예요.</li>
            <li>같은 층의 왼쪽이나 오른쪽 가운데 한쪽이 비어 있어요. 위아래로 붙은 타일은 상관없어요.</li>
          </ul>
          <p className={styles.sectionText}>
            못 빼는 타일을 누르면 흔들리면서 이유를 알려 줘요. 벌칙은 없으니 헷갈리면 눌러 보세요.
          </p>
        </Fold>
        <Fold title="섞기와 힌트" hint="한 판에 세 번씩">
          <ul className={styles.sectionText}>
            <li>
              판은 늘 끝까지 풀 수 있게 만들어요. 그래도 순서를 잘못 고르면 뺄 짝이 하나도 없어질 수 있어요. 그때는 섞기
              단추가 두근거려요.
            </li>
            <li>
              🔀 섞기는 남은 타일의 그림을 바꿔 다시 끝까지 풀 수 있게 해 줘요. 한 판에 세 번, 아무 때나 쓸 수 있고 섞는
              동안에도 시계는 가요. 세 번을 다 쓰고 또 막히면 그 판은 끝나요.
            </li>
            <li>
              💡 힌트는 빼도 끝까지 풀 수 있는 짝을 파란 테두리로 보여 줘요. 한 판에 세 번이에요. 이미 순서가 꼬였으면 짝 대신
              섞으라고 알려 주고, 이때 힌트는 줄지 않아요. 섞기를 다 쓴 뒤에 꼬였으면 지금 뺄 수 있는 짝이라도 보여 줘요.
            </li>
            <li>⏸ 잠깐 멈추면 판이 가려지고 시간도 멈춰요. 다른 탭으로 가면 저절로 멈춰요.</li>
          </ul>
        </Fold>
        <Fold title="콤보와 파워" hint="3초 안에 이어서 · 5콤보마다 파워">
          <p className={styles.sectionText}>
            한 짝을 없앤 뒤 3초 안에 다음 짝을 없애면 콤보가 이어져요. 5콤보마다 ⚡ 파워가 5초 동안 켜지고 판 바탕이 보랏빛으로
            바뀌어요. 그동안 딱 한 번, 위나 옆이 막힌 타일을 눌러도 같은 그림 하나와 함께 깨져요. 깊이 깔린 타일이나 자꾸 길을
            막는 타일에 쓰면 좋아요.
          </p>
        </Fold>
        <Fold title="10단계와 무한 도전" hint="타일 36~134장 · 높이는 2~6층">
          <p className={styles.sectionText}>
            1단계는 별·하트·물고기 같은 작은 모양에 타일 36~44장이 2층으로 쌓여 있어요. 단계가 오를수록 타일이 많아져
            10단계는 126~134장이고, 모양에 따라 6층까지 쌓여요. 1단계에서는 같은 그림이 두 장씩이지만 뒤로 갈수록 네 장짜리가
            늘어서 어느 둘을 뺄지 고민하게 돼요. 제한 시간은 3~5분이고, 앞 단계를 깨야 다음 단계가 열려요.
          </p>
          <p className={styles.sectionText}>
            깬 시간에 따라 ★을 1~3개 받아요. 제한 시간이 절반 넘게 남았을 때 다 없애면 ★3, 4분의 1 넘게 남았으면 ★2예요.
            시간 막대의 두 금색 선이 그 경계예요. 10단계를 깨면 무한 도전이 열려요. 10단계 크기의 판이 계속 나오고, 5분에서
            시작해 판마다 10초씩 줄어 3분까지 짧아져요.
          </p>
        </Fold>
        <Fold title="잘하는 요령" hint="네 장짜리는 고르고 · 높이 쌓인 곳부터">
          <ul className={styles.sectionText}>
            <li>두 장뿐인 그림은 언제 빼도 손해가 없어요. 둘 다 열려 있으면 바로 빼요.</li>
            <li>
              같은 그림이 네 장이면 어느 둘을 짝지을지가 갈림길이에요. 열린 것이 세 장이면, 다른 타일을 많이 막고 있는 두 장을
              골라요. 네 장이 다 열렸으면 고민할 것 없이 모두 빼요.
            </li>
            <li>가장 높이 쌓인 곳과 옆으로 길게 이어진 줄의 끝부터 빼면 새로 열리는 타일이 많아요.</li>
            <li>파워가 켜지면 깔려 있는 타일부터 눌러 보세요. 못 빼던 짝을 먼저 골라 함께 깨 줘요.</li>
          </ul>
          <p className={styles.sectionText}>
            순서가 얼마나 중요한지 컴퓨터로 단계마다 400판씩, 생각 없이 아무 짝이나 골라 빼 봤어요. 섞기와 파워 없이 끝까지
            풀린 판은 1단계가 400판 모두, 4단계가 열 판에 여섯 판, 10단계는 열 판에 세 판쯤이었어요.
          </p>
        </Fold>
        <Fold title="오늘의 층층 짝꿍" hint="날마다 바뀌는 한 판 · 시간 제한 없음">
          <p className={styles.sectionText}>
            오늘의 층층 짝꿍은 한국 시간 자정마다 바뀌고, 같은 날에는 누구나 같은 판을 풀어요. 월~목은 타일 66~70장, 금~일은
            84~90장이에요. 시간 제한 없이 다 없앤 시간이 남고, 날마다 풀면 연속 일수가 쌓여요. 섞기와 힌트는 단계 도전과
            똑같이 세 번씩이고, 막혀서 끝나면 같은 판을 처음부터 다시 할 수 있어요.
          </p>
        </Fold>
        <Fold title="그림과 기록" hint="앱과 같은 게임 · 이 브라우저에만 저장">
          <p className={styles.sectionText}>
            층층 짝꿍은 운영자가 만든 비행기오락실 앱의 같은 게임을 웹으로 옮긴 것이에요. 타일 그림 36가지는{" "}
            <Link href="/games/link">짝꿍 잇기</Link>와 같아요. 짝꿍 잇기가 선이 지나갈 길을 찾는 게임이라면, 층층 짝꿍은 빼는
            순서를 고민하는 게임이에요. 깬 단계, ★, 가장 빠른 시간, 무한 도전 기록, 오늘의 판 시간은 지금 쓰는 브라우저에만
            저장되고 서버로 보내지 않아요. 브라우저의 사이트 데이터를 지우면 함께 지워져요.
          </p>
        </Fold>
      </MoreInfo>

      <Link href="/games" className={styles.nextCard}>
        <span>
          <small>다른 게임도 있어요</small>
          <strong>미니게임 목록 보기</strong>
          <span>윷놀이·짝꿍 잇기·스도쿠·틀린 그림 찾기·오목·장기에도 도전해 보세요</span>
        </span>
        <span className={styles.crossArrow} aria-hidden="true">
          →
        </span>
      </Link>

      <CrossCards />
    </>
  );
}
