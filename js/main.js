const content={
entender:{title:"O que é política pública?",copy:"É o conjunto de decisões, ações e serviços que o poder público organiza para responder a necessidades coletivas. Ela aparece na escola, na saúde, na cultura, no transporte e em muitos outros espaços do nosso dia a dia.",prompt:"Comece perguntando: quem decide e quem é atendido?"},
observar:{title:"Onde a política aparece?",copy:"Observe o que funciona, o que falta e quem consegue acessar os serviços no seu bairro. Experiências do cotidiano ajudam a identificar problemas coletivos e a cobrar respostas com mais clareza.",prompt:"Repare: qual necessidade do seu território ainda não foi atendida?"},
participar:{title:"Como participar?",copy:"Procure conselhos, audiências públicas, associações comunitárias e canais oficiais de atendimento. Compartilhe informação confiável, escute outras experiências e acompanhe se as decisões anunciadas saem do papel.",prompt:"Dê um passo: escolha um tema e descubra onde ele é debatido."}
};

/* Política Ancestral · abas e movimento (JavaScript nativo, sem dependências) */
(()=>{
"use strict";

/* Ajustes de movimento. Os tempos de CSS ficam em :root no styles.css. */
const MOTION={
  typeStart:620,        // espera a entrada do título antes de digitar (ms)
  typeDelay:70,         // intervalo por caractere (ms)
  caretLinger:700,      // cursor some pouco depois de terminar (ms)
  revealStagger:100,    // intervalo entre elementos que entram juntos (ms)
  revealMaxDelay:300,
  revealDuration:720,
  parallaxMinWidth:761, // parallax desligado em telas menores
  tabDuration:200,
  tabStagger:35
};
const EASE="cubic-bezier(.22,.7,.2,1)";
const reduceQuery=window.matchMedia("(prefers-reduced-motion: reduce)");
let reduced=reduceQuery.matches;

/* ---------- Abas ---------- */
const tabs=[...document.querySelectorAll(".tab")];
const panel=document.querySelector("#panel");
const parts=["#panel-title","#panel-copy","#panel-prompt"].map(s=>document.querySelector(s));
let tabAnims=[];

function fill(d){parts[0].textContent=d.title;parts[1].textContent=d.copy;parts[2].textContent=d.prompt}
function cancelTabAnims(){tabAnims.forEach(a=>a.cancel());tabAnims=[]}
function animatePanel(){
  cancelTabAnims();
  if(reduced||!parts[0].animate)return;
  tabAnims=parts.map((el,i)=>el.animate(
    [{opacity:0,transform:"translateY(6px)"},{opacity:1,transform:"none"}],
    {duration:MOTION.tabDuration,delay:i*MOTION.tabStagger,easing:EASE,fill:"backwards"}
  ));
}
function selectTab(tab){
  const changed=tab.getAttribute("aria-selected")!=="true";
  tabs.forEach(t=>{t.setAttribute("aria-selected","false");t.tabIndex=-1});
  tab.setAttribute("aria-selected","true");tab.tabIndex=0;
  panel.setAttribute("aria-labelledby",tab.id);
  fill(content[tab.dataset.tab]);   // copy nova entra na hora; só a aparência anima
  if(changed)animatePanel();
}
/* Reserva a altura do conteúdo mais longo para a troca de abas não empurrar a página */
function reservePanelHeight(){
  const current=content[tabs.find(t=>t.getAttribute("aria-selected")==="true").dataset.tab];
  panel.style.minHeight="";
  let max=0;
  Object.values(content).forEach(d=>{fill(d);max=Math.max(max,Math.ceil(panel.getBoundingClientRect().height))});
  fill(current);
  panel.style.minHeight=max+"px";
}
tabs.forEach((tab,index)=>{
  tab.addEventListener("click",()=>selectTab(tab));
  tab.addEventListener("keydown",e=>{
    let next=null;
    if(e.key==="ArrowRight"||e.key==="ArrowLeft")next=(index+(e.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;
    else if(e.key==="Home")next=0;
    else if(e.key==="End")next=tabs.length-1;
    if(next===null)return;
    e.preventDefault();tabs[next].focus();tabs[next].click();
  });
});
reservePanelHeight();
let resizeTimer=0;
window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{reservePanelHeight();updateParallaxState()},150)});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(reservePanelHeight);
/* Texto ampliado sem mudar a largura da janela (zoom só de texto, fonte maior):
   se o conteúdo passar da altura reservada ou a largura do painel mudar, recalcula. */
if("ResizeObserver" in window){
  let lastW=panel.clientWidth;
  new ResizeObserver(()=>{
    const w=panel.clientWidth,reserved=parseFloat(panel.style.minHeight)||0;
    if(w!==lastW||panel.scrollHeight>reserved+1){lastW=w;reservePanelHeight()}
  }).observe(panel);
}

/* ---------- Digitação de "da nossa memória." ---------- */
const typed=document.querySelector(".hero h1 em");
let typeTimer=0,finishTyping=()=>{};
function startTyping(){
  if(!typed||reduced)return;
  const text=typed.textContent;
  const sr=document.createElement("span");sr.className="type-sr";sr.textContent=text;
  const layer=document.createElement("span");layer.setAttribute("aria-hidden","true");
  const chars=[...text].map(c=>{const s=document.createElement("span");s.className="type-ch";s.textContent=c;layer.appendChild(s);return s});
  typed.replaceChildren(sr,layer);
  chars[0].classList.add("caret","at-start");
  // Ao terminar (ou se o movimento for reduzido no meio), volta ao texto original intacto
  finishTyping=()=>{clearTimeout(typeTimer);typed.textContent=text;finishTyping=()=>{}};
  let i=0;
  const step=()=>{
    if(i>0)chars[i-1].classList.remove("caret");
    chars[0].classList.remove("at-start");
    chars[i].classList.add("on","caret");
    i++;
    typeTimer=setTimeout(i<chars.length?step:finishTyping,i<chars.length?MOTION.typeDelay:MOTION.caretLinger);
  };
  typeTimer=setTimeout(step,MOTION.typeStart);
}

/* ---------- Entradas ao rolar ---------- */
const REVEAL_SELECTORS=".intro>div,.pillars-head,.cards .card,.explore>div,.agenda-head,.agenda-item,.closing-copy";
let revealObserver=null;
const hidden=new Set();
function finishReveal(el){el.classList.remove("reveal","is-in");el.style.removeProperty("--reveal-delay");hidden.delete(el)}
function show(el,delay){
  if(!hidden.has(el))return;
  if(revealObserver)revealObserver.unobserve(el);
  el.style.setProperty("--reveal-delay",delay+"ms");
  el.classList.add("is-in");
  setTimeout(()=>finishReveal(el),MOTION.revealDuration+delay+80);
}
function revealAll(){hidden.forEach(el=>{if(revealObserver)revealObserver.unobserve(el);finishReveal(el)})}
function hashTarget(){
  try{return location.hash.length>1?document.getElementById(decodeURIComponent(location.hash.slice(1))):null}catch(_){return null}
}
/* O elemento é o destino da âncora, está dentro dele ou vem antes: aparece pronto */
function beforeTarget(el,target){
  return !!target&&(target===el||target.contains(el)||el.contains(target)||!!(target.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_PRECEDING));
}
function setupReveal(){
  if(reduced||!("IntersectionObserver" in window))return;
  revealObserver=new IntersectionObserver(entries=>{
    let k=0;
    entries.filter(e=>e.isIntersecting||e.boundingClientRect.bottom<0)
      .forEach(e=>show(e.target,Math.min(k++*MOTION.revealStagger,MOTION.revealMaxDelay)));
  },{rootMargin:"0px 0px -8% 0px"});
  // Só oculta o que ainda está abaixo da dobra: nada visível pisca, âncoras não esperam
  const fold=window.innerHeight-40;
  // Abriu direto numa âncora (#frentes etc.): o destino e o que vem antes já aparecem prontos
  const target=hashTarget();
  document.querySelectorAll(REVEAL_SELECTORS).forEach(el=>{
    if(el.getBoundingClientRect().top<fold)return;
    if(beforeTarget(el,target))return;
    el.classList.add("reveal");hidden.add(el);revealObserver.observe(el);
  });
}
window.addEventListener("beforeprint",()=>{revealAll();finishManifesto();finishPhoto()});

/* ---------- Manifesto: título emerge por máscara (momento principal) ---------- */
const mTitle=manifestoEl()&&manifestoEl().querySelector("h2");
function manifestoEl(){return document.querySelector(".manifesto")}
let finishManifesto=()=>{};
function armManifesto(target){
  const sec=manifestoEl();
  if(!sec||!mTitle||reduced||!("IntersectionObserver" in window))return;
  if(sec.getBoundingClientRect().top<window.innerHeight-40||beforeTarget(sec,target))return;
  const original=mTitle.innerHTML;
  // Camada visual aria-hidden com cada palavra numa máscara; leitores de tela leem o texto completo
  const layer=document.createElement("span");layer.className="m-layer";layer.setAttribute("aria-hidden","true");
  layer.innerHTML=original;
  const words=[];
  const walk=node=>{
    [...node.childNodes].forEach(n=>{
      if(n.nodeType===3){
        const frag=document.createDocumentFragment();
        n.data.split(/(\s+)/).forEach(part=>{
          if(!part)return;
          if(/^\s+$/.test(part)){frag.appendChild(document.createTextNode(part));return}
          const w=document.createElement("span");w.className="mw";
          const i=document.createElement("span");i.className="mw-i";i.textContent=part;
          w.appendChild(i);frag.appendChild(w);words.push(w);
        });
        n.replaceWith(frag);
      }else if(n.nodeType===1)walk(n);
    });
  };
  walk(layer);
  const sr=document.createElement("span");sr.className="m-sr";sr.textContent=mTitle.textContent;
  mTitle.replaceChildren(sr,layer);
  sec.classList.add("m-armed");
  let io=null,timer=0,done=false;
  finishManifesto=()=>{
    if(done)return;done=true;
    clearTimeout(timer);if(io)io.disconnect();
    mTitle.innerHTML=original;
    sec.classList.remove("m-armed","m-in");
    ["--m-dur","--m-p-delay"].forEach(p=>sec.style.removeProperty(p));
  };
  const play=()=>{
    io.disconnect();
    const small=window.innerWidth<MOTION.parallaxMinWidth;
    const dur=small?400:900;
    // agrupa as palavras por linha para a máscara subir linha a linha
    let line=-1,lastTop=null,k=0;
    words.forEach(w=>{
      const top=Math.round(w.getBoundingClientRect().top);
      if(lastTop===null||Math.abs(top-lastTop)>4){line++;k=0;lastTop=top}
      w.firstChild.style.setProperty("--d",(small?line*40:line*110+k*18)+"ms");k++;
    });
    const last=small?line*40:line*110+k*18;
    const pDelay=small?Math.min(200,last+120):last+380;
    sec.style.setProperty("--m-dur",dur+"ms");
    sec.style.setProperty("--m-p-delay",pDelay+"ms");
    void sec.offsetWidth;
    sec.classList.add("m-in");
    timer=setTimeout(finishManifesto,Math.max(dur+last,pDelay+700,small?500:1500)+120);
  };
  io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting||e.boundingClientRect.bottom<0))play()},{rootMargin:"0px 0px -22% 0px"});
  io.observe(sec);
}

