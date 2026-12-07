  /* 객관식: <div class="q mc" data-answer="2"> … <ol class="choices"><li>보기</li>…</ol> */
  function buildMC(page,q,i,qtext){
    const ol=q.querySelector("ol.choices"); if(!ol) return;
    const ans=parseInt(q.dataset.answer,10);
    const key=NS+"mc:"+page.id+":"+i;
    const wrap=document.createElement("div"); wrap.className="mc-choices"; wrap.setAttribute("role","group"); wrap.setAttribute("aria-label","보기");
    const fb=document.createElement("p"); fb.className="mc-fb"; fb.setAttribute("aria-live","polite");
    const btns=[...ol.querySelectorAll(":scope > li")].map((li,k)=>{
      const b=document.createElement("button"); b.type="button"; b.className="mc-opt"; b.setAttribute("aria-pressed","false");
      const n=document.createElement("span"); n.className="mc-n"; n.textContent=String(k+1);
      const t=document.createElement("span"); t.innerHTML=li.innerHTML;
      b.append(n,t); b.addEventListener("click",()=>choose(k+1,true)); wrap.appendChild(b); return b;
    });
    function choose(n,save){
      btns.forEach((b,k)=>{ b.classList.toggle("right",k+1===ans); b.classList.toggle("wrong",k+1===n&&n!==ans); b.setAttribute("aria-pressed",String(k+1===n)); });
      fb.textContent = n===ans ? "정답입니다." : `오답입니다. 정답은 ${ans}번입니다. 풀이를 펼쳐 이유를 확인하세요.`;
      fb.className="mc-fb "+(n===ans?"ok":"no");
      if(save){ store.set(key,String(n)); setMark(page,q,i,n===ans?"ok":"no"); updateScore(page); }
    }
    function reset(){ btns.forEach(b=>{ b.classList.remove("right","wrong"); b.setAttribute("aria-pressed","false"); }); fb.textContent=""; fb.className="mc-fb"; store.del(key); setMark(page,q,i,null); updateScore(page); }
    ol.replaceWith(wrap); wrap.after(fb);
    const row=document.createElement("div"); row.className="ans-row";
    const askb=document.createElement("button"); askb.type="button"; askb.className="needs-claude"; askb.textContent="질문하기";
    askb.addEventListener("click",()=>{ document.dispatchEvent(new CustomEvent("ask-claude",{detail:{prefill:"문제: "+qtext+"\n보기: "+btns.map((b,k)=>(k+1)+") "+b.lastChild.textContent).join(" / ")+"\n내 생각: "}})); });
    const again=document.createElement("button"); again.type="button"; again.textContent="다시 풀기"; again.addEventListener("click",reset);
    const sp=document.createElement("span"); sp.className="sp";
    const ok=document.createElement("button"); ok.type="button"; ok.className="mk ok"; ok.textContent="맞음"; ok.setAttribute("aria-pressed","false");
    const no=document.createElement("button"); no.type="button"; no.className="mk no"; no.textContent="틀림"; no.setAttribute("aria-pressed","false");
    ok.addEventListener("click",()=>{ setMark(page,q,i, q.classList.contains("marked-ok")?null:"ok"); updateScore(page); });
    no.addEventListener("click",()=>{ setMark(page,q,i, q.classList.contains("marked-no")?null:"no"); updateScore(page); });
    row.append(askb,again,sp,ok,no); fb.after(row);
    const m=store.get(NS+"mark:"+page.id+":"+i); if(m==="ok"||m==="no") setMark(page,q,i,m);
    const saved=parseInt(store.get(key),10); if(saved) choose(saved,false);
  }
