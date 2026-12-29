import Link from "next/link";
import styles from "@/components/fortune/fortune.module.css";
import YutGame from "@/components/games/YutGame";
import CrossCards from "@/components/fortune/CrossCards";
import { MoreInfo, Fold } from "@/components/fortune/MoreInfo";
import { fortuneMetadata } from "@/lib/fortune/seo";

export const metadata = fortuneMetadata({
  title: "윷놀이 | 컴퓨터와 대결, 가족끼리 쓰는 말판과 윷 던지기, 오늘의 윷",
  description:
    "설치 없이 바로 하는 무료 윷놀이. 10단계 컴퓨터와 겨루거나, 휴대폰 하나로 2~4편이 가족끼리 해요. 화면을 말판으로만, 윷 던지기로만 써도 돼요. 지름길·업기·빽도 규칙과 매일 바뀌는 퍼즐도 있어요.",
  path: "/games/yut",
  image: "games",
});

// 여기에 쓴 확률·이길 확률·한 판 길이는 scripts/games/check-yut.mjs가 계산한 값이에요. 규칙이나 컴퓨터를 고치면 다시 돌려서 맞춰요.

export default function YutPage() {
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroArt} aria-hidden="true">
          <span>윷</span>
          <i style={{ top: 18, right: 26 }}>●</i>
          <i style={{ bottom: 24, left: 22, fontSize: 11 }}>✦</i>
        </div>
        <h1 className={styles.heroTitle}>윷놀이 한 판 할까?</h1>
        <p className={styles.lead}>
          윷을 던져 말 4개를 먼저 모두 내보내면 이겨요. 컴퓨터와 겨뤄도 되고, 휴대폰 하나를 가운데 놓고 가족끼리 해도 돼요. 집에 윷이나 말판 중
          하나만 있어도 나머지를 이 화면으로 채울 수 있어요.
        </p>
      </section>

      <YutGame />

      <MoreInfo title="윷놀이가 궁금하다면" lead="윷마다 가는 칸, 지름길, 잡기와 업기, 빽도, 가족끼리 하는 법, 오늘의 윷을 모아 뒀어요.">
        <Fold title="윷놀이 하는 법" hint="도 1칸 · 개 2칸 · 걸 3칸 · 윷 4칸 · 모 5칸">
          <p className={styles.sectionText}>
            윷가락 4개를 던져서 평평한 쪽(배)이 몇 개 나왔는지로 말을 옮겨요. 말 4개가 모두 출발 자리에서 나가 윷판을 돌아 도착 자리를 먼저 지나가는
            편이 이겨요.
          </p>
          <ul className={styles.sectionText}>
            <li>도: 배 1개, 1칸</li>
            <li>개: 배 2개, 2칸</li>
            <li>걸: 배 3개, 3칸</li>
            <li>윷: 배 4개, 4칸 가고 한 번 더 던져요</li>
            <li>모: 배 0개(모두 둥근 쪽), 5칸 가고 한 번 더 던져요</li>
            <li>빽도: 빨간 표시가 있는 윷 하나만 배가 나온 도, 뒤로 1칸</li>
          </ul>
          <p className={styles.sectionText}>
            윷이나 모가 나와서 여러 번 던졌으면 나온 윷을 모아 두었다가 원하는 말에 원하는 차례로 써요. 도착 자리에 딱 멈추면 아직 도착한 것이 아니고,
            다음에 한 칸이라도 더 가야 도착이에요.
          </p>
        </Fold>
        <Fold title="지름길" hint="큰 별에 딱 멈추면 안쪽 길로">
          <p className={styles.sectionText}>
            금색 큰 별 세 곳(첫 모서리, 둘째 모서리, 가운데)에 딱 멈추면 다음부터 안쪽 지름길로 가요. 지나치기만 하면 가던 길을 그대로 가요. 둘레만
            따라가면 도착 자리까지 20칸인데, 둘째 모서리에서 꺾으면 16칸, 첫 모서리와 가운데에서 모두 꺾으면 11칸이면 돼요.
          </p>
          <p className={styles.sectionText}>
            첫 모서리에서 꺾은 말이 가운데 별을 그냥 지나치면 맞은편 모서리 쪽으로 돌아가게 돼요. 가운데에 딱 멈추면 도착 자리로 바로 내려가요.
          </p>
        </Fold>
        <Fold title="잡기와 업기" hint="잡으면 한 번 더 · 업으면 함께 가요">
          <p className={styles.sectionText}>
            내 말이 멈춘 자리에 상대 말이 있으면 잡아요. 잡힌 말은 처음으로 돌아가고, 잡은 편은 한 번 더 던져요. 윷이나 모로 잡아도 한 번 더 던지는 것은
            똑같아요. 지나가기만 한 말은 잡지 않아요.
          </p>
          <p className={styles.sectionText}>
            멈춘 자리에 내 말이 있으면 업어서 다음부터 함께 움직여요. 윷 하나로 두 말을 옮기는 셈이라 빠르지만, 잡히면 함께 처음으로 돌아가요. 상대 말이
            바로 뒤에 있을 때는 업기 전에 한 번 더 생각해 보세요.
          </p>
        </Fold>
        <Fold title="윷이 나올 확률" hint="개가 가장 흔하고 모가 가장 드물어요">
          <p className={styles.sectionText}>
            진짜 윷은 평평한 쪽이 조금 더 잘 나오는 편이라, 여기서는 윷가락 하나가 배로 떨어질 확률을 54%로 두었어요. 이때 나올 확률은 개 37%, 걸 29%,
            도 16%, 윷 8.5%, 빽도 5.3%, 모 4.5%예요. 빽도 없이 하면 그만큼 도가 늘어 21%가 돼요. 실제 윷은 모양과 던지는 바닥에 따라 조금씩 달라요.
          </p>
          <p className={styles.sectionText}>
            한 번 던져 윷이나 모가 나와 또 던질 확률은 13%예요. 상대 말을 노릴 때는 개나 걸로 닿는 2~3칸 앞의 말이 잡기 좋고, 반대로 내 말은 상대보다
            2~3칸 앞에 두지 않는 편이 안전해요.
          </p>
        </Fold>
        <Fold title="빽도와 집마다 다른 규칙" hint="시작하기 전에 정하면 좋아요">
          <ul className={styles.sectionText}>
            <li>빽도가 나오면 판 위의 말 하나가 온 길로 한 칸 물러나요. 아직 판에 나온 말이 없으면 그 차례는 그냥 넘어가요.</li>
            <li>도 자리에 있던 말이 빽도로 도착 자리까지 물러나면, 다음에 앞으로 가는 윷이 나왔을 때 바로 도착해요.</li>
            <li>빽도로 물러난 자리에 상대 말이 있으면 똑같이 잡아요.</li>
            <li>
              윷이 멍석 밖으로 나가면 무효로 치는 &lsquo;낙&rsquo;처럼 집마다 다른 규칙도 많아요. 이 화면에는 낙이 없으니, 진짜 윷을 던질 때는 가족끼리
              정한 대로 하면 돼요.
            </li>
          </ul>
        </Fold>
        <Fold title="가족끼리 하기" hint="2~4편 · 윷만 있어도, 말판만 있어도">
          <p className={styles.sectionText}>
            휴대폰이나 태블릿을 가운데 놓고 편마다 돌아가며 던져요. 편은 빨강·하늘·초록·노랑으로 나누고, 한 편에 몇 명이든 괜찮아요. 집에 있는 것에
            맞춰 세 가지로 쓸 수 있어요.
          </p>
          <ul className={styles.sectionText}>
            <li>아무것도 없으면: 윷 던지기와 말판을 모두 화면으로 해요.</li>
            <li>윷이 있으면: 진짜 윷을 던지고 나온 결과를 누르면 화면이 말판이 돼요. 잘못 누르면 되돌릴 수 있어요.</li>
            <li>말판이 있으면: 화면에서는 윷만 던져요. 이번 차례에 나온 윷이 모여서 보여요.</li>
          </ul>
          <p className={styles.sectionText}>
            쉬지 않고 하면 2편이 말 4개로 한 판에 4분쯤, 3편은 9분쯤, 4편은 14분쯤 걸려요. 어린아이와 할 때나 시간이 없을 때는 말을 2~3개로 줄이면
            빨리 끝나요. 하던 판은 저절로 저장돼서 화면이 꺼져도 이어서 할 수 있어요.
          </p>
        </Fold>
        <Fold title="컴퓨터와 대결" hint="10단계 · ★ · 무한 연승">
          <p className={styles.sectionText}>
            늘 내가 먼저 던져요. 실력이 같으면 먼저 던지는 쪽이 이길 확률은 51%쯤이라 거의 차이가 없어요. 컴퓨터도 똑같은 확률로 던지고, 다음에 무엇이
            나올지는 몰라요. 높은 단계일수록 잡힐 자리를 살피고 나온 윷을 쓰는 순서까지 따져요.
          </p>
          <p className={styles.sectionText}>
            잡기와 업기만 챙기는 초보 방식으로 단계마다 2,000판씩 돌려 보니 1단계는 84%, 5단계는 55%, 10단계는 30% 이겼어요. 윷놀이는 운이 큰 놀이라
            가장 센 컴퓨터도 이길 수 있어요. 컴퓨터 말이 하나도 도착하기 전에 이기면 ★을 받고, 10단계를 이기면 무한 연승이 열려요.
          </p>
        </Fold>
        <Fold title="오늘의 윷" hint="날마다 바뀌는 퍼즐 · 누구나 같은 문제">
          <p className={styles.sectionText}>
            오늘의 윷은 던지지 않는 윷놀이예요. 이미 나온 윷 4~5개를 어느 말에 어떤 차례로 쓸지 골라서 내 말을 모두 내보내면 성공이에요. 상대 말은 움직이지
            않지만 🎁 윷을 하나씩 달고 있어서, 잡으면 그 윷을 받아 쓸 수 있어요. 나온 윷과 받은 윷을 남김없이 써야 풀리는 문제만 모았어요.
          </p>
          <p className={styles.sectionText}>
            문제는 한국 시간 자정에 바뀌고 같은 날에는 누구나 같은 문제를 풀어요. 월~목은 보통(말 2개·윷 4개), 금·토·일은 어려움(말 3개·윷 5개)이에요.
            힌트와 무르기는 몇 번이든 쓸 수 있고, 지난 문제도 아래 목록에서 다시 풀 수 있어요.
          </p>
        </Fold>
        <Fold title="기록과 그림" hint="이 브라우저에만 저장">
          <p className={styles.sectionText}>
            운영자가 만든 비행기오락실 앱의 윷놀이를 웹으로 옮기고, 가족끼리 하기를 더했어요. 도·개·걸·윷·모 동물 그림과 별자리 윷판도 앱과 같은
            그림이에요. 이긴 단계와 ★, 연승 기록, 오늘의 윷을 푼 날, 가족끼리 하던 판은 지금 쓰는 브라우저에만 저장되고 서버로 보내지 않아요. 브라우저의
            사이트 데이터를 지우면 함께 지워져요.
          </p>
        </Fold>
      </MoreInfo>

      <Link href="/games" className={styles.nextCard}>
        <span>
          <small>다른 게임도 있어요</small>
          <strong>미니게임 목록 보기</strong>
          <span>바다 대결·족보 주사위·장기·오목·원카드에도 도전해 보세요</span>
        </span>
        <span className={styles.crossArrow} aria-hidden="true">
          →
        </span>
      </Link>

      <CrossCards />
    </>
  );
}