/* ---------- Foto final: máscara + escala 1,04 → 1, uma vez ---------- */
let finishPhoto=()=>{};
function armPhoto(target){
  const sec=document.querySelector(".closing"),img=sec&&sec.querySelector(".closing-photo");
  if(!img||reduced||!("IntersectionObserver" in window))return;
  if(sec.getBoundingClientRect().top<window.innerHeight-40||beforeTarget(sec,target))return;
  sec.classList.add("p-armed");
  let io=null,timer=0,done=false,started=false;
  finishPhoto=()=>{if(done)return;done=true;clearTimeout(timer);if(io)io.disconnect();sec.classList.remove("p-armed","p-in")};
  const start=()=>{
    if(started||done)return;started=true;
    void sec.offsetWidth;
    sec.classList.add("p-in");
    timer=setTimeout(finishPhoto,(window.innerWidth<MOTION.parallaxMinWidth?1000:1800)+120);
  };
  io=new IntersectionObserver(es=>{
    if(!es.some(e=>e.isIntersecting||e.boundingClientRect.bottom<0))return;
    io.disconnect();
    // espera a imagem (carregamento preguiçoso) para não revelar um espaço vazio
    if(img.complete)start();
    else{img.addEventListener("load",start,{once:true});img.addEventListener("error",start,{once:true});setTimeout(start,1500)}
  },{rootMargin:"0px 0px -25% 0px"});
  io.observe(sec);
}

