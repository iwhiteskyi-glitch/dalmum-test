import { Gaegu } from "next/font/google";
import Link from "next/link";
import styles from "@/components/fortune/fortune.module.css";
import n from "@/components/gunghap/name.module.css";
import NameView from "@/components/gunghap/NameView";
import NamePaper from "@/components/gunghap/NamePaper";
import CornerNav from "@/components/fortune/CornerNav";
import CrossCards from "@/components/fortune/CrossCards";
import { MoreInfo, Fold } from "@/components/fortune/MoreInfo";
import { fortuneMetadata } from "@/lib/fortune/seo";
import { METHODS, nameReading } from "@/lib/name/gunghap";

// 공책의 숫자만 손글씨 글꼴로 써요. 이름은 기본 글꼴 그대로라, 적은 이름에 따라 글꼴 파일을 더 받아 오는 일이 없어요.
const gaegu = Gaegu({
  weight: ["700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-gaegu",
  preload: false,
});

export const metadata = fortuneMetadata({
  title: "이름 궁합 | 두 이름의 획수로 보는 점수와 계산 과정",
  description:
    "두 이름을 한 글자씩 번갈아 쓰고 획수를 더해 내려가는 이름 궁합을 계산 과정까지 한 줄씩 보여 드려요. 이름 순서와 획수 세는 법을 바꾼 점수도 볼 수 있고, 이름은 저장하지 않아요.",
  path: "/gunghap/name",
  image: "name",
});

const EXAMPLE = nameReading("홍길동", "성춘향");

export default function NameGunghapPage() {
  return (
    <div className={gaegu.variable}>
      <CornerNav set="gunghap" current="name" />
      <section className={styles.hero}>
        <div className={styles.heroArt} aria-hidden="true">
          <span>名</span>
          <i style={{ top: 18, right: 26 }}>☾</i>
          <i style={{ bottom: 24, left: 22, fontSize: 11 }}>★</i>
        </div>
        <h1 className={styles.heroTitle}>이름으로 보는 우리 궁합</h1>
        <p className={styles.lead}>
          쉬는 시간에 공책에 적던 그 이름 궁합이에요. 두 이름을 한 글자씩 번갈아 놓고 획수를 이웃끼리 더해 내려가면,
          마지막에 남는 두 자리가 점수예요. 어떻게 나온 숫자인지 한 줄씩 그대로 보여 드려요.
        </p>
      </section>

      <NameView />

      <MoreInfo title="이름 궁합이 궁금하다면" lead="계산하는 법과 점수가 다른 까닭을 모았어요.">
        <Fold open title="이름 궁합은 어떻게 계산해요?" hint="번갈아 적기 → 획수 적기 → 이웃끼리 더하기">
          <ol className={styles.steps}>
            <li>
              <strong>1. 번갈아 적기</strong>
              두 이름을 한 글자씩 번갈아 적어요. 홍길동과 성춘향이면{" "}
              <span className={n.keep}>홍·성·길·춘·동·향이에요.</span>
            </li>
            <li>
              <strong>2. 획수 적기</strong>
              글자마다 획수를 적어요. 홍은 ㅎ&nbsp;3획, ㅗ&nbsp;2획, ㅇ&nbsp;1획을 더해 6획이에요.
            </li>
            <li>
              <strong>3. 이웃끼리 더하기</strong>
              이웃한 두 수를 더해 끝자리만 아랫줄에 적어요. 6과 5를 더하면 11이라 1만 적어요.
            </li>
            <li>
              <strong>4. 두 자리가 남으면 끝</strong>
              숫자가 두 개 남을 때까지 되풀이해요. 남은 두 숫자를 나란히 읽은 것이 점수예요.
            </li>
          </ol>
          <div className={n.exampleBox}>
            <NamePaper letters={EXAMPLE.letters} rows={EXAMPLE.rows} />
          </div>
          <p className={styles.sectionText}>
            마지막 줄에 2와 6이 남아서 {EXAMPLE.score}점이에요. 두 자리만 남기기 때문에 0점부터 99점까지만 나오고, 100점은
            없어요.
          </p>
        </Fold>
        <Fold title="다른 곳에서 본 점수와 달라요" hint="획수 세는 법과 이름 순서가 곳마다 달라요">
          <p className={styles.sectionText}>
            이름 궁합은 놀이라서 획수 세는 법이 하나로 정해져 있지 않아요. 여기서는 두 가지 방법으로 셀 수 있어요. 아래
            칸의 앞 숫자는 꺾인 선도 따로 셀 때, 뒤 숫자는 손을 떼지 않고 이어 쓴 선을 한 획으로 셀 때예요.
          </p>
          <ul className={n.table}>
            {Object.keys(METHODS.line).map((jamo) => (
              <li key={jamo}>
                <b>{jamo}</b>
                <span>
                  {METHODS.line[jamo]} · {METHODS.pen[jamo]}
                </span>
              </li>
            ))}
          </ul>
          <p className={styles.sectionText}>
            모음은 두 방법이 같아요. ㅡ와 ㅣ는 1획, <span className={n.keep}>ㅏ·ㅓ·ㅗ·ㅜ는</span> 2획,{" "}
            <span className={n.keep}>ㅑ·ㅕ·ㅛ·ㅠ는</span> 3획이에요. ㅘ나 ㄲ처럼 겹쳐 쓴 글자는 나눠서
            더해요. <span className={n.keep}>ㅘ는 ㅗ 2획 + ㅏ 2획이라</span> 4획이에요. ㅈ은 쓰는 모양부터 두 가지라서, 국립국어원
            누리집에 실린{" "}
            <a href="https://www.korean.go.kr/nkview/news/9/8.htm" target="_blank" rel="noopener noreferrer">
              한글 글자 모양의 정비
            </a>
            라는 글에서도 2획과 3획으로 차이가 난다고 설명해요.
          </p>
          <p className={styles.sectionText}>
            누구 이름을 먼저 쓰는지에 따라서도 점수가 달라져요. 홍길동을 먼저 쓰면 {EXAMPLE.score}점이지만 성춘향을 먼저
            쓰면 {nameReading("홍길동", "성춘향", { first: "partner" }).score}점이에요.
          </p>
        </Fold>
        <Fold title="낮은 점수가 나왔어요" hint="0점부터 99점까지 고르게 나오는 계산이에요">
          <p className={styles.sectionText}>
            세 글자 이름 두 개면 숫자 여섯 개로 시작해요. 여섯 자리에 0부터 9까지 넣을 수 있는 100만 가지를 모두 계산해
            보니, 0점부터 99점까지 저마다 1만 번씩 똑같이 나왔어요. 50점보다 낮은 점수도 절반이라는 뜻이에요.
          </p>
          <p className={styles.sectionText}>
            실제 이름에는 자주 쓰는 글자가 있어서 꼭 이 비율대로 나오지는 않아요. 그래도 낮은 점수가 드문 일이 아니라는
            점은 같아요. 두 사람이 안 맞아서가 아니라, 원래 그렇게 나오는 계산이에요.
          </p>
        </Fold>
        <Fold title="한 줄씩 더하지 않고 바로 구할 수 있어요?" hint="가운데 글자일수록 여러 번 더해져요">
          <p className={styles.sectionText}>
            세 글자 이름 두 개라면 지름길이 있어요. 번갈아 적은 획수 여섯 개 가운데 앞의 다섯 개에 차례로{" "}
            <span className={n.keep}>1, 4, 6, 4, 1을</span> 곱해 더하면, 그 끝자리가 점수의 앞자리예요. 뒤의 다섯 개로
            똑같이 하면 뒷자리가 나와요.
          </p>
          <p className={styles.sectionText}>
            홍길동과 성춘향은 획수가 <span className={n.keep}>6, 5, 8, 8, 6, 7이에요.</span> 앞자리는 6×1 + 5×4 + 8×6 + 8×4 +
            6×1 = 112라서 2, 뒷자리는 5×1 + 8×4 + 8×6 + 6×4 + 7×1 = 116이라서 6이에요. 가운데 글자의 획수는 여섯 번까지
            더해지고 맨 앞과 맨 뒤 글자는 한 번만 더해져서, 똑같이 한 획 차이라도 자리에 따라 점수가 다르게 바뀌어요.
          </p>
        </Fold>
        <Fold title="글자 수가 다르거나 별명이어도 돼요?" hint="한 사람에 여섯 글자까지, 한글로 적어요">
          <p className={styles.sectionText}>
            글자 수가 달라도 돼요. 번갈아 쓰다가 짧은 이름이 끝나면 남은 글자를 뒤에 이어 적어요. 심청과 홍길동이면{" "}
            <span className={n.keep}>심·홍·청·길·동이</span> 돼요. 성을 빼거나 별명, 반려동물 이름을 넣어도 되지만, 글자가
            달라지면 점수도 달라질 수 있어요. 영어 이름은 소리 나는 대로 한글로 적어 주세요.
          </p>
        </Fold>
        <Fold title="적은 이름도 저장되나요?" hint="아니요, 어디에도 남기지 않아요">
          <p className={styles.sectionText}>
            두 이름은 이 화면 안에서만 계산하고 서버로 보내지 않아요. 이름을 기억해 두는 기능도 없어서 창을 닫으면
            사라져요. &lsquo;결과 보내기&rsquo;를 누른 경우에만 보내는 글에 두 이름이 들어가고, 함께 가는 주소에는 이름이
            담기지 않아요.
          </p>
        </Fold>
      </MoreInfo>

      <Link href="/gunghap" className={styles.nextCard}>
        <span>
          <small>생년월일을 안다면</small>
          <strong>사주 궁합도 보기</strong>
          <span>두 사람이 태어난 날의 글자로 궁합 점수와 오행 궁합을 풀어 드려요</span>
        </span>
        <span className={styles.crossArrow} aria-hidden="true">
          →
        </span>
      </Link>

      <CrossCards />
    </div>
  );
}
