"use strict";
const $ = s => document.querySelector(s);
const app=$("#app"), modal=$("#modal");
const num = n=>String(n).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
const letters="أبجد";
const cheers=[
 "نوسة يا نوسة، مين يدي بابا بوسة؟ 💛",
 "يا نسيبة، بابا ساب لكِ آخر حتة بسبوسة… وبيسأل لو ينفع ياخد نصها!",
 "أحسنتِ يا نوسة! بابا بيدوّر على البسبوسة، شُفتيها؟",
 "يا نسيبة، ماما وعائشة ويحيى وأنس بيشجّعوكي!",
 "نوسة يا بطلة، سيبي لبابا حتّة ولو قدّ النجمة! ⭐",
 "خدي نَفَس يا نسيبة. كلّنا فخورين بيكِ!"
];

const keyFor=id=>"azhar-revision-game.subject.v1."+id;
let canStore=true;
const subjects=new Map(catalog.map(item=>{
  const questions=bank.filter(q=>q.subject===item.id),byId=new Map(questions.map(q=>[q.id,q]));
  const s={...item,questions,byId,seen:new Set(),missed:new Set(),pending:null};
  try{
    const d=JSON.parse(localStorage.getItem(keyFor(item.id))||"{}");
    if(d&&Array.isArray(d.seen)){
      for(const id of d.seen)if(byId.has(id))s.seen.add(id);
      if(Array.isArray(d.missed))for(const id of d.missed)if(s.seen.has(id))s.missed.add(id);
      if(s.seen.has(d.pending)&&!s.missed.has(d.pending))s.pending=d.pending;
    }
  }catch(e){if(!(e instanceof SyntaxError))canStore=false;}
  return [item.id,s];
}));
let active=null,questions,byId,seen,missed,pending,total;
function select(id){
  active=subjects.get(id);
  ({questions,byId,seen,missed,pending}=active);
  total=questions.length;
}
function save(){
  active.pending=pending;
  try{
    if(seen.size)localStorage.setItem(keyFor(active.id),JSON.stringify({seen:[...seen],missed:[...missed],pending}));
    else localStorage.removeItem(keyFor(active.id));
    canStore=true;
  }catch{canStore=false;}
}
const progress=(s=active)=>s.seen.size-Number(!!s.pending);
const points=(s=active)=>10*(progress(s)-s.missed.size);
const storageNote=()=>canStore?"":'<small class="notice">الحفظ غير متاح. يمكنكِ المتابعة ما دامت الصفحة مفتوحة.</small>';
const shuffle=items=>{
  const a=[...items];
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
};

function draw(){
  const pool=questions.filter(q=>!seen.has(q.id));
  const recent=new Set([...seen].slice(-5).map(id=>byId.get(id).script||byId.get(id).quote).filter(Boolean));
  const distinct=pool.filter(q=>!recent.has(q.script||q.quote));
  const remaining=distinct.length?distinct:pool;
  return remaining[Math.floor(Math.random()*remaining.length)].id;
}
let current=null,review=null;

function update(){
  $(".controls").hidden=!active||!total;
  if(active){
    $("#total").textContent=num(points());
    $("#miss").textContent=num(missed.size);
    $("#review").disabled=!missed.size||!!review||progress()<total||!!current;
  }
  $("#home").classList.toggle("pausing",!!current);
  $("#brandText").textContent=current?"توقّف":active?"كل المواد":"نجوم المراجعة";
  $("#home").setAttribute("aria-label",current?"توقّف مؤقّت والعودة للمادة":"كل المواد");
  document.body.classList.toggle("playing",!!current);
}
function show(html){
  app.innerHTML=html;
  update();
  app.querySelector("h1").setAttribute("tabindex","-1");
  app.querySelector("h1").focus({preventScroll:true});
  window.scrollTo(0,0);
}
function meter(n,max){
  return `<progress aria-label="التقدّم" max="${max}" value="${n}"></progress>`;
}

