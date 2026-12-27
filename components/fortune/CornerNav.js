import Link from "next/link";
import styles from "./fortune.module.css";

// 코너 안의 페이지 전환 버튼. 새 페이지가 생기면 여기에 추가하세요.
const FORTUNE_PAGES = [
  { key: "today", href: "/fortune", label: "오늘의 운세" },
  { key: "tti", href: "/fortune/tti", label: "띠별 운세" },
  { key: "saeun", href: "/fortune/saeun", label: "신년운세" },
  { key: "saju", href: "/fortune/saju", label: "내 사주" },
  { key: "tarot", href: "/fortune/tarot", label: "타로" },
];
const GUNGHAP_PAGES = [
  { key: "saju", href: "/gunghap", label: "사주 궁합" },
  { key: "mbti", href: "/gunghap/mbti", label: "MBTI 궁합" },
  { key: "name", href: "/gunghap/name", label: "이름 궁합" },
];
const SETS = {
  fortune: [FORTUNE_PAGES, "운세 코너 메뉴"],
  gunghap: [GUNGHAP_PAGES, "궁합 코너 메뉴"],
};

export default function CornerNav({ current, set = "fortune" }) {
  const [pages, label] = SETS[set];
  return (
    <nav className={`${styles.cornerNav} ${pages.length > 4 ? styles.cornerNavMany : ""}`} aria-label={label}>
      {pages.map((p) => (
        <Link
          key={p.key}
          href={p.href}
          className={`${styles.cornerNavItem} ${current === p.key ? styles.cornerNavOn : ""}`}
          aria-current={current === p.key ? "page" : undefined}
        >
          {p.label}
        </Link>
      ))}
    </nav>
  );
}
