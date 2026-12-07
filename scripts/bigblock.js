/* 대단원 핵심 질문의 먼저 쓴 답과 대단원 꺼내기 답을 이 브라우저에 저장하고, 대단원 정리에 처음 쓴 답을 다시 띄운다. */
{
  const NS = "bigblock:" + location.pathname + ":";
  const get = k => { try { return localStorage.getItem(NS + k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(NS + k, v); } catch (e) {} };
  document.querySelectorAll(".bigq-pre-out").forEach(p => { p.textContent = get("ans:" + p.dataset.k) || ""; });
  document.querySelectorAll(".bigrec textarea, .bigq-pre-in").forEach(t => {
    const k = "ans:" + t.dataset.k; t.value = get(k) || "";
    t.addEventListener("input", () => {
      set(k, t.value);
      document.querySelectorAll('.bigq-pre-out[data-k="' + t.dataset.k + '"]').forEach(p => { p.textContent = t.value; });
    });
  });
}
