#!/usr/bin/env node
// 공부 노트 HTML을 게시하기 전에 흔한 실수를 잡는다.
// 사용: node check_note.js path/to/index.html
const fs = require("fs");
const file = process.argv[2];
if (!file) { console.error("사용법: node check_note.js <html 파일>"); process.exit(2); }
const h = fs.readFileSync(file, "utf8");
const problems = [], notes = [];

// 1) 마지막 <script>의 JS 문법
const scripts = h.split("<script>");
const js = scripts[scripts.length - 1].split("</script>")[0];
try { new Function(js); } catch (e) { problems.push("JS 문법 오류: " + e.message); }

// 2) 툴팁 용어가 GLOSS에 모두 있는지
let gloss = {};
const gm = js.match(/const GLOSS = (\{[\s\S]*?\n\});/);
if (!gm) problems.push("GLOSS 객체를 찾지 못함");
else { try { gloss = eval("(" + gm[1] + ")"); } catch (e) { problems.push("GLOSS 파싱 실패: " + e.message); } }
const re = /<span class="t"(?: data-k="([^"]+)")?>([^<]+)<\/span>/g;
let m, used = 0; const missing = new Set();
while ((m = re.exec(h))) { used++; const k = m[1] || m[2].trim(); if (!gloss[k]) missing.add(k); }
if (missing.size) problems.push("GLOSS에 없는 툴팁 용어: " + [...missing].join(", "));
const nested = (h.match(/<span class="t">[^<]*<span/g) || []).length;
if (nested) problems.push("툴팁 span 안에 다른 태그가 있음: " + nested + "곳 (툴팁 글자는 순수 텍스트여야 함)");

// 3) 페이지 구조
const pages = [...h.matchAll(/<section class="page([^"]*)" id="([^"]+)"[^>]*data-group="([^"]+)"/g)]
  .map(x => ({ test: /\btest\b/.test(x[1]), id: x[2], group: x[3] }));
const ids = pages.map(p => p.id);
const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
if (dup.length) problems.push("중복된 페이지 id: " + [...new Set(dup)].join(", "));
const bad = ids.filter(x => !/^[A-Za-z0-9-]+$/.test(x));
if (bad.length) problems.push("id는 영문·숫자·하이픈만: " + bad.join(", "));
const reserved = ["settings", "sidebar", "customize", "upgrade", "downloads"];
const res = ids.filter(x => reserved.includes(x) || x.startsWith("comment-"));
if (res.length) problems.push("예약된 id 사용: " + res.join(", "));

// 4) 묶음마다 마지막 페이지가 대단원 평가인지 (시작·정리 묶음 제외)
const groups = [];
for (const p of pages) { let g = groups.find(x => x.name === p.group); if (!g) groups.push(g = { name: p.group, pages: [] }); g.pages.push(p); }
for (const g of groups) {
  const hasUnits = g.pages.some(p => !p.test) && g.pages.length > 1;
  if (hasUnits && !g.pages[g.pages.length - 1].test) notes.push(`"${g.name}" 묶음 끝에 대단원 평가(class="page test")가 없음`);
}

// 5) 문제 카드 점검 (주관식 + 객관식)
const Q_START = /<div class="q( [a-z]+)*"[^>]*>/;
const qs = h.match(/<div class="q( [a-z]+)*"[^>]*>[\s\S]*?(?=<div class="q( [a-z]+)*"[^>]*>|<\/section>)/g) || [];
let noSol = 0, noQt = 0, mcCount = 0; const mcBad = [];
for (const q of qs) {
  if (!/<details><summary>[^<]*(풀이|답)[^<]*<\/summary>/.test(q)) noSol++;
  if (!/class="qt"/.test(q)) noQt++;
  const head = q.match(Q_START)[0];
  if (/\bmc\b/.test(head)) {
    mcCount++;
    const label = (q.match(/class="qh">([^<]+)/) || [, "?"])[1];
    const ans = parseInt((head.match(/data-answer="(\d+)"/) || [])[1], 10);
    const ol = q.match(/<ol class="choices">([\s\S]*?)<\/ol>/);
    const n = ol ? (ol[1].match(/<li>/g) || []).length : 0;
    if (!ol) mcBad.push(label + ": <ol class=\"choices\"> 없음");
    else if (n < 2) mcBad.push(label + ": 보기가 2개 미만");
    else if (!(ans >= 1 && ans <= n)) mcBad.push(label + `: data-answer(${ans})가 보기 수(${n}) 밖`);
  }
}
if (noSol) problems.push(`풀이(또는 예시 답) 접기가 없는 문제: ${noSol}개`);
if (noQt) problems.push(`질문 문장(p.qt)이 없는 문제: ${noQt}개`);
mcBad.forEach(x => problems.push("객관식 형식 오류 — " + x));

