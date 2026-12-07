"""노트 HTML에 그림 CSS와 객관식 지원을 넣는다. 사용: python3 apply_features.py <html>"""
import sys, os
D = os.path.dirname(os.path.abspath(__file__))
p = sys.argv[1]
h = open(p).read()
css = open(os.path.join(D, "figmc.css")).read()
mc = open(os.path.join(D, "mc.js")).read()

if "/* ---- 객관식 문제 ---- */" not in h:
    h = h.replace("</style>", css + "</style>", 1)

anchor = '  document.querySelectorAll("section.page").forEach(page=>{\n    page.querySelectorAll(".q").forEach((q,i)=>{'
assert h.count(anchor) == 1, "답 입력 칸 코드 위치를 찾지 못함"
if "function buildMC(" not in h:
    h = h.replace(anchor, mc + anchor, 1)

hook = 'const qtext=((qh?qh.textContent+" ":"")+(qt?qt.textContent:"")).trim();'
assert h.count(hook) == 1, "qtext 줄을 찾지 못함"
early = hook + '\n      if(q.classList.contains("mc")){ buildMC(page,q,i,qtext); return; }'
if early not in h:
    h = h.replace(hook, early, 1)

open(p, "w").write(h)
print("ok", p)