/* ---------- Cabeçalho fixo em dois estados: amplo no topo, compacto (vidro) ao rolar ----------
   Sempre visível. Histerese evita oscilar perto do ponto de troca. Sem JS o cabeçalho
   continua como antes (absoluto no topo da hero). */
function setupHeader(){
  const head=document.querySelector("body>header")||document.querySelector("header");
  if(!head)return;
  const ON=80,OFF=24;// compacta depois de 80px; volta ao estado amplo abaixo de 24px
  let ticking=0;
  const update=()=>{
    ticking=0;
    const y=window.scrollY,compact=head.classList.contains("is-compact");
    if(!compact&&y>ON)head.classList.add("is-compact");
    else if(compact&&y<OFF)head.classList.remove("is-compact");
  };
  head.classList.add("no-anim","is-fixed");
  update();
  void head.offsetWidth;head.classList.remove("no-anim");
  window.addEventListener("scroll",()=>{if(!ticking)ticking=requestAnimationFrame(update)},{passive:true});
}

/* ---------- Parallax discreto nos grafismos ---------- */
const hero=document.querySelector(".hero"),manifesto=document.querySelector(".manifesto"),closing=document.querySelector(".closing");
// [seção, variável CSS, deslocamento máximo em px]
const LAYERS=[[hero,"--par-ring",22],[manifesto,"--par-a",24],[manifesto,"--par-b",14],[closing,"--par-a",18]].filter(l=>l[0]);
const SECTIONS=[...new Set(LAYERS.map(l=>l[0]))];
const visible=new Set();
let parallaxOn=false,frame=0,visObserver=null;
function renderParallax(){
  frame=0;
  const vh=window.innerHeight,rects=new Map();
  visible.forEach(s=>rects.set(s,s.getBoundingClientRect()));     // primeiro lê
  LAYERS.forEach(([s,prop,max])=>{                                  // depois escreve
    const r=rects.get(s);if(!r)return;
    let p=(r.top+r.height/2-vh/2)/(vh/2+r.height/2);
    p=Math.max(-1,Math.min(1,p));
    s.style.setProperty(prop,(-p*max).toFixed(1)+"px");
  });
}
function requestParallax(){if(parallaxOn&&!frame)frame=requestAnimationFrame(renderParallax)}
function updateParallaxState(){
  const want=!reduced&&window.innerWidth>=MOTION.parallaxMinWidth&&"IntersectionObserver" in window;
  if(want===parallaxOn){requestParallax();return}
  parallaxOn=want;
  if(want){
    visObserver=visObserver||new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?visible.add(e.target):visible.delete(e.target));requestParallax()});
    SECTIONS.forEach(s=>visObserver.observe(s));
    window.addEventListener("scroll",requestParallax,{passive:true});
  }else{
    if(visObserver){visObserver.disconnect();visible.clear()}
    window.removeEventListener("scroll",requestParallax);
    if(frame){cancelAnimationFrame(frame);frame=0}
    LAYERS.forEach(([s,prop])=>s.style.removeProperty(prop));
  }
}

