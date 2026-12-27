"""타로 그림 손질: 다시 그리지 않고 어색한 곳만 고쳐요. 원본(그림원본)은 그대로 두고, 고친 그림을 그림손질 폴더에 만들어요.

  21 세계   등을 보이는 네 사람의 등에 달린 붉은 고름을 지워요(고름은 앞길을 여미는 끈이라 등에는 없어요)
  5 교황    왼쪽 아이의 상투를 없애요(상투는 혼인한 남자의 머리예요)
  19 태양   아이의 상투를 없애요(위와 같음)
  2 여사제  초저녁의 초승달을 새벽에 뜨는 그믐달로 뒤집어요(정화수는 이른 새벽에 긷는 물)

실행: python -X utf8 scripts/fortune/tarot-retouch.py   (numpy, opencv-python 필요)
다음: node scripts/fortune/tarot-art.mjs   (그림손질에 있는 번호는 그 그림을 써요)
"""
import os
import cv2
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs", "fortune", "tarot")
SRC, OUT = os.path.join(ROOT, "그림원본"), os.path.join(ROOT, "그림손질")
rng = np.random.default_rng(20261227)


def load(no):
    data = np.fromfile(os.path.join(SRC, f"{no}.png"), np.uint8)  # 한글 경로라 imread 대신
    return cv2.cvtColor(cv2.imdecode(data, cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB).astype(np.float32)


def save(no, img):
    os.makedirs(OUT, exist_ok=True)
    ok, data = cv2.imencode(".png", cv2.cvtColor(np.clip(img, 0, 255).round().astype(np.uint8), cv2.COLOR_RGB2BGR))
    data.tofile(os.path.join(OUT, f"{no}.png"))


def curve(pts, n=16):
    """점들을 부드럽게 잇는 곡선(캣멀-롬)"""
    p = np.array(pts, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return np.vstack([out, p[-2]])


def draw(shape, pts, width=None, soft=0.8):
    """다각형(width 없음) 또는 선을 네 배로 크게 그렸다가 줄인 부드러운 가림판(0~1)"""
    k = 4
    big = np.zeros((shape[0] * k, shape[1] * k), np.uint8)
    q = [np.round(np.asarray(pts, float) * k).astype(np.int32)]
    if width is None:
        cv2.fillPoly(big, q, 255)
    else:
        cv2.polylines(big, q, False, 255, max(1, round(width * k)), cv2.LINE_AA)
    return cv2.GaussianBlur(cv2.resize(big, shape[1::-1], interpolation=cv2.INTER_AREA).astype(np.float32) / 255, (0, 0), soft)


def fill(img, alpha, patch, box, tol=17, tile=22, tries=900):
    """alpha가 있는 자리를 box 안의 같은 색 민무늬 조각들로 메워요. patch: 바탕색을 재는 깨끗한 자리(x0, y0, x1, y1)"""
    lab = cv2.cvtColor(img / 255, cv2.COLOR_RGB2LAB)
    x0, y0, x1, y1 = patch
    base = np.median(lab[y0:y1, x0:x1].reshape(-1, 3), axis=0)
    plain = np.linalg.norm(lab - base, axis=2) < tol
    source = np.zeros_like(plain)
    source[box[1]:box[3], box[0]:box[2]] = plain[box[1]:box[3], box[0]:box[2]]
    want = alpha > 0.004
    source &= ~want
    room = cv2.erode(source.astype(np.uint8), np.ones((tile, tile), np.uint8), anchor=(0, 0), borderValue=0)
    ys, xs = np.nonzero(room)
    assert len(ys) > 50, "가져올 민무늬 자리가 모자라요"
    ramp = np.minimum(np.arange(tile) + 1, tile - np.arange(tile)).astype(np.float32)
    weight = np.minimum.outer(ramp, ramp)[..., None] ** 1.5
    total, amount = np.zeros_like(img), np.zeros(img.shape[:2] + (1,), np.float32)
    known = plain & ~want
    wy, wx = np.nonzero(want)
    for y in range(max(0, wy.min() - tile // 2), min(wy.max() + 1, img.shape[0] - tile + 1) + 1, tile // 2):
        for x in range(max(0, wx.min() - tile // 2), min(wx.max() + 1, img.shape[1] - tile + 1) + 1, tile // 2):
            y, x = min(y, img.shape[0] - tile), min(x, img.shape[1] - tile)
            area = (slice(y, y + tile), slice(x, x + tile))
            if not want[area].any():
                continue
            now = np.where(amount[area] > 0, total[area] / np.maximum(amount[area], 1e-6), img[area])
            mask = (known[area] | (amount[area][..., 0] > 0))[..., None]
            pick = rng.integers(0, len(ys), min(tries, len(ys)))
            best = min(pick, key=lambda i: float((((img[ys[i]:ys[i] + tile, xs[i]:xs[i] + tile] - now) * mask) ** 2).sum()))
            total[area] += img[ys[best]:ys[best] + tile, xs[best]:xs[best] + tile] * weight
            amount[area] += weight
    a = alpha[..., None]
    return img * (1 - a) + np.where(amount > 0, total / np.maximum(amount, 1e-6), img) * a


def ink(img, pts, width, tone=(35, 30, 29)):
    """먹선 잇기"""
    grain = cv2.GaussianBlur(rng.normal(0, 14, img.shape[:2]).astype(np.float32), (0, 0), 1.1)[..., None]
    a = draw(img.shape[:2], pts, width, 0.7)[..., None]
    return img * (1 - a) + (np.array(tone, np.float32) + grain) * a


def above(line, top):
    """선 위쪽을 두르는 다각형"""
    return np.vstack([line, [line[-1][0], top], [line[0][0], top]])


def world():
    img = load(21)
    h = img.shape[:2]
    jobs = [
        # 리본 자리, 저고리 끝선(이어 그림), 저고리의 가로 주름, 저고리 색을 잴 곳·가져올 곳, 치마 색을 잴 곳·가져올 곳
        ([(246, 969), (257, 979), (252, 1000), (248, 1017), (223, 1054), (200, 1097), (187, 1147), (139, 1135), (149, 1096), (122, 1073), (162, 1044), (197, 1018), (234, 989), (235, 977)],
         [(222, 990.5), (232, 994.5), (246, 1002), (260, 1008)], None, (225, 960, 240, 975), (160, 930, 330, 1010), (215, 1080, 245, 1120), (70, 1000, 330, 1260)),
        ([(505, 1011), (519, 1021), (519, 1034), (525, 1100), (531, 1150), (526, 1220), (471, 1221), (478, 1179), (445, 1172), (468, 1100), (483, 1050), (487, 1036), (489, 1021)],
         [(478, 1045), (490, 1046.6), (501, 1046.6), (512, 1044.6), (524, 1043.2)], [(484, 1022), (493, 1024.2), (505, 1025), (517, 1023.6), (526, 1021)], (480, 1000, 500, 1012), (380, 960, 640, 1045), (400, 1160, 440, 1200), (250, 1050, 700, 1340)),
        ([(759, 962), (772, 972), (770, 984), (779, 1050), (791, 1103), (812, 1149), (765, 1166), (750, 1120), (746, 1086), (744, 1131), (701, 1125), (733, 1033), (747, 984), (746, 972)],
         [(740, 994.4), (750, 995), (760, 995.4), (770, 994), (780, 990.6)], [(745, 977.6), (753, 977), (760, 975.4), (767, 973), (775, 969.6)], (745, 950, 765, 960), (650, 920, 900, 992), (800, 1080, 830, 1110), (640, 1010, 960, 1260)),
        ([(75, 821), (86, 834), (83, 850), (53, 886), (22, 936), (0, 921), (0, 901), (45, 856), (66, 842), (66, 834)],
         [(56, 847), (66, 844.4), (74, 845.6), (81, 850), (88, 856)], None, (62, 805, 72, 818), (0, 790, 200, 880), (25, 935, 45, 955), (0, 850, 200, 1060)),
    ]
    for ribbon, hem, fold, top_patch, top_box, skirt_patch, skirt_box in jobs:
        spot = draw(h, ribbon)
        line = curve(hem)
        upper = draw(h, above(line, line[:, 1].min() - 60), None, 0.6)
        img = fill(img, spot * (1 - upper), skirt_patch, skirt_box)
        img = fill(img, spot * upper, top_patch, top_box, tile=14)
        if fold:
            img = ink(img, curve(fold), 3.4)
        img = ink(img, line, 6.2)
    return img


def bun(no, knot, head, back_patch, back_box, hair_patch, hair_box):
    """상투 지우기: 머리 윤곽선(head) 바깥은 배경으로, 안쪽은 머리카락으로"""
    img = load(no)
    h = img.shape[:2]
    spot = draw(h, knot)
    line = curve(head)
    outside = draw(h, np.vstack([line, back_box[1]]), None, 0.7)
    img = fill(img, spot * (1 - outside), hair_patch, hair_box, tol=24, tile=9)
    return fill(img, spot * outside, back_patch, back_box[0], tile=20)


def moon():
    img = load(2)
    for x0, y0, x1, y1 in [(440, 20, 622, 198), (452, 1053, 582, 1137)]:
        a = np.zeros(img.shape[:2], np.float32)
        a[y0 + 4:y1 - 4, x0 + 4:x1 - 4] = 1
        a = cv2.GaussianBlur(a, (0, 0), 2)[y0:y1, x0:x1, None]
        area = img[y0:y1, x0:x1]
        img[y0:y1, x0:x1] = area * (1 - a) + area[:, ::-1] * a
    return img


if __name__ == "__main__":
    save(21, world())
    save(2, moon())
    # 상투를 두르는 다각형, 새 머리 윤곽선(왼쪽에서 오른쪽), 배경 색을 잴 곳·(가져올 곳, 바깥쪽 모서리들), 머리카락 색을 잴 곳·가져올 곳
    save(5, bun(5, [(146, 914), (138, 900), (138, 880), (148, 866), (164, 859), (184, 859), (198, 866), (207, 879), (212, 893), (209, 912), (197, 926), (175, 932), (154, 922)],
                [(140, 921), (148.5, 909), (160, 898.5), (175, 889.5), (191, 884), (207, 881), (216, 879.4)], (112, 850, 136, 880), ((40, 700, 240, 940), [(216, 840), (120, 840), (120, 921)]), (150, 940, 200, 965), (130, 880, 280, 1060)))
    save(19, bun(19, [(369, 794), (350, 788), (338, 769), (338, 746), (347, 730), (365, 721), (386, 721), (401, 729), (410, 746), (405, 758), (380, 782)],
                 [(362, 813), (366.5, 799), (374, 783), (384, 768.5), (396, 756), (409, 745.6), (420, 738.6)], (330, 700, 350, 720), ((240, 640, 400, 880), [(420, 700), (320, 700), (320, 813)]), (370, 800, 385, 830), (365, 720, 480, 900)))
    print("손질 끝")