const esc=v=>String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replace(/\u2066([^\u2069]+)\u2069/g,'<bdi class="expr" dir="ltr">$1</bdi>');
const bdi=v=>`<bdi dir="${active?.id==="math"&&!/[ء-ي]/.test(v)?"ltr":"auto"}">${esc(v)}</bdi>`;
const isEnglish=()=>active?.id==="english"||active?.id==="advanced";
const dir=()=>isEnglish()?'dir="ltr" lang="en"':'dir="rtl"';
const banner=(title,small,sub)=>`<div class="banner"><div><p>${small}</p><h1>${title}</h1><div>${sub}</div></div><div class="mascot" aria-hidden="true"><span>⭐</span><em>📖</em></div></div>`;
function menu(){
  active=current=review=null;
  let prev="", html="",waiting=[];
  for(const s of subjects.values()){
    const n=progress(s), count=s.questions.length,m=s.missed.size;
    if(!count&&!s.examTime){waiting.push(s.day+" · "+s.name);continue;}
    if(s.day!==prev){html+=`<h2 class="day">${s.day}</h2>`;prev=s.day;}
    const label=s.examTime?"افتحي القسم":n===count?(m?"راجعي الأخطاء":"اكتمل ✓"):s.pending?"أكملي السؤال":n?"واصلي":"ابدئي";
    const status=count?num(n)+" من "+num(count)+(n?" · ★ "+num(points(s)):"")+(m?" · أخطائي "+num(m):""):"الأسئلة قيد التجهيز";
    html+=`<button data-subject="${s.id}" class="subject ${s.color}">
      <span class="symbol" aria-hidden="true">${s.icon}</span>
      <span class="stat"><strong>${s.name}</strong><small>${status}${s.examTime?" · "+s.examTime:""}</small>
      ${count?'<span class="line"><span style="width:'+100*n/count+'%"></span></span>':""}</span>
      <span class="go">${label} ←</span></button>`;
  }
  show(`<section class="landing">
    ${banner("تحدّيات نسيبة","الأول الإعدادي الأزهري <span>•</span> الفصل الأول","أهلًا يا نوسة! 💛 اختاري المادة اللي تحبّي تراجعيها.")}
    ${storageNote()}<div class="subjects">${html}</div>
    ${waiting.length?`<details class="archive"><summary>مواد في انتظار الأسئلة</summary>${waiting.map(text=>`<p>${text}</p>`).join("")}</details>`:""}
  </section>`);
}
function englishSources(s){
  if(!s.examTime)return "";
  const note=s.id==="advanced"?"من اختبارات كتاب الأنشطة. ورقة امتحان المعهد ومفتاحها قيد الاستكمال.":"تظهر هذه الأسئلة ضمن تحدّي هذا القسم.";
  const exams=englishSourceList("مختارات الاختبارات",s.exams,note);
  const empty='<div class="archive"><p>نماذج امتحان هذا القسم قيد التجهيز.</p></div>';
  return (exams||empty)+englishSourceList("تدريبات إضافية",s.practice);
}
function englishSourceList(title,rows,note=""){
  if(!rows.length)return "";
  const count=rows.reduce((sum,row)=>sum+row.count,0);
  return `<details class="archive"><summary>${title} · ${num(count)} سؤالًا</summary>
    ${note?`<p>${note}</p>`:""}${rows.map(row=>`<p>${esc(row.name)} · ${num(row.count)}</p>`).join("")}</details>`;
}
function home(stopped=false){
  if(!active)return menu();
  current=review=null;
  const exam=active.examTime?"الامتحان "+active.day+" · "+active.examTime:active.day;
  if(!total){
    show(`<section class="landing ${active.color}">${banner(active.name,exam,"")}
      <div class="paper intro"><h2>الأسئلة قيد التجهيز</h2><p>يظهر التحدّي عند توفر أسئلة موثقة لهذا القسم.</p>
      <button class="outline" data-action="menu">كل المواد</button></div>${englishSources(active)}</section>`);
    return;
  }
  const n=progress(),done=n===total,perfect=done&&!missed.size;
  const label=perfect?"ابدئي دورة جديدة":done?"راجعي أخطاءكِ":pending?"أكملي السؤال":n?"واصلي التحدي":"ابدئي التحدي";
  const message=perfect?"أجبتِ عن كل الأسئلة وصحّحتِ أخطاءكِ. برافو يا نوسة!":
    done?"انتهت الأسئلة الجديدة. نراجع الأخطاء بالترتيب.":pending?"سنرجع إلى السؤال نفسه عندما تكمّلين.":"توقّفي وارجعي وقت ما تحبّي.";
  show(`<section class="landing ${active.color}">
    ${banner(active.name,exam,cheers[(1+Math.floor(n/5))%cheers.length])}
    <div class="paper intro"><h2>${perfect?"أحسنتِ يا نسيبة!":done?"وقت المراجعة":stopped?"استراحة يا نوسة":"نكمل؟"}</h2>
    <p>${message}</p><div class="row counts"><b>${num(n)} من ${num(total)}</b><span>أخطائي ${num(missed.size)}</span></div>
    ${meter(n,total)}<button class="primary" data-action="${perfect?"reset":"play"}">${label} ←</button>
    <button class="outline" data-action="menu">اختاري مادة أخرى</button>
    ${storageNote()}</div>${englishSources(active)}</section>`);
}
// A review pass snapshots the FIFO queue. A failed retry goes back to the tail
// for the next pass, never into an automatic loop on the final wrong question.
function beginReview(){
  if(!active||progress()!==total||!missed.size||current)return;
  review={ids:[...missed],index:0};
  ask(byId.get(review.ids[0]));
}
function play(){
  review=null;
  if(!total)return home();
  if(!pending&&seen.size===total)return missed.size?beginReview():home();
  if(!pending)pending=draw();
  seen.add(pending);
  save();
  ask(byId.get(pending));
}

