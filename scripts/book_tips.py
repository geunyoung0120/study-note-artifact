"""책·글 제목 툴팁: 본문의 『책』·「글」 제목에 마우스를 대면 어떤 책인지 뜨게 한다(용어 툴팁과 같은 GLOSS 방식).

    import book_tips
    html = book_tips.apply(html, BOOKS)      # embed() 뒤에
BOOKS = {"테아이테토스": "플라톤의 대화편(기원전 369년경 이후). ...", ...}  # 키는 괄호 안 제목 그대로
- 본문 글자(스크립트·스타일·SVG·태그 속성 밖)의 『제목』/「제목」 중 BOOKS에 있는 것을 <span class="t" data-k="『제목』">로 감싼다.
- GLOSS에 "『제목』"/"「제목」" 키로 뜻을 더하므로 오른쪽 용어 서랍에도 그 쪽에 나온 책이 함께 나온다.
- 이미 .t 안에 있는 제목은 그대로 둔다. missing(html, BOOKS)로 설명이 없는 제목 목록을 본다.
"""
import json, re

_SPLIT = re.compile(r'(<script.*?</script>|<style.*?</style>|<svg.*?</svg>|<[^>]+>)', re.S)
_TITLE = re.compile(r'([『「])([^』」<>]{1,60})([』」])')


def _texts(html):
    depth = 0
    for part in _SPLIT.split(html):
        if part.startswith("<"):
            if re.match(r'<span[^>]*class="t[" ]', part):
                depth += 1
            elif depth and part.startswith("</span"):
                depth -= 1
            yield part, False
        else:
            yield part, depth == 0


def missing(html, books):
    found = set()
    for part, ok in _texts(html):
        if not part.startswith("<"):
            found |= {m.group(2) for m in _TITLE.finditer(part)}
    return sorted(found - set(books))


def apply(html, books):
    if not books:
        return html
    def wrap(m):
        a, t, b = m.groups()
        if t not in books:
            return m.group(0)
        return f'<span class="t" data-k="{a}{t}{b}">{a}{t}{b}</span>'
    out = [part if (part.startswith("<") or not ok) else _TITLE.sub(wrap, part) for part, ok in _texts(html)]
    html = "".join(out)
    used = {k for k in re.findall(r'data-k="([『「][^"]+)"', html)}
    entries = {k: books[k[1:-1]] for k in sorted(used)}
    add = "".join(f"\n {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}," for k, v in entries.items())
    return re.sub(r"const GLOSS = \{", lambda _: "const GLOSS = {" + add, html, count=1)
