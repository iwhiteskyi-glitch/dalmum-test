# 타로 카드 이름에 나오는 글자만 담은 고운바탕(굵게) 글꼴을 만들어요. 카드 이름을 바꾸면 다시 돌려요.
# 준비: pip install fonttools, 구글 폰트에서 받은 GowunBatang-Bold.ttf
# 실행(저장소 맨 위에서): python -X utf8 scripts/fortune/tarot-font.py <GowunBatang-Bold.ttf>
import io
import json
import os
import sys

from fontTools import subset

OUT = "components/fortune/fonts/GowunBatang-cards.woff"
cards = json.load(io.open("lib/fortune/tarot.json", encoding="utf-8"))["cards"]
text = "0123456789 " + "".join(c["name"] for c in cards)

options = subset.Options()
options.flavor = "woff"
options.layout_features = ["kern"]
options.name_IDs = ["*"]  # 저작권·라이선스 표시를 글꼴 안에 남겨요(OFL)
options.name_languages = ["*"]
options.hinting = False
options.notdef_outline = True

font = subset.load_font(sys.argv[1], options)
subsetter = subset.Subsetter(options)
subsetter.populate(text=text)
subsetter.subset(font)
subset.save_font(font, OUT, options)
print(f"{len(set(text))}글자, {os.path.getsize(OUT):,}바이트 → {OUT}")