function solution(q){
  const related=(sourceLinks[q.id]||[]).map(r=>
    "ورد أيضًا في "+bdi(r.label)+" · ص "+num(r.page)+(r.locator?" · "+esc(r.locator):""));
  return `<p class="solution" dir="auto">${esc(q.why)}</p><small class="source">${bdi(q.origin)} · ص ${num(q.sheet)}${q.answerPage?" · "+(q.id.startsWith("TGQ")?"ملف الإجابات":"الحل")+" ص "+num(q.answerPage):""}<br>${esc(q.ref)}${q.id.startsWith("TG")?" · "+bdi(q.id):""}${related.length?"<br>"+related.join("<br>"):""}</small>`;
}
function answerKey(q){
  return q.pairs?q.pairs.map(([a,b])=>bdi(a)+" ← "+bdi(b)).join("<br>"):bdi(q.key);
}
function controls(q,options){
  if(options.length)return `<div class="options" ${dir()}>${options.map((o,i)=>`<button data-answer="${i}"><span>${isEnglish()?"ABCD"[i]:letters[i]}</span>${bdi(o)}</button>`).join("")}</div>`;
  let field;
  const manual=q.kind==="open";
  if(q.pairs){
    const opts=shuffle(q.pairs.map(p=>p[1]));
    field=q.pairs.map(([a],i)=>`<label class="pair">${bdi(a)}<select required name="p${i}"><option value="">اختاري…</option>${opts.map(b=>`<option dir="auto">${esc(b)}</option>`).join("")}</select></label>`).join("");
  }else{
    const mathInput=["calc","set","frac"].includes(q.kind);
    const hint={gap:"Type the missing word(s)",listenfill:"Type one word",calc:"الناتج بالرقم فقط",set:"العناصر مفصولة بفواصل",frac:"البسط / المقام",en:"Correct the bracketed part only"};
    const attr=`id="entry" name="response" aria-label="إجابتكِ" required maxlength="${manual?2800:150}" autocomplete="off" spellcheck="false" ${mathInput?'dir="ltr"':dir()}`;
    field=manual?`<textarea ${attr} rows="4" placeholder="${isEnglish()?"Write your answer…":"اكتبي إجابتكِ…"}"></textarea><small>راجعي إجابتكِ بنفسكِ بعد عرض الحل. يمكنكِ الكتابة على ورقة أيضًا.</small>`:
      `<input ${attr} placeholder="${hint[q.kind]||"اكتبي إجابتكِ"}">`;
    if(q.kind==="set")field+="<small>يمكنكِ كتابة الأقواس أو تركها. ترتيب العناصر لا يهم.</small>";
    if(q.kind==="frac")field+="<small>اكتبي كسرًا في أبسط صورة وضعي إشارة السالب قبل البسط إن لزم.</small>";
  }
  return `<form id="response">${field}<button type="submit" class="primary">${manual?"قارني بالحل":"تحقّقي من إجابتي"}</button></form>
    <button class="link" data-action="skip">${manual?"أجبتُ على ورقة، اعرضي الحل":"لا أعرف، أضيفيه لأخطائي"}</button>
    ${manual?'<button class="link" data-action="miss">لا أعرف، أضيفيه لأخطائي</button>':""}`;
}
function ask(q){
  const options=q.kind==="tf"?["صواب","خطأ"]:shuffle(q.options||[]);
  current={q,options,locked:false,shown:false};
  const n=review?review.index:progress(),max=review?review.ids.length:total;
  const quoteDirection=q.badge==="Translation"&&/[ء-ي]/.test(q.quote||"")?'dir="rtl" lang="ar"':dir();
  show(`<section class="quiz ${active.color} ${active.id}">
    <div class="row round"><b>${review?"أخطائي · ":""}${active.name}</b>
      <span>السؤال ${num(n+1)} من ${num(max)}</span></div>
    ${meter(n,max)}
    <div class="paper"><div class="row meta"><b>${isEnglish()&&q.kind==="open"?q.badge:kinds[q.kind]}</b>
      <span>${q.kind==="open"?"تقييم ذاتي":review?"محاولة أخرى":q.badge}</span></div>
    ${q.script?`<details class="reader"><summary>نص المرافق للقراءة مرتين</summary><small>اقرأ النص لنسيبة دون أن تراه، ثم أغلقه لتُجيب.</small><blockquote dir="ltr" lang="en">${esc(q.script)}</blockquote></details>`:""}
    ${q.quote?`<blockquote ${quoteDirection}>${esc(q.quote)}</blockquote>`:""}
    <h1 ${dir()}>${esc(q.question)}</h1>
    ${controls(q,options)}<div id="feedback" aria-live="polite"></div></div></section>`);
  if($("#response"))$("#response").onsubmit=e=>{e.preventDefault();check();};
}
const normalize=(value,kind)=>value.normalize("NFKC").trim().toLowerCase()
 .replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d))
 .replace(/[أإآٱ]/g,"ا").replace(/[ًٌٍَُِّْٰـ\u200e\u200f\u061c\u2066-\u2069]/g,"").replace(/ى/g,"ي")
 .replace(/[−–]/g,"-").replace(/٫/g,".").replace(/’/g,"'").replace(/\s+/g," ")
 .replace(/[.!?،؟]+$/g,s=>["set","frac","calc"].includes(kind)?s:"").trim();
