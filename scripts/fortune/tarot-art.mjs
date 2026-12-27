// 타로 그림 원본(docs/fortune/tarot/그림원본/<번호>.png)을 사이트용 webp로 줄입니다.
// tarot-retouch.py로 손질한 그림(그림손질/<번호>.png)이 원본보다 새것이면 그걸 써요.
//   public/tarot/<번호>.webp   → 큰 카드
//   public/tarot/s/<번호>.webp → 작은 카드(지난 카드, 카드 사전)
//   public/tarot/back.webp     → 뒷면(docs/fortune/tarot/뒷면.svg)
// 그림이 있는 번호를 lib/fortune/tarotArt.json 에 적어 두면, 화면은 그 카드만 뽑을 수 있게 해요.
// 실행: node scripts/fortune/tarot-art.mjs
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const SRC = "docs/fortune/tarot/그림원본";
const FIXED = "docs/fortune/tarot/그림손질";
const OUT = "public/tarot";
// 4번: 병풍의 해와 달이 실제 일월오봉도(보는 사람의 왼쪽 달, 오른쪽 해)와 반대로 그려져서 좌우를 뒤집어요.
const FLIP = new Set([4]);
const kb = (f) => `${Math.round(statSync(f).size / 1024)}KB`;

if (!existsSync(SRC)) throw new Error(`${SRC} 폴더가 없어요. 원본은 git에 올리지 않아서 그림을 그린 컴퓨터에만 있어요.`);
mkdirSync(`${OUT}/s`, { recursive: true });
const done = [];
for (const file of readdirSync(SRC)) {
  const m = file.match(/^(\d{1,2})\.(png|jpe?g|webp)$/i);
  const no = m ? Number(m[1]) : NaN;
  if (!(no >= 0 && no <= 21)) {
    console.log(`건너뜀(번호.png 꼴이 아님): ${file}`);
    continue;
  }
  const fixed = `${FIXED}/${no}.png`;
  const retouched = existsSync(fixed) && statSync(fixed).mtimeMs > statSync(`${SRC}/${file}`).mtimeMs;
  const from = retouched ? fixed : `${SRC}/${file}`;
  const { width, height } = await sharp(from).metadata();
  if (Math.abs(width / height - 2 / 3) > 0.02) console.log(`  주의: ${file}은 2:3이 아니에요(${width}x${height}). 가운데를 잘라요.`);
  const picture = () => (FLIP.has(no) ? sharp(from).flop() : sharp(from));
  await picture().resize(480, 720, { fit: "cover" }).webp({ quality: 74, effort: 6 }).toFile(`${OUT}/${no}.webp`);
  await picture().resize(216, 324, { fit: "cover" }).sharpen({ sigma: 0.6 }).webp({ quality: 72, effort: 6 }).toFile(`${OUT}/s/${no}.webp`);
  done.push(no);
  console.log(`${file} → ${kb(`${OUT}/${no}.webp`)}, 작은 그림 ${kb(`${OUT}/s/${no}.webp`)}${FLIP.has(no) ? " (좌우 뒤집음)" : ""}${retouched ? " (손질한 그림)" : ""}`);
}
await sharp("docs/fortune/tarot/뒷면.svg", { density: 144 }).resize(354).webp({ quality: 82, effort: 6 }).toFile(`${OUT}/back.webp`);
console.log(`뒷면 → ${kb(`${OUT}/back.webp`)}`);
done.sort((a, b) => a - b);
writeFileSync("lib/fortune/tarotArt.json", `${JSON.stringify({ cards: done })}\n`);
console.log(`그림 ${done.length}장 / 22장${done.length < 22 ? ` · 아직 없는 번호: ${Array.from({ length: 22 }, (_, i) => i).filter((i) => !done.includes(i)).join(", ")}` : ""}`);