/* ---------- Preferência de movimento (acompanha mudanças com a página aberta) ---------- */
function onMotionPreference(e){
  reduced=e.matches;
  if(reduced){finishTyping();revealAll();cancelTabAnims();finishManifesto();finishPhoto()}
  updateParallaxState();
}
if(reduceQuery.addEventListener)reduceQuery.addEventListener("change",onMotionPreference);
else if(reduceQuery.addListener)reduceQuery.addListener(onMotionPreference);

/* ---------- Empilhamento das seções (a partir de "A ideia") ----------
   CSS faz o trabalho (position: sticky + camadas crescentes); o JS só mede alturas para
   calcular onde cada seção fica presa. A rolagem continua nativa.
   - Seção que cabe abaixo do cabeçalho compacto: presa logo abaixo dele.
   - Seção maior que a tela (desktop): rola até mostrar o final e só então fica presa
     (top negativo = altura da janela − altura da seção).
   - Celular: só empilha as que cabem; as longas seguem em fluxo normal, mas ainda
     sobem por cima da anterior.
   Sem JS ou com movimento reduzido: fluxo normal. */
function setupStack(){
  const main=document.querySelector("main"),head=document.querySelector("body>header");
  if(!main)return;
  const secs=[...main.children].filter(e=>e.tagName==="SECTION"&&!e.classList.contains("hero"));
  if(!secs.length)return;
  const root=document.documentElement;
  let on=false,headH=0,raf=0;
  const compactHeight=()=>{
    if(!head)return 0;
    const had=head.classList.contains("is-compact");
    head.classList.add("no-anim","is-compact");
    const h=head.getBoundingClientRect().height;
    if(!had)head.classList.remove("is-compact");
    void head.offsetWidth;head.classList.remove("no-anim");
    return Math.round(h);
  };
  const measure=()=>{
    raf=0;
    if(!on)return;
    headH=compactHeight();
    const vh=window.innerHeight,mobile=window.matchMedia("(max-width:760px)").matches;
    root.style.setProperty("--stack-head",headH+"px");
    secs.forEach((s,i)=>{
      s.style.zIndex=String(i+1);
      const h=s.offsetHeight,fits=h<=vh-headH;
      if(fits){s.style.top=headH+"px";s.classList.add("is-stack")}
      else if(!mobile){s.style.top=(vh-h)+"px";s.classList.add("is-stack")}
      else{s.style.top="";s.classList.remove("is-stack")}
    });
  };
  const schedule=()=>{if(!raf)raf=requestAnimationFrame(measure)};
  const ro="ResizeObserver" in window?new ResizeObserver(schedule):null;
  const enable=()=>{
    if(on)return;on=true;root.classList.add("stack-on");measure();
    if(ro)secs.forEach(s=>ro.observe(s));window.addEventListener("resize",schedule);
  };
  const disable=()=>{
    if(!on)return;on=false;root.classList.remove("stack-on");
    if(ro)ro.disconnect();window.removeEventListener("resize",schedule);
    secs.forEach(s=>{s.style.top="";s.style.zIndex="";s.classList.remove("is-stack")});
  };
  // Rolagem que mostra um elemento sem cobertura, calculada pela posição "em fluxo"
  // (independe de a seção estar presa agora). Numa seção presa, nunca passa do ponto em
  // que ela acabou de se prender; dali em diante a seguinte já começa a cobri-la.
  const targetY=el=>{
    const sec=secs.find(s=>s.contains(el));if(!sec)return null;
    let secY=main.getBoundingClientRect().top+window.scrollY;
    for(const c of main.children){if(c===sec)break;secY+=c.offsetHeight}
    let y=secY+(el===sec?0:el.getBoundingClientRect().top-sec.getBoundingClientRect().top)-headH-24;
    if(sec.classList.contains("is-stack"))y=Math.min(y,secY-parseFloat(sec.style.top||0));
    return Math.max(0,y);
  };
  const coveredBy=el=>{
    const sec=secs.find(s=>s.contains(el));if(!sec)return false;
    const r=el.getBoundingClientRect();
    return secs.slice(secs.indexOf(sec)+1).some(n=>n.getBoundingClientRect().top<r.bottom-1);
  };
  // Âncoras: o navegador calcularia a posição atual (presa) da seção; usamos a de fluxo.
  document.addEventListener("click",e=>{
    if(!on||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;
    let t;try{t=document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)))}catch(_){return}
    const y=t&&targetY(t);if(y==null)return;
    e.preventDefault();
    window.scrollTo({top:y,behavior:"smooth"});
    if(history.pushState)history.pushState(null,"",a.getAttribute("href"));
    if(!t.hasAttribute("tabindex")&&!/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(t.tagName))t.setAttribute("tabindex","-1");
    t.focus({preventScroll:true});
  });
  // Teclado: foco em algo coberto por uma seção posterior → rola até a posição de fluxo.
  document.addEventListener("focusin",e=>{
    if(!on)return;const el=e.target;
    if(!coveredBy(el))return;
    const y=targetY(el);if(y==null)return;
    window.scrollTo({top:y,behavior:"auto"});
  });
  const pref=()=>{reduceQuery.matches?disable():enable()};
  if(reduceQuery.addEventListener)reduceQuery.addEventListener("change",pref);
  else if(reduceQuery.addListener)reduceQuery.addListener(pref);
  pref();
  // imagens e fontes podem mudar alturas depois do carregamento
  window.addEventListener("load",schedule);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(schedule);
}