function integerSet(s){
  let v=s.trim();
  if(v.startsWith("{")&&v.endsWith("}"))v=v.slice(1,-1);
  const a=v.split(/[,،]/).map(z=>z.trim());
  if(a.some(z=>!/^[-+]?\d+$/.test(z)||!Number.isSafeInteger(+z)))return null;
  const t=a.map(Number);
  return new Set(t).size===t.length?t.sort((a,b)=>a-b).join(","):null;
}
function fraction(s){
  const m=s.match(/^([+-]?\d+)\s*[/⁄∕]\s*(\d+)$/);
  return m&&Number.isSafeInteger(+m[1])&&Number.isSafeInteger(+m[2])&&+m[2]>0?Number(m[1])+"/"+Number(m[2]):null;
}
function freeze(){
  app.querySelectorAll("input,textarea,select,#response button").forEach(el=>el.disabled=true);
  app.querySelectorAll(".link").forEach(el=>el.hidden=true);
}
function compare(){
  if(!current||current.locked||current.shown)return;
  current.shown=true;
  freeze();
  const q=current.q;
  $("#feedback").innerHTML=`<div class="feedback compare"><strong>${q.kind==="open"?"عناصر الإجابة":"إجابتكِ مختلفة عن الصيغة المحفوظة"}</strong>
    <p>${answerKey(q)}</p>${solution(q)}
    <p>${q.kind==="open"?"هل استوفت إجابتكِ المطلوب؟":"لو المعنى واحد والصياغة مختلفة، اختاري «إجابتي صحيحة»."}</p>
    <div class="checkrow"><button class="primary" data-grade="yes">إجابتي صحيحة</button>
    <button class="outline" data-grade="no">أحتاج مراجعة</button></div></div>`;
  $("#feedback").scrollIntoView({block:"start"});
  const title=$("#feedback strong");
  title.tabIndex=-1;
  title.focus({preventScroll:true});
}
function check(){
  if(!current||current.locked||current.shown)return;
  const q=current.q;
  if(q.pairs)return answer([...app.querySelectorAll("select")].every((el,i)=>el.value===q.pairs[i][1]));
  const v=normalize($("#entry").value,q.kind);
  if(!v){$("#entry").focus();return;}
  if(q.kind==="open")return compare();
  if(q.kind==="set")return answer(integerSet(v)===integerSet(normalize(q.key,q.kind)));
  if(q.kind==="frac")return answer(fraction(v)===fraction(normalize(q.key,q.kind)));
  const match=q.accept.some(a=>normalize(a,q.kind)===v);
  if(q.kind==="calc"){
    const decimal=v.replace(/^([+-]?\d{1,3})(?:[,٬]\d{3})+(?:\.\d+)?$/,s=>s.replace(/[,٬]/g,"")).replace(/^(\d+)[,،](\d{1,2})$/,"$1.$2");
    const numeric=/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(decimal);
    return answer(match||numeric&&Number(decimal)===Number(normalize(q.key)));
  }
  if(!match&&!["en","gap","listenfill"].includes(q.kind)&&!/^[+-]?\d+$/.test(v))return compare();
  answer(match);
}
function answer(right){
  if(!current||current.locked)return;
  const {q,options}=current;
  freeze();
  current.locked=true;
  if(!review)pending=null;
  // Delete before re-adding: each mistake occupies exactly one place, at the end.
  missed.delete(q.id);
  if(!right)missed.add(q.id);
  save();
  update();
  app.querySelectorAll("[data-answer]").forEach((btn,j)=>{
    btn.disabled=true;
    if(options[j]===q.key)btn.classList.add("correct");
    else if(j===current.picked)btn.classList.add("wrong");
  });
  $("progress").value=review?review.index+1:progress();
  const endReview=review&&review.index+1===review.ids.length;
  const endNew=!review&&progress()===total;
  const last=endReview||endNew;
  const praise=review?"صحّحتِها يا نوسة!":points()%20?"أحسنتِ يا نسيبة!":"شاطرة يا نوسة!";
  const correction=review?"بقي السؤال في آخر «أخطائي» للمحاولة التالية.":"أضفناه إلى «أخطائي» لنراجعه بعد الأسئلة الجديدة.";
  const note=endNew?(missed.size?"انتهت الأسئلة الجديدة. حان وقت مراجعة الأخطاء.":"انتهت الأسئلة الجديدة وصحّحتِ كل الأخطاء!"):
    endReview?(missed.size?"انتهت هذه المراجعة. بقيت أخطاء يمكنكِ تصحيحها.":"أحسنتِ! لم يبقَ شيء في «أخطائي»."):"";
  const label=endNew&&missed.size?"راجعي أخطاءكِ ("+num(missed.size)+")":
    last?(progress()<total?"العودة للتحدي":"اعرضي النتيجة"):"السؤال التالي";
  $("#feedback").innerHTML=`<div class="feedback ${right?"good":"retry"}">
    <strong>${right?praise+" +١٠ نقاط":q.kind==="open"?"لنراجعها معًا":"الإجابة الصحيحة"}</strong><p>${answerKey(q)}</p>${current.shown?"<small>بحسب تقييمكِ لإجابتكِ</small>":""}${solution(q)}
    ${!right?`<p class="queue-msg">${correction}</p>`:""}</div>
    ${!review&&progress()%10===0&&!endNew?`<p class="family">${cheers[(progress()/10)%cheers.length]}</p>`:""}
    ${note?`<p class="finish-note">${note}</p>`:""}${storageNote()}
    <button class="primary" data-action="next">${label} ←</button>`;
  const next=$('[data-action="next"]');
  next.focus({preventScroll:true});
  const feedback=$("#feedback"), header=$("header").offsetHeight;
  if(feedback.offsetHeight>innerHeight-header-15)feedback.scrollIntoView({block:"start"});
  else next.scrollIntoView({block:"nearest"});
}
function nextQuestion(){
  if(!current?.locked)return;
  current=null;
  if(review){
    review.index++;
    if(review.index<review.ids.length)return ask(byId.get(review.ids[review.index]));
    return home();
  }
  play();
}