// 5-2) 단원별: 그림이 있는지, 설명이 문제에 비해 너무 짧지 않은지
const strip = s => s.replace(/<figure[\s\S]*?<\/figure>/g, "").replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
const secs = [...h.matchAll(/<section class="page([^"]*)" id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)];
const noFig = [], thin = [];
for (const [, cls, id, body] of secs) {
  if (/\btest\b/.test(cls)) continue;
  const nq = (body.match(new RegExp(Q_START.source, "g")) || []).length;
  if (!nq) continue;                                   // 문제가 없는 안내·사전 페이지는 건너뜀
  if (!/<figure class="fig/.test(body)) noFig.push(id);
  // 문제 블록은 마지막 </details></div>에서 끝난다(풀이 접기가 문제 카드의 마지막 요소)
  const chars = strip(body.replace(/<div class="q( [a-z]+)*"[^>]*>[\s\S]*?<\/details><\/div>/g, " ")).length;
  if (chars / nq < 300) thin.push(`${id}(설명 ${chars}자 / 문제 ${nq}개)`);
}
if (noFig.length) notes.push("그림이 없는 단원: " + noFig.join(", "));
if (thin.length) notes.push("문제 수에 비해 설명이 짧은 단원(문제 1개당 300자 미만): " + thin.join(", "));
const figNoCap = (h.match(/<figure class="fig[^"]*">(?:(?!<\/figure>)[\s\S])*<\/figure>/g) || []).filter(f => !/<figcaption>/.test(f) || !/role="img"/.test(f)).length;
if (figNoCap) problems.push(`figcaption 또는 role="img"가 빠진 그림: ${figNoCap}개`);
const open = (h.match(/<details>/g) || []).length, close = (h.match(/<\/details>/g) || []).length;
if (open !== close) problems.push(`<details> 짝이 안 맞음: 여는 태그 ${open}, 닫는 태그 ${close}`);
const badQt = (h.match(/class="qt[^"]/g) || []).length;
if (badQt) problems.push(`따옴표가 빠진 class="qt: ${badQt}곳`);

// 6) 템플릿 자리표시자가 남았는지
const left = (h.match(/\{\{[^}]*\}\}/g) || []);
if (left.length) problems.push(`채우지 않은 {{자리표시자}}: ${left.length}개 (예: ${left[0]})`);

// 7) 외부 스크립트 버전 고정 (허용 CDN 외 스크립트가 있으면 경고)
for (const s of h.matchAll(/<script[^>]+src="([^"]+)"/g)) {
  if (!/^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net\/npm\/|unpkg\.com|cdn\.tailwindcss\.com|code\.jquery\.com)/.test(s[1])) problems.push("허용되지 않은 외부 스크립트: " + s[1]);
}