/* Inicialização com recuperação: se algo falhar, todo o conteúdo fica visível */
try{const t=hashTarget();startTyping();setupReveal();armManifesto(t);armPhoto(t);updateParallaxState()}
catch(err){finishTyping();revealAll();finishManifesto();finishPhoto();console.error(err)}
try{setupHeader()}catch(err){console.error(err)}
try{setupStack()}catch(err){document.documentElement.classList.remove("stack-on");console.error(err)}
})();

/* Formulário "Participe" (Netlify Forms). Sem JS, o envio nativo leva a /obrigado.html. */
(()=>{
"use strict";
const form=document.querySelector(".participe-form");if(!form)return;
const status=form.querySelector(".pf-status"),btn=form.querySelector('button[type="submit"]');
const say=(msg,kind)=>{status.textContent=msg;status.classList.toggle("is-ok",kind==="ok");status.classList.toggle("is-err",kind==="err")};
form.addEventListener("submit",e=>{
  if(!window.fetch||!window.URLSearchParams||!window.FormData)return;
  e.preventDefault();
  form.classList.add("was-validated");
  if(!form.checkValidity()){
    say("Preencha nome, cidade, mensagem e a autorização para enviar.","err");
    const bad=form.querySelector(":invalid:not(fieldset)");if(bad)bad.focus();
    return;
  }
  btn.disabled=true;say("Enviando…","");
  fetch("/",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(new FormData(form)).toString()})
    .then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);
      form.reset();form.classList.remove("was-validated");
      say("Mensagem enviada. Obrigado por trazer sua pergunta para a conversa.","ok")})
    .catch(err=>{console.error(err);say("Não foi possível enviar agora. Tente novamente em alguns minutos.","err")})
    .finally(()=>{btn.disabled=false});
});
})();

