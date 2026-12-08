"""본문 문단을 이야기체로 바꾸고 소단원 사이 이음 문단을 넣는다(소스 파일을 직접 고치지 않는 덧씌우기).

노트 src/story*.py마다 STORY = [ ... ] 목록을 둔다. 항목은 셋 중 하나.
  ("p", 쪽id, 원래 문단 앞부분, 새 문단 안쪽 HTML)  원래 문단은 소스에 쓰인 그대로의 '<p>' 바로 뒤 앞부분(20자 이상, 그 쪽 안에서 하나만 맞아야 함)
  ("start", 쪽id, 이음 문단 안쪽 HTML)  목표 상자(.goal) 바로 뒤에 <p class="bridge">
  ("end", 쪽id, 이음 문단 안쪽 HTML)    한 줄 정리(.gotit) 바로 앞에 <p class="bridge">
빌드는 chip_names()보다 먼저 apply_all(html_or_pages, HERE)를 부른다. 맞는 곳이 없으면 오류를 낸다.
"""
import glob, importlib.util, os, re

BRIDGE_CSS = ".bridge{border-left:3px solid var(--accent);padding:.15em 0 .15em .9em;margin:1.1em 0 1.3em;color:var(--ink)}"


def load(src_dir):
    out = []
    only = os.environ.get("STORY_ONLY")  # 여러 사람이 나눠 쓸 때 자기 파일만 시험: STORY_ONLY=story_k1.py
    for f in sorted(glob.glob(os.path.join(src_dir, "story*.py"))):
        if only and os.path.basename(f) not in only.split(","): continue
        spec = importlib.util.spec_from_file_location(os.path.basename(f)[:-3], f)
        m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        out += [(os.path.basename(f),) + tuple(e) for e in getattr(m, "STORY", [])]
    return out


def _sec(h, pid):
    m = re.search(r'<section class="page[^"]*" id="%s"' % re.escape(pid), h)
    if not m: return None
    e = h.find("<section", m.end())
    return m.start(), (len(h) if e < 0 else e)


def apply(h, edits, used):
    for i, e in enumerate(edits):
        src, kind, pid = e[0], e[1], e[2]
        r = _sec(h, pid)
        if not r: continue
        a, b = r; s = h[a:b]
        if kind == "p":
            pre, new = e[3], e[4]
            hits = [m for m in re.finditer(r'<p>', s) if s.startswith(pre, m.end())]
            if len(hits) != 1: raise SystemExit(f"[story] {src} {pid}: 문단 앞부분이 {len(hits)}곳에 맞음: {pre[:40]}")
            st = hits[0].end(); en = s.index("</p>", st)
            s = s[:st] + new + s[en:]
        elif kind in ("start", "end"):
            br = f'<p class="bridge">{e[3]}</p>'
            if kind == "start":
                # 본문이 시작되기 전(첫 <h2> 앞)의 목표 상자·핵심 질문 상자 가운데 마지막 것 뒤, 없으면 도입문 뒤
                h2 = s.find("<h2"); h2 = len(s) if h2 < 0 else h2
                k = s.index("</p>", s.find('<p class="lead"')) + 4
                for tag in ('<div class="goal"', '<div class="box kq"'):
                    g = s.find(tag)
                    if 0 <= g < h2: k = max(k, s.index("</div>", g) + 6)
            else:
                # 마지막 한 줄 정리 앞, 없으면 첫 문제 앞
                k = s.rfind('<p class="gotit"')
                if k < 0: k = s.find('<div class="q')
                if k < 0: raise SystemExit(f"[story] {src} {pid}: end 자리를 못 찾음")
            s = s[:k] + br + s[k:]
        else:
            raise SystemExit(f"[story] {src}: 모르는 종류 {kind}")
        h = h[:a] + s + h[b:]
        used.add(i)
    return h


def apply_all(pages, src_dir):
    """pages: 문자열 하나 또는 쪽 문자열 목록. 같은 형태로 돌려준다."""
    edits = load(src_dir); used = set()
    if isinstance(pages, str): out = apply(pages, edits, used)
    else: out = [apply(p, edits, used) for p in pages]
    miss = [edits[i] for i in range(len(edits)) if i not in used]
    if miss: raise SystemExit(f"[story] 쪽을 못 찾은 항목 {len(miss)}개: " + ", ".join(f"{m[0]}:{m[2]}" for m in miss[:8]))
    return out
