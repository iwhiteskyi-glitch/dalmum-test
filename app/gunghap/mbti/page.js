import Link from "next/link";
import styles from "@/components/fortune/fortune.module.css";
import MbtiView from "@/components/gunghap/MbtiView";
import CornerNav from "@/components/fortune/CornerNav";
import CrossCards from "@/components/fortune/CrossCards";
import { MoreInfo, Fold } from "@/components/fortune/MoreInfo";
import { fortuneMetadata } from "@/lib/fortune/seo";

export const metadata = fortuneMetadata({
  title: "MBTI 궁합 | 네 글자로 보는 두 사람 궁합 점수와 풀이",
  description:
    "나와 상대의 MBTI 네 글자를 줄마다 견줘 궁합 점수와 연인·친구·가족·일로 만난 사이별 풀이, 기질 궁합, 잘 맞는 점·조심할 점을 보여 드려요. 고른 유형은 서버로 보내지 않아요.",
  path: "/gunghap/mbti",
  image: "gunghap",
});

export default function MbtiGunghapPage() {
  return (
    <>
      <CornerNav set="gunghap" current="mbti" />
      <section className={styles.hero}>
        <div className={styles.heroArt} aria-hidden="true">
          <span style={{ fontSize: 30, letterSpacing: "0.04em" }}>MBTI</span>
          <i style={{ top: 18, right: 26 }}>☾</i>
          <i style={{ bottom: 24, left: 22, fontSize: 11 }}>★</i>
        </div>
        <h1 className={styles.heroTitle}>MBTI로 보는 우리 궁합</h1>
        <p className={styles.lead}>
          나와 상대의 MBTI 네 글자를 줄마다 견줘 봐요. 어느 글자가 같고 어느 글자가 다른지, 그 차이가 연인·친구·가족·일로
          만난 사이에서 어떻게 드러나는지 풀어 드려요. 유형을 정확히 몰라도 줄마다 더 가까운 쪽을 고르면 돼요.
        </p>
      </section>

      <MbtiView />

      <MoreInfo title="MBTI 궁합이 궁금하다면" lead="네 글자가 무슨 뜻인지, 점수는 어떻게 나오는지 모아 뒀어요.">
        <Fold open title="MBTI 네 글자는 무슨 뜻이에요?" hint="네 줄에서 한 글자씩 골라 만든 이름">
          <p className={styles.sectionText}>
            MBTI는 사람의 성향을 네 줄로 나눠, 줄마다 두 글자 중 더 가까운 쪽을 골라 네 글자로 나타내요. 첫째 줄은 힘을
            얻는 곳(E 외향 · I 내향), 둘째 줄은 세상을 보는 눈(S 감각 · N 직관), 셋째 줄은 결정하는 기준(T 사고 · F 감정),
            넷째 줄은 생활하는 방식(J 판단 · P 인식)이에요. 그래서 모두 2×2×2×2 = 16가지 유형이 나와요.
          </p>
          <p className={styles.sectionText}>
            글자는 좋고 나쁨이 아니라 어느 쪽이 더 편한지를 나타내요. 내향(I)이라고 사람을 싫어하는 게 아니고, 감정(F)이라고
            논리가 없는 것도 아니에요. 같은 유형이라도 사람마다 정도와 모습이 달라요. 줄마다 같고 다를 때 어떤 모습이
            나타나는지는 <Link href="/reads/mbti-gunghap">MBTI 궁합, 네 글자로 읽는 법</Link>에 더 자세히 적었어요.
          </p>
        </Fold>
        <Fold title="점수는 어떻게 정해져요?" hint="기본 45점 + 네 줄 점수, 사이마다 점수표가 달라요">
          <p className={styles.sectionText}>
            기본 45점에서 시작해 네 줄마다 두 사람의 글자가 같은지 다른지에 따라 점수를 더해요. 점수표는 고른 사이마다
            달라요. 예를 들어 연인·썸은 세상을 보는 눈(S/N)이 같으면 가장 크게 더하고, 가족은 생활하는 방식(J/P)이 같으면
            가장 크게 더해요. 사이마다 네 줄 최고점의 합이 55점이라 최고 100점이에요. &lsquo;전부 보기&rsquo;는 네 사이
            점수표를 줄마다 평균 내서 쓰기 때문에, 가장 높아도 96점이에요.
          </p>
          <p className={styles.sectionText}>
            결과 화면의 &lsquo;점수는 이렇게 나왔어요&rsquo;에서 줄마다 몇 점을 받았는지, 반대였다면 몇 점이었을지 볼 수
            있어요. 이 점수표는 이 사이트가 재미로 정한 것이라, 관계의 좋고 나쁨을 판정하지 않아요.
          </p>
        </Fold>
        <Fold title="기질(SJ·SP·NF·NT)은 뭐예요?" hint="열여섯 유형을 넷으로 묶어 보는 방법">
          <p className={styles.sectionText}>
            열여섯 유형을 네 묶음으로 나눠 보기도 해요. S인 사람은 마지막 글자에 따라 SJ(지키는 사람)와 SP(부딪혀 보는
            사람)로, N인 사람은 세 번째 글자에 따라 NF(마음을 잇는 사람)와 NT(궁리하는 사람)로 나눠요. 결과 화면에서는 두
            사람의 묶음 짝(10가지)마다 따로 쓴 풀이를 보여 드려요. 이 묶음은 MBTI 검사 결과 자체가 아니라, 미국 심리학자
            데이비드 키어시가 쓴 &lsquo;기질&rsquo; 나누기 방식을 빌려 온 거예요.
          </p>
        </Fold>
        <Fold title="내 유형을 잘 몰라요" hint="줄마다 더 가까운 쪽을 고르면 돼요">
          <p className={styles.sectionText}>
            입력 화면에서 줄마다 두 글자에 쉬운 설명을 붙여 뒀어요. 평소의 나에게 더 가까운 쪽을 고르면 네 글자가 만들어져요.
            이 사이트는 검사를 하지 않아서, 고른 네 글자가 실제 검사 결과와 다를 수 있어요. 둘 다 비슷하다고 느끼는 줄은
            어느 쪽을 골라도 괜찮고, 바꿔 가며 결과를 비교해 봐도 재미있어요.
          </p>
        </Fold>
        <Fold title="고른 유형도 저장되나요?" hint="내 유형만, 고른 경우에만">
          <p className={styles.sectionText}>
            내 유형은 &ldquo;내 유형만 이 기기에 기억하기&rdquo;를 선택한 경우에만 이 기기(브라우저)에 네 글자로 저장돼요. 상대 유형은 어떤
            경우에도 저장하지 않아요. 결과 링크에는 두 사람의 네 글자와 고른 사이만 주소 뒤에 담기고, 서버로 보내지
            않아요.
          </p>
        </Fold>
      </MoreInfo>

      <Link href="/gunghap" className={styles.nextCard}>
        <span>
          <small>생년월일로 보는 궁합도 있어요</small>
          <strong>사주 궁합도 보기</strong>
          <span>두 사람이 태어난 날의 글자로 궁합 점수와 오행 궁합을 풀어 드려요</span>
        </span>
        <span className={styles.crossArrow} aria-hidden="true">
          →
        </span>
      </Link>

      <CrossCards />
    </>
  );
}
