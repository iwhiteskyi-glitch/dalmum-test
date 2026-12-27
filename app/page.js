import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import AdSlot from "@/components/AdSlot";
import BrandLogo from "@/components/BrandLogo";
import InstallPrompt from "@/components/InstallPrompt";
import Avatar from "@/components/travel/Avatar";
import site from "@/components/site.module.css";
import styles from "./hub.module.css";
import { CORNERS, SITE } from "@/lib/site";
import { READS } from "@/lib/reads";
import { COUNTRIES } from "@/lib/travel/data";

// 재미로봄 첫 화면(허브). 코너 카드 → 여행지 바로가기 → 읽을거리 → 사이트 소개 순서입니다.
// 새 코너(예: 오늘의 운세)를 만들면 lib/site.js의 CORNERS에 추가하고, 아래 CornerIcon에
// 아이콘을 하나 넣으면 됩니다. 매일 바뀌는 코너라면 코너 카드 위에 따로 두는 걸 권장해요.

export const metadata = {
  title: { absolute: `${SITE.name} — ${SITE.shortDesc}` },
  description: SITE.description,
  alternates: { canonical: "/" },
};

// 카드 아이콘. 닮은꼴·여행은 여행 섹션의 캐릭터 그림체를, 운세·궁합·관상·꿈해몽·미니게임은 원판에 한자 한 글자를 씁니다.
// 휴대폰·PC 모두 한눈에 고르도록 카드는 코너 색 배경 + 작은 아이콘 + 이름·제목만 둡니다(2026-10-30).
const FACE_A = { skin: "#F6D2B5", hairColor: "#3B2A20", blush: "#FFB3C6", hair: "short", expression: "grin" };
const FACE_B = { skin: "#FFE1C4", hairColor: "#3B2A20", blush: "#FFB3C6", hair: "bob", expression: "smile", accessory: "ribbon" };
const TRAVELER = { skin: "#FFE1C4", hairColor: "#5A3E2B", blush: "#FFB3C6", hair: "bob", expression: "smile", accessory: "strawhat" };

const ORB = { fortune: "運", gunghap: "緣", gwansang: "相", dream: "夢", games: "棋" };

function CornerIcon({ k }) {
  if (k === "face") {
    return (
      <span className={styles.iconFace}>
        <Avatar avatar={FACE_A} size={38} bg="#ffffff" />
        <Avatar avatar={FACE_B} size={38} bg="#ffffff" />
      </span>
    );
  }
  if (k === "travel") {
    return (
      <span className={styles.iconTravel}>
        <Avatar avatar={TRAVELER} size={50} bg="#ffffff" />
        <span className={styles.stamp}>✈</span>
      </span>
    );
  }
  return (
    <span className={`${styles.iconOrb} ${styles[`orb_${k}`]}`}>
      <span className={styles.orbChar}>{ORB[k]}</span>
    </span>
  );
}

// 여행지 바로가기: 한국인이 많이 가는 순서로 몇 곳만 보여주고 나머지는 여행 첫 화면에서 고르게 합니다.
const QUICK_TRAVEL = ["japan", "vietnam", "thailand", "taiwan", "china", "philippines", "usa", "france", "italy", "uk", "spain", "australia"];

