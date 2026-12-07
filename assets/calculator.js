/* 공부 노트 공학 계산기. 외부 라이브러리와 eval 없이 직접 파싱한다. window.NoteCalc.evaluate로 시험할 수 있다. */
(function(){
const FN={sin:1,cos:1,tan:1,asin:1,acos:1,atan:1,sinh:1,cosh:1,tanh:1,ln:1,log:1,sqrt:1,cbrt:1,abs:1,exp:1};
function clean(x){if(!isFinite(x))return x;if(x===0)return 0;const r=Number(x.toPrecision(12));return Object.is(r,-0)?0:r}
function tokenize(s){const t=[];let i=0;s=s.replace(/,/g,'').replace(/[×✕]/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-').replace(/π/g,' pi ').replace(/√/g,' sqrt');
while(i<s.length){const c=s[i];if(/\s/.test(c)){i++;continue}
const n=s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i);if(n){t.push({k:'n',v:parseFloat(n[0])});i+=n[0].length;continue}
const w=s.slice(i).match(/^[A-Za-z]+/);if(w){t.push({k:'w',v:w[0]});i+=w[0].length;continue}
if('+-*/^()!%'.includes(c)){t.push({k:c});i++;continue}throw new Error('이해할 수 없는 글자: '+c)}return t}
function evaluate(src,opt={}){const deg=opt.deg!==false,ans=opt.ans||0,t=tokenize(src);let p=0;const peek=()=>t[p],eat=k=>{if(peek()&&peek().k===k){p++;return true}return false};
const toR=x=>deg?x*Math.PI/180:x,fromR=x=>deg?x*180/Math.PI:x;
const fact=x=>{if(x<0||!Number.isInteger(x))throw new Error('n!은 0 이상의 정수만 됩니다');if(x>170)return Infinity;let r=1;for(let i=2;i<=x;i++)r*=i;return r};
const call=(f,x)=>{switch(f){case'sin':return clean(Math.sin(toR(x)));case'cos':return clean(Math.cos(toR(x)));case'tan':{if(deg&&Math.abs(x%180)===90)throw new Error('tan 90°는 정의되지 않습니다');return clean(Math.tan(toR(x)))}case'asin':case'acos':if(Math.abs(x)>1)throw new Error(f+'의 입력은 -1~1입니다');return fromR(Math[f](x));case'atan':return fromR(Math.atan(x));case'sinh':case'cosh':case'tanh':case'cbrt':case'abs':case'exp':return Math[f](x);case'ln':if(x<=0)throw new Error('ln의 입력은 양수입니다');return Math.log(x);case'log':if(x<=0)throw new Error('log의 입력은 양수입니다');return Math.log10(x);case'sqrt':if(x<0)throw new Error('음수의 제곱근은 실수가 아닙니다');return Math.sqrt(x)}};
function expr(){let v=term();for(;;){if(eat('+'))v+=term();else if(eat('-'))v-=term();else return v}}
function term(){let v=unary();for(;;){if(eat('*'))v*=unary();else if(eat('/')){const d=unary();if(d===0)throw new Error('0으로 나눌 수 없습니다');v/=d}else if(peek()&&(peek().k==='('||peek().k==='w'||peek().k==='n'))v*=unary();else return v}}
function unary(){if(eat('-'))return -unary();if(eat('+'))return unary();return power()}
function power(){const b=postfix();if(eat('^'))return Math.pow(b,unary());return b}
function postfix(){let v=primary();for(;;){if(eat('!'))v=fact(v);else if(eat('%'))v/=100;else return v}}
function primary(){const a=peek();if(!a)throw new Error('식이 끝나지 않았습니다');if(a.k==='n'){p++;return a.v}if(a.k==='('){p++;const v=expr();eat(')');return v}
if(a.k==='w'){p++;const w=a.v.toLowerCase();if(w==='pi')return Math.PI;if(w==='e')return Math.E;if(w==='ans')return ans;if(FN[w]){if(eat('(')){const v=expr();eat(')');return call(w,v)}return call(w,postfix())}throw new Error('모르는 이름: '+a.v)}
throw new Error('식을 확인하세요')}
if(!t.length)throw new Error('식을 입력하세요');const v=expr();if(p<t.length)throw new Error(peek().k===')'?'닫는 괄호가 많습니다':'식을 확인하세요');if(Number.isNaN(v))throw new Error('계산할 수 없습니다');return v}
function fmt(x){if(x===Infinity||x===-Infinity)return x>0?'∞':'-∞';const r=clean(x),a=Math.abs(r);if(a!==0&&(a>=1e15||a<1e-9))return r.toExponential(8).replace(/\.?0+e/,'e');const[i,f]=String(r).split('.');return Number(i).toLocaleString('en-US')+(f?'.'+f:'')}
const get=(k,d)=>{try{const v=localStorage.getItem('ncalc-'+k);return v===null?d:v}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem('ncalc-'+k,v)}catch(e){}};
function boot(){const w=document.createElement('div');w.className='ncalc';
/* [버튼 글자, 넣을 값, 스타일, 안내 키] */
const K=[['sin','sin(','','q'],['cos','cos(','','w'],['tan','tan(','','e'],['(','(','','j'],[')',')','','k'],['⌫','BS','c','Bksp'],['asin','asin(','','r'],['acos','acos(','','t'],['atan','atan(','','y'],['xʸ','^','','g'],['x²','^2','','h'],['AC','AC','c','Del'],['ln','ln(','','l'],['log','log(','','z'],['√','√(','','u'],['π','π','','i'],['e','e','','o'],['n!','!','','p'],['7','7','n'],['8','8','n'],['9','9','n'],['÷','÷','o','f'],['%','%','','x'],['Ans','Ans','','m'],['4','4','n'],['5','5','n'],['6','6','n'],['×','×','o','d'],['1/x','1/(','','c'],['|x|','abs(','','v'],['1','1','n'],['2','2','n'],['3','3','n'],['−','−','o','s'],['10ˣ','10^','','b'],['eˣ','exp(','','n'],['0','0','n w'],['.','.','n'],['+','+','o','a'],['=','EQ','eq','Enter']];
/* 글자 키는 한글 입력 상태에서도 같도록 물리 키(e.code)로 찾는다 */
const CODE={};K.forEach(k=>{if(k[3]&&/^[a-z]$/.test(k[3]))CODE['Key'+k[3].toUpperCase()]=k[1]});
const SYM={'+':'+','-':'−','*':'×','/':'÷','^':'^','(':'(',')':')','%':'%','!':'!'};
w.innerHTML=`<div class="ncalc-p" id="ncalcP" role="dialog" aria-label="공학 계산기" hidden><div class="ncalc-h"><b>공학 계산기</b><button class="ncalc-mini" data-a="mode" type="button"></button><button class="ncalc-x" data-a="close" type="button" aria-label="계산기 닫기">×</button></div><div class="ncalc-d"><div class="ncalc-e" tabindex="0" role="textbox" aria-label="계산식"></div><div class="ncalc-r" aria-live="polite">0</div></div><div class="ncalc-g">${K.map(k=>`<button type="button" data-k="${k[1]}" class="${k[2]||''}">${k[0]}${k[3]?`<small>${k[3]}</small>`:''}</button>`).join('')}</div><div class="ncalc-tools"><button class="ncalc-mini" data-a="hist" type="button">기록</button><button class="ncalc-mini" data-a="ins" type="button" disabled>답 칸에 넣기 <kbd>'</kbd></button><span class="ncalc-note">숫자는 그대로, 나머지는 버튼 아래 키</span></div><div class="ncalc-hist" hidden></div></div><button class="ncalc-fab" type="button" aria-expanded="false" aria-controls="ncalcP">🧮 계산기</button>`;
document.body.appendChild(w);const P=w.querySelector('.ncalc-p'),F=w.querySelector('.ncalc-fab'),I=w.querySelector('.ncalc-e'),R=w.querySelector('.ncalc-r'),H=w.querySelector('.ncalc-hist'),M=w.querySelector('[data-a=mode]'),B=w.querySelector('[data-a=ins]');
const touch=matchMedia('(pointer:coarse)').matches;if(touch)w.classList.add('touch');
let E='',C=0,deg=get('deg','1')==='1',ans=0,last=null,target=null,hist=[],done=false;
const esc=c=>c==='&'?'&amp;':c==='<'?'&lt;':c;
const show=()=>{const ch=[...E];let h='';ch.forEach((c,i)=>{if(i===C)h+='<i class="ncalc-c"></i>';h+=`<span data-p="${i}">${esc(c)}</span>`});if(C>=ch.length)h+='<i class="ncalc-c"></i>';if(!ch.length)h+='<em>a 더하기  s 빼기  d 곱하기  f 나누기</em>';I.innerHTML=h;I.setAttribute('aria-label','계산식 '+E);const c=I.querySelector('.ncalc-c');if(c)I.scrollLeft=Math.max(0,c.offsetLeft-I.clientWidth+24)};
const setE=(s,c)=>{E=s;C=c===undefined?[...s].length:c;show()};
const mode=()=>{M.innerHTML=(deg?'DEG 각도':'RAD 라디안')+' <kbd>;</kbd>';M.title='각도 단위 바꾸기'};mode();
const prev=()=>{if(!E.trim()){R.className='ncalc-r pv';R.textContent='0';return}try{R.textContent=fmt(evaluate(E,{deg,ans}));R.className='ncalc-r pv'}catch(e){R.className='ncalc-r pv';R.textContent=''}};
const focus=()=>{if(!touch)I.focus()};
const ins=s=>{if(done&&/^[\d.a-zπ√(]/i.test(s)&&!s.startsWith('^')){E='';C=0}done=false;const a=[...E];a.splice(C,0,...s);setE(a.join(''),C+[...s].length);prev();focus()};
/* tan( 같은 함수 이름과 Ans는 글자가 아니라 한 덩어리다. 지울 때도 커서를 옮길 때도 한 번에 지나간다. */
const TOK='(?:asin|acos|atan|sin|cos|tan|log|abs|exp|ln|√)\\(|Ans',TOKL=new RegExp('(?:'+TOK+')$'),TOKR=new RegExp('^(?:'+TOK+')');
const lenL=()=>{const m=[...E].slice(0,C).join('').match(TOKL);return m?[...m[0]].length:1},lenR=()=>{const m=[...E].slice(C).join('').match(TOKR);return m?[...m[0]].length:1};
const bs=()=>{done=false;if(C>0){const n=lenL(),a=[...E];a.splice(C-n,n);setE(a.join(''),C-n);prev()}focus()};
const clear=()=>{done=false;setE('');R.className='ncalc-r pv';R.textContent='0';focus()};
const run=()=>{const s=E.trim();if(!s)return;try{const v=evaluate(s,{deg,ans});ans=clean(v);last=fmt(v);R.className='ncalc-r';R.textContent=last;hist.unshift([s,last,ans]);hist=hist.slice(0,10);draw();setE(String(ans));done=true;sync()}catch(e){R.className='ncalc-r err';R.textContent=e.message}};
const put_ans=()=>{if(!(target&&last&&!B.disabled))return;const v=last.replace(/,/g,'');target.value=target.value+(target.value&&!/\s$/.test(target.value)?' ':'')+v;target.dispatchEvent(new Event('input',{bubbles:true}));target.focus()};
const toggleMode=()=>{deg=!deg;put('deg',deg?'1':'0');mode();prev()};
const draw=()=>{H.innerHTML=hist.length?'':'<p>아직 기록이 없습니다.</p>';hist.forEach(h=>{const b=document.createElement('button');b.type='button';b.textContent=`${h[0]} = ${h[1]}`;b.onclick=()=>{done=false;setE(h[0]);prev();focus()};H.appendChild(b)})};draw();
const sync=()=>{const on=target&&target.isConnected&&target.offsetParent;B.disabled=!(on&&last)};
const open=o=>{P.hidden=!o;F.setAttribute('aria-expanded',o);F.textContent=o?'🧮 닫기':'🧮 계산기';put('open',o?'1':'0');if(o){sync();show();focus()}};
F.onclick=()=>open(P.hidden);
w.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,a=b.dataset.a;if(k){if(k==='EQ'){run();focus()}else if(k==='AC')clear();else if(k==='BS')bs();else ins(k)}
if(a==='close'){open(false);F.focus()}if(a==='mode'){toggleMode();focus()}if(a==='hist'){H.hidden=!H.hidden;focus()}if(a==='ins')put_ans()});
I.addEventListener('mousedown',e=>{const s=e.target.closest('[data-p]');if(s){C=+s.dataset.p;done=false;show()}else if(e.target===I){C=[...E].length;show()}});
I.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='Tab')return;e.preventDefault();e.stopPropagation();
const n=e.code.match(/^(?:Digit|Numpad)(\d)$/);
if(n&&(/^\d$/.test(e.key)||e.key==='Process')&&!e.shiftKey)return ins(n[1]);
if(e.key==='.'||e.code==='Period'&&e.key==='Process'||e.code==='NumpadDecimal')return ins('.');
if(e.key==='Enter'||e.key==='=')return run();
if(e.key==='Backspace')return bs();if(e.key==='Delete')return clear();
if(e.key==='Escape'){open(false);F.focus();return}
if(e.key==='ArrowLeft'){C=Math.max(0,C-lenL());done=false;return show()}if(e.key==='ArrowRight'){C=Math.min([...E].length,C+lenR());done=false;return show()}
if(e.key==='Home'){C=0;return show()}if(e.key==='End'){C=[...E].length;return show()}
if(e.key==='ArrowUp'){if(hist[0]){done=false;setE(hist[0][0]);prev()}return}
if(e.code==='Semicolon')return toggleMode();if(e.code==='Quote')return put_ans();
if(SYM[e.key])return ins(SYM[e.key]);
const k=CODE[e.code];if(k&&!e.shiftKey)ins(k)});
document.addEventListener('focusin',e=>{const t=e.target;if(t.matches&&t.matches('.q textarea')){target=t;sync()}});addEventListener('hashchange',()=>setTimeout(sync,50));
show();if(get('open','0')==='1'&&innerWidth>640)open(true)}
window.NoteCalc={evaluate,fmt};
if(typeof document!=='undefined')document.readyState==='loading'?addEventListener('DOMContentLoaded',boot):boot();
})();