/* ---------- Destaques · carrossel da home (sem dependências) ---------- */
(()=>{
"use strict";
try{
const root=document.querySelector(".destaques");if(!root)return;
const slides=[...root.querySelectorAll("[data-slide]")];
const dots=[...root.querySelectorAll("[data-dot]")];
const prev=root.querySelector("[data-prev]"),next=root.querySelector("[data-next]");
if(slides.length<2)return;
let i=0,timer=0;
const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function show(n){i=(n+slides.length)%slides.length;slides.forEach((s,k)=>s.classList.toggle("is-active",k===i));dots.forEach((d,k)=>{if(k===i)d.setAttribute("aria-current","true");else d.removeAttribute("aria-current")})}
function stop(){clearInterval(timer);timer=0}
function start(){if(reduce||timer)return;timer=setInterval(()=>show(i+1),6000)}
function go(n){stop();show(n);start()}
if(prev)prev.addEventListener("click",()=>go(i-1));
if(next)next.addEventListener("click",()=>go(i+1));
dots.forEach((d,k)=>d.addEventListener("click",()=>go(k)));
root.addEventListener("mouseenter",stop);root.addEventListener("mouseleave",start);
root.addEventListener("focusin",stop);root.addEventListener("focusout",start);
start();
}catch(err){console.error(err)}
})();

/* ---------- Giros · paginação da grade (6 por página) ---------- */
(()=>{
"use strict";
try{
const grid=document.querySelector(".giro-grid");if(!grid)return;
const cards=[...grid.querySelectorAll(".giro-card")];
const nav=document.querySelector(".giro-paginacao");if(!nav)return;
const pagesWrap=nav.querySelector("[data-giro-pages]");
const prev=nav.querySelector("[data-giro-prev]"),next=nav.querySelector("[data-giro-next]");
const PER_PAGE=6,total=Math.ceil(cards.length/PER_PAGE);
if(total<2){nav.remove();return}
nav.hidden=false;
let page=0;
function render(){
  cards.forEach((c,k)=>{c.hidden=Math.floor(k/PER_PAGE)!==page});
  pagesWrap.querySelectorAll("button").forEach((b,k)=>{
    if(k===page)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  });
  prev.disabled=page===0;next.disabled=page===total-1;
}
function jump(n){page=n;render();grid.scrollIntoView({behavior:"smooth",block:"start"})}
for(let k=0;k<total;k++){
  const b=document.createElement("button");
  b.type="button";b.textContent=String(k+1);
  b.setAttribute("aria-label","Ir para a página "+(k+1)+" dos giros");
  b.addEventListener("click",()=>jump(k));
  pagesWrap.appendChild(b);
}
prev.addEventListener("click",()=>{if(page>0)jump(page-1)});
next.addEventListener("click",()=>{if(page<total-1)jump(page+1)});
render();
}catch(err){console.error(err)}
})();