export default function Home() {
  const quickCountries = QUICK_TRAVEL.map((code) => COUNTRIES.find((c) => c.code === code)).filter(Boolean);
  const reads = READS.slice(0, 3);

  return (
    <div className={site.shell}>
      <SiteHeader />
      <main className={styles.main}>
        <section className={styles.hero}>
          <BrandLogo size={52} className={styles.heroLogo} />
          <h1 className={styles.heroTitle}>
            재미로 알아보는
            <br />
            <span className={styles.heroMark}>나와 우리</span>
          </h1>
          <p className={styles.heroLead}>
            꿈해몽·운세·궁합부터 관상, 닮은꼴, 여행 이름, 미니게임까지.
            <br className={styles.brWide} /> 가볍게 해보고 친구와 나눠 보세요.
          </p>
        </section>

        <InstallPrompt />

        <section className={styles.corners} aria-label="코너">
          {CORNERS.map((c) => (
            <Link
              key={c.key}
              href={c.href}
              className={styles.corner}
              style={{ "--cc": `var(--c-${c.key})`, "--cc-soft": `var(--c-${c.key}-soft)` }}
            >
              <span className={styles.cornerIcon} aria-hidden="true">
                <CornerIcon k={c.key} />
              </span>
              <span className={styles.cornerBody}>
                <span className={styles.cornerLabel}>{c.name}</span>
                <h2 className={styles.cornerTitle}>{c.title}</h2>
              </span>
              <span className={styles.cornerArrow} aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </section>

        {/* 운영자의 다른 사이트·채널. 재미로봄 코너가 아니라서 코너 카드와 모양을 다르게 하고,
            맨 위 메뉴·맨 아래 바로가기(CORNERS)에는 넣지 않아요. 바깥 사이트라는 걸 ↗와 안내 문구로 분명히 해요. */}
        <section className={styles.otherSvc} aria-labelledby="other-svc-title">
          <h2 id="other-svc-title" className={styles.otherSvcTitle}>
            만든 사람의 다른 서비스
          </h2>
          <a className={styles.otherSvcCard} href="https://www.fittingmanager.com/" target="_blank" rel="noopener">
            {/* eslint-disable-next-line @next/next/no-img-element -- 44px 작은 아이콘이라 그대로 씀 */}
            <img className={styles.otherSvcIcon} src="/other/fittingmanager.png" width={44} height={44} alt="" loading="lazy" />
            <span className={styles.otherSvcBody}>
              <strong>쇼핑 피팅 매니저</strong>
              <span>찜한 옷을 AI가 내 체형에 입혀 봐요</span>
              <small>다른 사이트로 이동해요 · 로그인·AI 코인이 있는 별도 서비스예요</small>
            </span>
            <span className={styles.otherSvcArrow} aria-hidden="true">
              ↗
            </span>
          </a>
          <a className={styles.otherSvcCard} href="https://flourishing-cuchufli-3eee2d.netlify.app/app/" target="_blank" rel="noopener">
            {/* eslint-disable-next-line @next/next/no-img-element -- 44px 작은 아이콘이라 그대로 씀 */}
            <img className={`${styles.otherSvcIcon} ${styles.otherSvcTile}`} src="/other/matjip.png" width={44} height={44} alt="" loading="lazy" />
            <span className={styles.otherSvcBody}>
              <strong>맛집기록</strong>
              <span>먹은 메뉴를 사진·별점·메모로 남기는 맛집 다이어리</span>
              <small>아이폰·안드로이드 앱 받는 곳으로 이동해요</small>
            </span>
            <span className={styles.otherSvcArrow} aria-hidden="true">
              ↗
            </span>
          </a>
          <a
            className={styles.otherSvcCard}
            href="https://play.google.com/store/apps/details?id=com.kncho.airplanearcade"
            target="_blank"
            rel="noopener"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 44px 작은 아이콘이라 그대로 씀 */}
            <img className={`${styles.otherSvcIcon} ${styles.otherSvcTile}`} src="/other/airplane-arcade.png" width={44} height={44} alt="" loading="lazy" />
            <span className={styles.otherSvcBody}>
              <strong>비행기오락실</strong>
              <span>인터넷 없이 근처 친구와 즐기는 보드·파티 게임 모음</span>
              <small>구글 플레이로 이동해요 · 안드로이드 앱</small>
            </span>
            <span className={styles.otherSvcArrow} aria-hidden="true">
              ↗
            </span>
          </a>
          {/* go.html이 폰 종류를 보고 스토어로 보내 줘요. s= 는 어디서 눌렀는지 세는 이름표라 재미로봄 것은 jaemirobom으로 */}
          <a
            className={styles.otherSvcCard}
            href="https://cdn.knchocompany.com/site/go.html?s=jaemirobom"
            target="_blank"
            rel="noopener"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 44px 작은 아이콘이라 그대로 씀 */}
            <img className={`${styles.otherSvcIcon} ${styles.otherSvcTile}`} src="/other/meteorhythm.png" width={44} height={44} alt="" loading="lazy" />
            <span className={styles.otherSvcBody}>
              <strong>메테오리듬</strong>
              <span>한 손으로 즐기는 별자리 리듬 게임</span>
              <small>아이폰·안드로이드 앱 받는 곳으로 이동해요</small>
            </span>
            <span className={styles.otherSvcArrow} aria-hidden="true">
              ↗
            </span>
          </a>
          <a
            className={styles.otherSvcCard}
            href="https://www.youtube.com/channel/UC2sFQ9wYDxyJp9zDSFB7QNA"
            target="_blank"
            rel="noopener"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 44px 작은 아이콘이라 그대로 씀 */}
            <img className={`${styles.otherSvcIcon} ${styles.otherSvcRound}`} src="/other/neomeo-boda.jpg" width={44} height={44} alt="" loading="lazy" />
            <span className={styles.otherSvcBody}>
              <strong>너머를 보다</strong>
              <span>우주·공룡·바다·자연 속 과학 이야기</span>
              <small>유튜브 채널로 이동해요</small>
            </span>
            <span className={styles.otherSvcArrow} aria-hidden="true">
              ↗
            </span>
          </a>
        </section>

        {/* 대부분은 위 코너 카드만 쓰므로 아래는 접어 둡니다. 접힌 내용도 HTML에 그대로 있어
            검색엔진·심사에서는 다 읽힙니다. */}
        <div className={styles.folds}>
          <details className={styles.fold}>
            <summary>
              <h2 className={styles.foldTitle}>여행지별 현지 이름 · 인사말 보기</h2>
              <span className={styles.foldHint}>{COUNTRIES.length}개국</span>
            </summary>
            <div className={styles.foldBody}>
              <p className={styles.sectionLead}>
                나라를 고르면 그 나라 감성 이름과 꼭 알아둘 현지 인사말, 도시별 명소·음식을 볼 수 있어요.
              </p>
              <ul className={styles.countryChips}>
                {quickCountries.map((c) => (
                  <li key={c.code}>
                    <Link href={`/travel/${c.code}`}>
                      <strong>{c.name}</strong>
                      <span>{c.cities.length}개 도시</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/travel" className={`${styles.more} ${styles.moreTravel} ${styles.foldMore}`}>
                {COUNTRIES.length}개국 전체 보기 →
              </Link>
            </div>
          </details>

          <details className={styles.fold}>
            <summary>
              <h2 className={styles.foldTitle}>읽을거리</h2>
              <span className={styles.foldHint}>{READS.length}편</span>
            </summary>
            <div className={styles.foldBody}>
              <div className={styles.readGrid}>
                {reads.map((r) => (
                  <Link key={r.slug} href={`/reads/${r.slug}`} className={site.readCard}>
                    {r.corner ? (
                      <p className={site.readCardCorner}>
                        {CORNERS.find((c) => c.key === r.corner)?.name}
                      </p>
                    ) : null}
                    <p className={site.readCardTitle}>{r.title}</p>
                    <p className={site.readCardDesc}>{r.description}</p>
                  </Link>
                ))}
              </div>
              <Link href="/reads" className={`${styles.more} ${styles.foldMore}`}>
                읽을거리 전체 보기 →
              </Link>
            </div>
          </details>

          <details className={styles.fold}>
            <summary>
              <h2 className={styles.foldTitle}>{SITE.name}은 이런 곳이에요</h2>
              <span className={styles.foldHint}>무료 · 저장 안 함</span>
            </summary>
            <div className={styles.foldBody}>
              <p className={styles.aboutLead}>
                {SITE.name}은 &lsquo;나&rsquo;와 &lsquo;우리&rsquo;를 가볍게 들여다보는 재미용 테스트
                모음이에요. 친구·연인·가족과 결과를 나누며 이야깃거리를 만드는 걸 목표로 해요.
              </p>
              <ul className={styles.principles}>
                <li>
                  <strong>재미로 봐요</strong>
                  모든 점수와 이름 추천은 재미를 위한 결과예요. 정확한 분석이나 공식적인 판단의 근거로 쓸
                  수 없어요.
                </li>
                <li>
                  <strong>저장하지 않아요</strong>
                  사진과 입력한 정보는 서버로 보내지 않고 내 브라우저 안에서만 처리돼요. 창을 닫으면
                  사라져요.
                </li>
                <li>
                  <strong>모두 무료예요</strong>
                  결제 기능이 없어요. 운영비는 페이지에 보이는 광고로 충당해요.
                </li>
              </ul>
              <Link href="/about" className={styles.more}>
                {SITE.name} 소개 더 보기 →
              </Link>
            </div>
          </details>
        </div>
      </main>
      <AdSlot slot="content-bottom" />
      <SiteFooter />
    </div>
  );
}