console.log(`페이지 ${pages.length} · 평가 ${pages.filter(p => p.test).length} · 문제 ${qs.length}(객관식 ${mcCount}) · 그림 ${(h.match(/<figure class="fig/g) || []).length} · 툴팁 ${used}회 / 용어 ${Object.keys(gloss).length}개 · ${(h.length / 1024).toFixed(0)}KB`);
// 사진·위젯: 묶음마다 직접 해보기와 실제 사진이 있는지
{
  const groups = {};
  const re = /<section class="page[^"]*"[^>]*data-group="([^"]+)"[\s\S]*?<\/section>/g; let m;
  while ((m = re.exec(h))) { const g = groups[m[1]] ||= { w: 0, p: 0 }; g.w += (m[0].match(/class="wg"/g) || []).length; g.p += (m[0].match(/data-i="/g) || []).length; }
  const names = Object.keys(groups).filter(g => /^[A-Z]\./.test(g));
  const noW = names.filter(g => !groups[g].w), noP = names.filter(g => !groups[g].p);
  if (noW.length) notes.push("직접 해보기(.wg)가 없는 묶음: " + noW.join(", "));
  if (noP.length) notes.push("실제 사진이 없는 묶음: " + noP.join(", "));
  const keys = [...new Set([...h.matchAll(/data-i="(\w+)"/g)].map(x => x[1]))];
  const im = h.match(/window\.IMG=(\{.*?\});window\.WHO/);
  if (keys.length && !im) problems.push("사진 키는 있는데 window.IMG가 없음: embed()를 실행하세요");
  else if (im) { const miss = keys.filter(k => !im[1].includes('"' + k + '":')); if (miss.length) problems.push("IMG에 없는 사진 키: " + miss.join(", ")); }
}
if (/class="q calc/.test(h) && !h.includes("window.NoteCalc")) problems.push("계산 문제가 있는데 공학 계산기가 없음: embed() 또는 add_calculator()를 쓰세요");
{ const bare = (h.match(/<h2>그림 따라 읽기<\/h2>/g) || []).length - (h.match(/class="sbs-t"><h2>그림 따라 읽기<\/h2>/g) || []).length;
  if (bare > 0) notes.push(`그림과 나란히 배치되지 않은 "그림 따라 읽기": ${bare}곳 (side_by_side()를 쓰세요)`); }
if (h.includes("toc-closed") || !h.includes("TOC_EDGE") || !h.includes("glDraw") || !h.includes("setBtn") || !h.includes("window.NoteQ")) problems.push("목차·용어 서랍이나 설정 버튼이 없음: 최신 template.html로 다시 만드세요");
// 번호 순서: 페이지 안 문제 번호와 그림 속 ①②③이 보이는 순서대로인지 본다
for (const m of h.matchAll(/<section class="page[^"]*" id="([^"]+)"[\s\S]*?<\/section>/g)) {
  const labels = [...m[0].matchAll(/class="qh">([\s\S]*?)<\//g)].map(x => x[1].replace(/<[^>]+>/g, ""));
  const nums = labels.map(l => (l.match(/-(\d+)/) || [])[1]).filter(Boolean).map(Number);
  const pre = new Set(labels.map(l => (l.match(/(\S+)-\d+/) || [])[1]).filter(Boolean));
  if (nums.some((n, i) => n !== i + 1)) problems.push(`문제 번호 순서가 틀림: ${m[1]} [${nums.join(", ")}]`);
  if (pre.size > 1) problems.push(`한 페이지에 문제 번호 머리말이 섞임: ${m[1]} [${[...pre].join(", ")}]`);
  for (const sv of m[0].matchAll(/<svg[\s\S]*?<\/svg>/g)) {
    const c = [...sv[0].matchAll(/<text[^>]*?\bx="([\d.]+)"[^>]*?\by="([\d.]+)"[^>]*>\s*([①-⑳])/g)].map(x => ({ x: +x[1], y: +x[2], n: x[3].codePointAt(0) - 0x245f }));
    c.sort((a, b) => a.y - b.y || a.x - b.x);
    if (c.some((v, i) => i && v.n < c[i - 1].n)) problems.push(`그림 번호가 읽는 순서와 다름: ${m[1]} [${c.map(v => v.n).join(", ")}]`);
  }
}
if (/class="grid2"[^\n]{0,160}<img/.test(h)) problems.push("사진 위젯을 좌우로 나눔: imgStage로 사진 → 설명 → 가로 버튼 순서로 쌓으세요");
if (!h.includes("window.NoteNotes")) problems.push("필기 도구가 없음: embed() 또는 add_notes()를 쓰세요");
notes.forEach(n => console.log("참고: " + n));
if (problems.length) { problems.forEach(p => console.log("문제: " + p)); process.exit(1); }
console.log("통과");