function info(type){
  const contents={
   help:["طريقة اللعب",`<p>اختاري مادة لتبدئي تحدّيها. لا وقت محدد. لكل سؤال تتقنينه ١٠ نقاط مرة واحدة في الدورة، بلا خصم. لكل مادة سجلّها الخاص.</p>
    <p>في الحساب اكتبي الناتج بلا وحدة، والكسر بشرطة مائلة، وافصلي عناصر المجموعة بفواصل. في السؤال المفتوح اكتبي إجابتكِ هنا أو على ورقة ثم قارنيها بالحل. اختاري «أحتاج مراجعة» إذا نسيتِ جزءًا.</p>
    <p>في الاستماع دعي المرافق يفتح النص ويقرأه لك مرتين ثم يغلقه. في التصحيح الإنجليزي اكتبي تصويب الجزء بين القوسين فقط.</p>
    <p>توقّفي متى شئتِ. نحتفظ برقم السؤال المعلَّق، دون ما كتبتِ، على هذا المتصفح. بعد نهاية الجديد تعود الأخطاء بالترتيب، وتنتقل الإجابة الخاطئة مجددًا لآخر القائمة.</p>
    ${storageNote()}${active&&!current&&seen.size?'<button class="outline" data-action="reset">ابدئي هذه المادة من جديد</button>':""}`],
   sources:["مصادر المراجعة",`<p>الفصل الأول ٢٠٢٦–٢٠٢٧. صفحات النماذج بترتيب الملف وصفحات الكتب بالترقيم المطبوع. في كتاب أنشطة الرفيع يظهر رقما الصفحة في الملف وفي الطبعة. يظهر مرجع المقرر مع الإجابة. رقم المفتاح يظهر فقط عند الاستفادة من حل مرفق.</p>
    ${[...subjects.values()].filter(s=>s.questions.length&&(!active||s===active)).map(s=>`<p><b>${s.name}</b><br>${[...new Set(s.questions.map(q=>q.origin))].map(bdi).join("، ")}</p>`).join("")}
    <p>تشمل التدريبات أسئلة مكيّفة من النماذج وأسئلة صيغت من الشرح. الحلول المفتوحة للمقارنة. لا يتم تقييم النطق أو التلاوة آليًا.</p>`],
   reset:["دورة جديدة؟",`سيُمسح تقدّم ${active?.name} وحده، بما فيه النقاط والأخطاء. <button class="outline" data-action="confirm">نعم، ابدئي دورة جديدة</button>`]
  };
  const [title,content]=contents[type];
  $("#body").innerHTML=`<h2 id="heading">${title}</h2><div>${content}</div>`;
  $("#close").textContent=type==="reset"?"إلغاء":"عودة";
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
$("#close").onclick=()=>modal.close();
$("#home").onclick=()=>current?home(true):menu();
$("#review").onclick=()=>{if(active&&!review&&missed.size)beginReview();};
$("#score").onclick=()=>info("help");
document.addEventListener("click",e=>{
  const btn=e.target.closest("button");
  if(!btn||btn.disabled)return;
  const d=btn.dataset;
  if(d.info)return info(d.info);
  if(d.subject){
    select(d.subject);
    if(active.examTime||progress()===total)return home();
    return play();
  }
  if(d.answer!==undefined&&current&&!current.locked){
    const i=Number(d.answer);
    current.picked=i;
    return answer(current.options[i]===current.q.key);
  }
  if(d.grade&&current?.shown)return answer(d.grade==="yes");
  if(d.action==="skip"&&current)return current.q.kind==="open"?compare():answer(false);
  if(d.action==="miss"&&current)return answer(false);
  if(d.action==="menu")return menu();
  if(d.action==="play")return play();
  if(d.action==="next")return nextQuestion();
  if(d.action==="reset"&&!current)return info("reset");
  if(d.action==="confirm"&&modal.open&&!current){
    modal.close();
    seen.clear();missed.clear();pending=null;
    save();play();
  }
});
menu();
