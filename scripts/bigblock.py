"""대단원 핵심 질문(첫 쪽 맨 위, '먼저 혼자 고민' 답 칸)과 대단원 정리(마지막 쪽 끝: 처음 쓴 답, 흐름 정리, 대단원 꺼내기)를 노트 HTML에 끼운다.

노트 build.py에서 embed() 뒤, 파일을 쓰기 직전에:
    sys.path.insert(0, <스킬 경로>/scripts)
    import bigblock, bigblocks            # bigblocks = 노트 src/의 내용 모듈
    html = bigblock.apply(html, note="econ", blocks=bigblocks.BLOCKS)

bigblocks.BLOCKS 형식 (대단원 하나 = 원소 하나, 노트 안 순서대로):
    {"page": "e1-test",            # 그 대단원의 마지막 쪽(평가) id. 정리는 이 쪽 맨 끝에 붙는다
     "q": "대단원 핵심 질문 한 문장",  # 대단원 첫 쪽 맨 위에도 같은 문장이 붙는다
     "summary": ["정리 문장", ...],   # 3~6개, 대단원 전체 흐름
     "recalls": [{"q": "꺼내기 질문", "a": "예시 답(2~5문장)"}, ...]}   # 3~4개
답 칸은 localStorage에 저장(키에 note와 page가 들어감). 제목은 그 쪽의 data-group에서 가져온다.
"""
import html as H, json, os, re

PORT = 8737
HERE = os.path.dirname(os.path.abspath(__file__))


def _e(s):
    return H.escape(s, quote=True)


def _rich(s):
    # 내용 모듈 문장은 <b>, <span class="t"> 정도의 마크업을 허용한다(작성자 = 우리)
    return s


def _plain(s):
    return H.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def _sections(html):
    return [(m.start(), m.group(1), H.unescape(m.group(2)))
            for m in re.finditer(r'<section class="page[^"]*" id="([^"]+)" data-group="([^"]+)"', html)]


def apply(html, note, blocks, **_ignored):
    secs = _sections(html)
    group_of = {pid: g for _, pid, g in secs}
    first_of = {}
    for _, pid, g in secs:
        first_of.setdefault(g, pid)
    for i, b in enumerate(blocks):
        page = b["page"]
        assert page in group_of, f"bigblock: 쪽 id 없음 {page}"
        group = group_of[page]
        bid = f"{note}-{page}"
        first = first_of[group]
        n = len(b["recalls"])
        assert 2 <= n <= 5 and b["q"] and b["summary"], f"bigblock: 내용 부족 {page}"
        # 1) 대단원 첫 쪽 맨 위: 핵심 질문
        top = (f'<div class="bigq" data-block="{bid}"><div class="bigq-h">대단원 핵심 질문 · {_e(group)}</div>'
               f'<p class="bigq-t">{_rich(b["q"])}</p>'
               f'<p class="bigq-s"><b>읽기 전에 먼저 혼자 고민해 보세요.</b> 지금 아는 만큼만 적으면 됩니다. 대단원을 다 읽은 뒤 마지막 쪽 <b>대단원 정리</b>에서 이 답과 비교합니다.</p>'
               f'<textarea class="bigq-pre-in" data-k="{bid}:pre" rows="4" placeholder="먼저 내 생각 적기 (이 브라우저에 자동 저장)"></textarea></div>')
        m = re.search(r'<section class="page[^"]*" id="%s"[^>]*>' % re.escape(first), html)
        head_end = m.end()
        lead = re.compile(r'<p class="lead">.*?</p>', re.S).search(html, head_end)
        nxt = html.find("</section>", head_end)
        pos = lead.end() if lead and lead.start() < nxt else (re.compile(r'</h1>').search(html, head_end).end())
        html = html[:pos] + "\n" + top + html[pos:]
        # 2) 대단원 마지막 쪽 맨 끝: 대단원 정리 + 꺼내기 + 블럭 완료
        rec = "".join(
            f'<div class="bigrec"><p class="bigrec-h">대단원 꺼내기 {k+1}</p><p class="bigrec-t">{_rich(r["q"])}</p>'
            f'<textarea data-k="{bid}:{k}" rows="3" placeholder="책을 덮고 내 말로 적어 보세요 (이 브라우저에만 저장)"></textarea>'
            f'<details><summary>예시 답</summary><p>{_rich(r["a"])}</p></details></div>'
            for k, r in enumerate(b["recalls"]))
        summ = "".join(f"<li>{_rich(s)}</li>" for s in b["summary"])
        end = (f'<div class="bigend" data-block="{bid}"><h2>대단원 정리 · {_e(group)}</h2>'
               f'<div class="bigq again"><div class="bigq-h">처음에 던진 대단원 핵심 질문</div><p class="bigq-t">{_rich(b["q"])}</p>'
               f'<div class="bigq-pre"><span>처음에 쓴 내 답</span><p class="bigq-pre-out" data-k="{bid}:pre"></p></div></div>'
               f'<h3>흐름 한 번에 보기</h3><ol class="bigsum">{summ}</ol>'
               f'<h3>대단원 꺼내기 (책 덮고)</h3>{rec}'
               '</div>')
        m = re.search(r'<section class="page[^"]*" id="%s"[^>]*>' % re.escape(page), html)
        close = html.find("</section>", m.end())
        html = html[:close] + end + "\n" + html[close:]
    # 소단원(쪽) 핵심 질문 상자는 '이 쪽에서 볼 것' 안내로 낮춘다. 먼저 혼자 고민할 질문은 대단원 첫머리 하나뿐.
    html = re.sub(r'<div class="box kq">((?:(?!</div>).)*?)<b>핵심 질문</b>', r'<div class="box kq kq-sub">\1<b>이 쪽에서 볼 것</b>', html, flags=re.S)
    css = open(os.path.join(HERE, "bigblock.css"), encoding="utf-8").read()
    js = open(os.path.join(HERE, "bigblock.js"), encoding="utf-8").read()
    # 노트 HTML에 </head>가 없을 수 있어서 스타일과 스크립트를 함께 템플릿 본 스크립트(마지막) 바로 앞에 둔다.
    # 검사 도구가 마지막 스크립트에서 GLOSS를 읽으므로 마지막 자리는 비워 둔다.
    i = html.rfind("<script")
    html = html[:i] + f"<style>{css}</style>\n<script>{js}</script>\n" + html[i:]
    return html
