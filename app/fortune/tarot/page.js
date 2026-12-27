import Link from "next/link";
import styles from "@/components/fortune/fortune.module.css";
import CornerNav from "@/components/fortune/CornerNav";
import CrossCards from "@/components/fortune/CrossCards";
import TarotDay from "@/components/fortune/TarotDay";
import TarotBook from "@/components/fortune/TarotBook";
import { MoreInfo, Fold } from "@/components/fortune/MoreInfo";
import { fortuneMetadata } from "@/lib/fortune/seo";

export const metadata = fortuneMetadata({
  title: "타로 오늘의 한 장 | 무료 타로 카드 뽑기와 22장 뜻",
  description:
    "뒤집어 놓은 타로 카드에서 마음이 가는 한 장을 골라 오늘 하루를 가볍게 읽어 보세요. 호랑이와 곶감, 달토끼처럼 우리 옛이야기로 그린 카드예요.",
  path: "/fortune/tarot",
  image: "tarot",
});

export default function TarotPage() {
  return (
    <>
      <CornerNav current="tarot" />
      <section className={styles.hero} style={{ marginBottom: 20 }}>
        <h1 className={styles.heroTitle}>타로 오늘의 한 장</h1>
        <p className={styles.lead}>
          하루에 한 장, 마음이 가는 카드를 골라&nbsp;보세요. 호랑이와&nbsp;곶감, 달토끼처럼 우리 옛이야기로 그린 카드예요.
        </p>
      </section>

      <TarotDay />

      <MoreInfo title="타로가 궁금하다면" lead="타로는 어떤 카드인지, 카드마다 무슨 뜻인지 모아 뒀어요. 궁금한 항목을 눌러 보세요.">
        <Fold title="타로 카드 22장의 뜻과 그림" hint="그림을 누르면 뜻과 이야기가 펼쳐져요">
          <TarotBook />
        </Fold>
        <Fold open title="타로가 처음이라면" hint="카드놀이에서 시작된 이야기">
          <p className={styles.sectionText}>
            타로는 15세기 이탈리아 북부에서 카드놀이를 하려고 만든 카드예요. 이 카드로 점을 보는 일은 18세기 후반 프랑스에서부터
            널리 퍼졌어요. 그림마다 뜻을 붙여 두고, 뽑은 그림을 보며 지금 내 상황을 떠올려 보는 놀이라고 생각하면 쉬워요.
          </p>
          <p className={styles.sectionText}>
            전체는 78장이에요. ‘힘’, ‘달’처럼 이름이 붙은 주요 카드(메이저 아르카나) 22장과, 트럼프처럼 네 가지 무늬로 나뉜 카드
            56장으로 이루어져요. 여기서는 주요 카드 22장만 써요.
          </p>
          <p className={styles.callout}>
            이름이 무섭게 들리는 카드가 나와도 놀라지 마세요. ‘매달린 사람’은 잠시 멈춰 다르게 보기, ‘죽음’은 끝나고 새로 시작하기,
            ‘악마’는 끊기 어려운 습관, ‘탑’은 갑작스러운 변화를 말해요. 나쁜 일을 미리 알려 주는 카드가 아니에요.
          </p>
        </Fold>
        <Fold title="카드는 어떻게 뽑혀요?" hint="열 때마다 무작위로 섞고, 하루에 한 장">
          <p className={styles.sectionText}>
            페이지를 열 때마다 카드를 무작위로 섞어 뒤집어 놓아요. 어느 자리에 어떤 카드가 있는지 미리 정해 두지 않고, 생년월일
            같은 정보도 쓰지 않아요. 거꾸로 나온 카드를 다르게 읽는 방법도 있지만, 여기서는 바로 선 모습으로만 읽어요.
          </p>
          <p className={styles.sectionText}>
            오늘의 카드는 하루에 한 장이고, 한국 시간으로 자정이 지나면 새로 뽑을 수 있어요. 뽑은 카드는 날짜와 번호만 이 브라우저에
            남고, 서버로는 보내지 않아요. 한 달이 지난 카드는 새 카드를 뽑을 때 지워져요.
          </p>
        </Fold>
        <Fold title="왜 우리 옛이야기로 그렸어요?" hint="‘힘’은 호랑이와 곶감, ‘정의’는 해태">
          <p className={styles.sectionText}>
            타로 그림에는 서양의 종교와 옛이야기가 많이 들어 있어서 처음 보면 무슨 장면인지 알기 어려워요. 그래서 카드마다 뜻이 통하는
            우리 이야기와 물건을 골라 새로 그렸어요. 부드럽게 달래는 ‘힘’은 호랑이와 곶감, 옳고 그름을 살피는 ‘정의’는 해태, 다 함께
            이룬 ‘세계’는 강강술래예요.
          </p>
          <p className={styles.sectionText}>
            이야기에 나오는 풍습과 유물은 한국민족문화대백과사전, 한국민속대백과사전, 유네스코의 설명을 확인하고 적었어요. 그림은 AI 그림
            도구로 그린 다음, 어색한 곳을 손질했어요.
          </p>
          <p className={styles.note}>
            옛 프랑스 카드에서는 8번이 ‘정의’, 11번이 ‘힘’이에요. 1909년에 나온 라이더–웨이트 카드가 두 장의 자리를 바꿨고, 여기서도
            요즘 많이 쓰는 이 차례를 따랐어요.
          </p>
        </Fold>
      </MoreInfo>

      <Link href="/fortune" className={styles.nextCard}>
        <span>
          <small>생년월일로 자세히</small>
          <strong>오늘의 운세 보기</strong>
          <span>오늘 일진과 나의 관계로 보는 하루 흐름과 시간대별 풀이</span>
        </span>
        <span className={styles.crossArrow} aria-hidden="true">
          →
        </span>
      </Link>

      <CrossCards />
    </>
  );
}
