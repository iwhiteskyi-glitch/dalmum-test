import Link from "next/link";
import styles from "@/components/fortune/fortune.module.css";
import DiceGame from "@/components/games/DiceGame";
import CrossCards from "@/components/fortune/CrossCards";
import { MoreInfo, Fold } from "@/components/fortune/MoreInfo";
import { fortuneMetadata } from "@/lib/fortune/seo";

export const metadata = fortuneMetadata({
  title: "족보 주사위 | 주사위 5개 3번 굴려 족보 만들기, 최고 점수와 컴퓨터 대결",
  description:
    "설치 없이 바로 하는 무료 주사위 게임. 주사위 5개를 한 차례에 3번까지 굴려 풀하우스 같은 셋·둘, 스트레이트 같은 큰 줄, 다섯 같은 눈을 만들고 점수판 12칸을 채워요. 최고 점수 도전, 10단계 컴퓨터 대결, 매일 바뀌는 오늘의 주사위가 있어요.",
  path: "/games/dice",
  image: "games",
});

export default function DicePage() {
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroArt} aria-hidden="true">
          <span>⚄</span>
          <i style={{ top: 18, right: 26 }}>●</i>
          <i style={{ bottom: 24, left: 22, fontSize: 11 }}>✦</i>
        </div>
        <h1 className={styles.heroTitle}>족보 주사위, 몇 점까지 낼까?</h1>
        <p className={styles.lead}>
          주사위 5개를 한 차례에 3번까지 굴려요. 남길 주사위를 찜하고 다시 굴려 족보를 만들고, 점수판 12칸 중 한 칸에 적어요. 12칸을
          다 채웠을 때 총점이 내 점수예요.
        </p>
      </section>

      <DiceGame />

      <MoreInfo title="족보 주사위가 궁금하다면" lead="굴리는 방법, 점수판 12칸, 보너스, 컴퓨터 단계, 오늘의 주사위, 점수 올리는 요령을 모아 뒀어요.">
        <Fold title="굴리기와 찜" hint="한 차례에 3번까지">
          <p className={styles.sectionText}>
            차례가 오면 [굴리기]로 주사위 5개를 던져요. 마음에 드는 주사위를 누르면 찜이 되어 노랗게 올라가고, 다시 굴릴 때 찜한
            주사위는 그대로 남아요. 굴릴 기회가 남아 있으면 찜은 다시 눌러 풀 수 있어요. 한 차례에 3번까지 굴릴 수 있고, 1번만 굴리고 바로 적어도
            돼요.
          </p>
          <p className={styles.sectionText}>
            적을 때는 점수판의 빈칸을 눌러 고르고, 한 번 더 누르거나 [적기]를 눌러요. 빈칸에는 지금 적으면 몇 점인지 흐리게 미리
            보여요. 한 차례에 꼭 한 칸을 적어야 해서, 맞는 족보가 없으면 어느 한 칸에 0점을 적어야 할 때도 있어요. 키보드로는 R이나
            Space로 굴리고, 1~5로 찜하고, Enter로 고른 칸에 적을 수 있어요.
          </p>
        </Fold>
        <Fold title="점수판 12칸" hint="숫자 칸 6 · 족보 칸 6">
          <p className={styles.sectionText}>숫자 칸 6개는 1~6 중 그 눈이 나온 주사위만 더해요. 예를 들어 4가 세 개면 4의 칸에 12점이에요.</p>
          <ul className={styles.sectionText}>
            <li>아무거나: 족보와 상관없이 다섯 개의 합</li>
            <li>넷 같은: 같은 눈이 4개 이상이면 다섯 개의 합</li>
            <li>셋·둘: 같은 눈 3개와 다른 같은 눈 2개(풀하우스 모양)면 다섯 개의 합. 다섯 개가 모두 같아도 돼요</li>
            <li>작은 줄: 이어진 눈 4개(1·2·3·4처럼)가 있으면 15점</li>
            <li>큰 줄: 다섯 눈이 모두 이어지면(1~5 또는 2~6) 30점</li>
            <li>다섯 같은: 다섯 개가 모두 같은 눈이면 50점</li>
          </ul>
        </Fold>
        <Fold title="보너스 35점" hint="숫자 칸 합 63점 이상">
          <p className={styles.sectionText}>
            숫자 칸 6개의 합이 63점 이상이면 보너스 35점을 더 받아요. 63점은 1~6을 모두 세 개씩 모았을 때의 합(3+6+9+12+15+18)이라,
            눈마다 세 개씩을 기준으로 삼으면 돼요. 점수판의 &lsquo;보너스&rsquo; 줄에서 지금 숫자 칸 합이 몇 점인지 볼 수 있어요.
          </p>
        </Fold>
        <Fold title="컴퓨터와 대결" hint="10단계 · 무한 연승">
          <p className={styles.sectionText}>
            나와 컴퓨터가 번갈아 한 차례씩, 12차례를 모두 마치면 총점이 높은 쪽이 이겨요. 늘 내가 먼저 굴리고, 점수가 같으면
            무승부예요. 컴퓨터도 다음에 나올 눈은 모른 채 똑같이 굴리고, 컴퓨터가 굴리고 찜하고 적는 모습이 하나씩 보여요. 위의 이름
            칸을 누르면 상대 점수판도 볼 수 있어요.
          </p>
          <p className={styles.sectionText}>
            1~3단계 컴퓨터는 가장 많이 나온 눈을 모으는 단순한 방식이고 낮은 단계일수록 서둘러 적어요. 4~7단계는 확률을 따지는 때가
            점점 늘고, 8~10단계는 늘 확률을 따지며 높은 단계일수록 남은 칸과 보너스까지 내다봐요. 단계 목록의 평균 점수는 그 단계
            컴퓨터가 혼자 2,000판을 했을 때의 평균이에요. 10단계를 이기면 가장 센 컴퓨터와 몇 판 연속으로 이기는지 도전하는 무한
            연승이 열려요.
          </p>
        </Fold>
        <Fold title="오늘의 주사위" hint="하루 한 번 · 누구나 같은 눈">
          <p className={styles.sectionText}>
            오늘의 주사위는 날짜마다 나올 눈이 정해져 있어서, 같은 날에는 누구나 같은 주사위로 해요. 같은 주사위를 똑같이
            찜하면 똑같은 눈이 나오니, 친구와 점수를 공평하게 견줄 수 있어요. 다시 하면 나올 눈을 알게 되니 하루에 한 번만 할 수
            있고, 중간에 나가도 저장돼서 그날 안에 이어서 할 수 있어요. 날짜는 한국 시간 자정에 바뀌어요.
          </p>
          <p className={styles.sectionText}>
            목표는 &lsquo;오늘의 컴퓨터&rsquo;가 같은 날 같은 주사위로 낸 점수예요. 이 점수 이상이면 성공이고, 성공한 날이
            이어지면 연속 기록이 쌓여요. 월~목은 보통(5단계 컴퓨터), 금·토·일은 어려움(7단계 컴퓨터)이에요. 1년치를 미리
            계산해 보니 목표 점수는 보통 날 평균 141점, 어려움 날 평균 167점이었고, 가장 센 10단계 컴퓨터가 같은 주사위로 해도
            보통 날 87%, 어려움 날 74%만 성공했어요.
          </p>
        </Fold>
        <Fold title="점수 올리는 요령" hint="보너스 · 0점 칸 고르기">
          <ul className={styles.sectionText}>
            <li>숫자 칸은 같은 눈 세 개 이상일 때 적으면 보너스 63점에 가까워져요. 5·6의 칸에서 점수를 넉넉히 벌어 두면 1·2의 칸이 조금 모자라도 괜찮아요.</li>
            <li>0점을 적어야 할 때는 다섯 같은·넷 같은 칸을 먼저 생각해요. 가장 센 10단계 컴퓨터도 이 두 칸은 자주 0점으로 끝내요. 숫자 칸에 0점을 적으면 보너스가 멀어져요.</li>
            <li>아무거나 칸은 아무 모양이나 받아 주는 칸이라, 망친 차례를 위해 아껴 두면 좋아요.</li>
          </ul>
          <p className={styles.sectionText}>
            족보가 나올 확률과 컴퓨터 단계별 점수는 <Link href="/reads/dice-tips">족보 주사위 잘하는 법</Link>에 정리했어요.
          </p>
        </Fold>
        <Fold title="기록" hint="이 브라우저에만 저장">
          <p className={styles.sectionText}>
            족보 주사위는 운영자가 만든 비행기오락실 앱의 같은 게임을 웹으로 옮긴 것이에요. 최고 점수, 끝까지 한 판 수와 평균, 대결에서
            이긴 단계, 연승 기록, 오늘의 주사위 판과 성공 기록은 지금 쓰는 브라우저에만 저장되고 서버로 보내지 않아요. 브라우저의 사이트 데이터를 지우면 함께
            지워져요.
          </p>
        </Fold>
      </MoreInfo>

      <Link href="/games" className={styles.nextCard}>
        <span>
          <small>다른 게임도 있어요</small>
          <strong>미니게임 목록 보기</strong>
          <span>숫자 야구·숫자 타일·원카드·빙고·스도쿠에도 도전해 보세요</span>
        </span>
        <span className={styles.crossArrow} aria-hidden="true">
          →
        </span>
      </Link>

      <CrossCards />
    </>
  );
}
