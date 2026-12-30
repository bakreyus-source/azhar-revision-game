"use strict";
const $ = selector => document.querySelector(selector);
const app = $("#app"), modal = $("#modal"), num = n => String(n).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
const names = {nahw:"النحو",fiqh:"الفقه الشافعي",mixed:"تحدّي المادتين",passage:"قطعة النحو",review:"مراجعة أخطائي"};
const books = {nahw:"اللغة العربية · النحو",fiqh:"تيسير التقريب في الفقه الشافعي"};
const book = q => books[q.subject==="fiqh"?"fiqh":"nahw"];
const missed = new Map(), mastered = new Set(), seen = new Set();
let count=5, game=null;
const mix = data => {
  const a=[...data];
  for (let i=a.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
};
function update(){
  $("#miss").textContent=num(missed.size);
  $("#total").textContent=num(mastered.size*10);
  $("#score").setAttribute("aria-label","رصيدك "+num(mastered.size*10)+" نقطة. طريقة اللعب");
}
function show(html){
  app.innerHTML=html;
  app.querySelector("h1").setAttribute("tabindex","-1");
  app.querySelector("h1").focus({preventScroll:true});
  window.scrollTo(0,0);
  update();
}
function home(){
  game=null;
  const card=(id,icon,desc)=>`<button class="card ${id}" data-start="${id}">
  <span class="illustration"><span>${icon}</span></span>
  <strong>${names[id]}</strong><small>${desc}</small>
  <span class="start">ابدئي الجولة <i>←</i></span></button>`;
  show(`<section class="banner">
  <div><p>الأول الإعدادي الأزهري <span>•</span> الفصل الأول</p>
  <h1>جاهزة للتحدّي؟</h1>
  <div>اختاري جولة قصيرة، واجمعي النجوم مع كل إجابة صحيحة.</div></div>
  <div class="mascot" aria-hidden="true"><span>⭐</span><em>📖</em></div></section>
  <div class="row choose"><h2>اختاري جولتكِ</h2>
  <div class="switch" role="group" aria-label="عدد الأسئلة">${[5,10].map(n=>`<button data-count="${n}" aria-pressed="${count===n}">${num(n)} أسئلة</button>`).join("")}</div></div>
  <div class="cards">${card("nahw","📚","القواعد والإعراب والاستخراج")}${card("fiqh","🕌","الطهارة وأحكام الصلاة")}${card("mixed","🏆","أسئلة من النحو والفقه معًا")}</div>
  <button data-start="passage" class="passage"><span aria-hidden="true">📝</span><span><strong>تدرّبي على قطعة نحو</strong><small>موقف عائلي و٥ أسئلة على نمط الامتحان</small></span><i>←</i></button>`);
}
function take(subject,n){
  const pool=bank.filter(q=>q.subject===subject);
  const fresh=mix(pool.filter(q=>!seen.has(q.id)));
  if(fresh.length<n){
    pool.forEach(q=>seen.delete(q.id));
    fresh.push(...mix(pool.filter(q=>!fresh.includes(q))));
  }
  return fresh.slice(0,n);
}
function start(mode,ids){
  let list;
  if(ids) list=ids;
  else if(mode==="review") list=[...missed.values()].slice(0,10);
  else if(mode==="mixed"){
    const n=Math.floor(count/2)+(count%2 && Math.random()<.5?1:0);
    list=mix([...take("nahw",n),...take("fiqh",count-n)]);
  } else if(mode==="passage") list=bank.filter(q=>q.subject===mode);
  else list=take(mode,count);
  if(!list.length){info("empty");return;}
  game={mode,list,index:0,results:[],locked:false,earned:0};
  ask();
}
function ask(){
  const {mode,list,index}=game,q=list[index];
  game.locked=false;
  game.options=mix(q.options);
  const correct=game.results.filter(r=>r.right).length;
  show(`<section class="quiz ${q.subject==="fiqh"?"fiqh":"nahw"}">
  <div class="row"><button class="back" data-action="home">→ الرئيسية</button><b>${names[mode]}</b><span>★ ${num(correct)} من ${num(list.length)}</span></div>
  <div class="track">${list.map((_,i)=>`<span class="${i<index?(game.results[i].right?"yes":"no"):i===index?"now":""}"></span>`).join("")}</div>
  <div class="paper"><div class="row meta"><span>السؤال ${num(index+1)} من ${num(list.length)}</span><span>${q.topic}</span></div>
  ${q.quote?`<blockquote>${q.quote}</blockquote>`:""}
  <h1>${q.question}</h1>
  <div class="options">${game.options.map((o,i)=>`<button data-answer="${i}"><span>${"أبج"[i]}</span>${o}</button>`).join("")}</div>
  <div id="feedback" aria-live="polite"></div></div></section>`);
}
function answer(i){
  if(!game||game.locked||!game.options[i])return;
  game.locked=true;
  const q=game.list[game.index],choice=game.options[i],right=choice===q.key;
  seen.add(q.id);
  game.results.push({q,choice,right});
  const award=right&&!mastered.has(q.id);
  if(right){missed.delete(q.id);mastered.add(q.id);if(award)game.earned+=10;}
  else {missed.delete(q.id);missed.set(q.id,q);}
  update();
  app.querySelectorAll("[data-answer]").forEach((btn,j)=>{
    btn.disabled=true;
    if(game.options[j]===q.key)btn.classList.add("correct");
    else if(j===i)btn.classList.add("wrong");
  });
  $(".track .now").className=right?"yes":"no";
  $(".quiz>.row>span").textContent="★ "+num(game.results.filter(r=>r.right).length)+" من "+num(game.list.length);
  $("#feedback").innerHTML=`<div class="feedback ${right?"good":"retry"}"><strong>${right?("أحسنتِ! "+(award?"١٠ نقاط إضافية":"إجابة صحيحة")):"محاولة طيبة! الإجابة الصحيحة هي "+q.key}</strong><p>${q.why}</p><small>${book(q)} · ص ${num(q.page)}</small></div>
    <button class="primary" data-action="next">${game.index+1===game.list.length?"اعرضي النتيجة":"السؤال التالي"} ←</button>`;
  const next=$('[data-action="next"]');
  next.focus({preventScroll:true});
  next.scrollIntoView({block:"nearest"});
}
function finish(){
  game.finished=true;
  const {results,list,mode,earned}=game,wrong=results.filter(r=>!r.right),score=list.length-wrong.length;
  show(`<section class="quiz"><div class="paper result">
  <div class="prize" aria-hidden="true">${wrong.length?"🌟":"🏆"}</div><h1>${!wrong.length?"ممتازة! جولة كاملة":score?"أحسنتِ، واصلي التقدّم!":"كل محاولة تعلّمكِ شيئًا جديدًا"}</h1>
  <p>${names[mode]} · ${num(score)} من ${num(list.length)} إجابات صحيحة</p>
  <div class="credit">★ كسبتِ ${num(earned)} نقطة جديدة</div>
  ${wrong.length?`<button class="primary" data-action="fix">أعيدي أسئلة الخطأ (${num(wrong.length)})</button>`:""}
  <button class="${wrong.length?"outline":"primary"}" data-action="again">أعيدي الجولة</button>
  <button class="outline" data-action="home">اختاري جولة أخرى</button></div>
  ${wrong.length?`<h2>لنراجع معًا</h2>${wrong.map(({q,choice})=>`<div class="paper recap">${q.quote?`<blockquote>${q.quote}</blockquote>`:""}<b>${q.question}</b><p>إجابتكِ كانت «${choice}»</p><strong>الصواب هو «${q.key}»</strong><p>${q.why}</p><small>${book(q)} · ص ${num(q.page)}</small></div>`).join("")}`:""}</section>`);
}
function notebook(){
  if(!/^https:\/\/(?:notebooklm|notebook)\.google\.com\/notebook\/[a-z0-9_-]+\/?$/i.test(notebookURL))return "لم يُضبط رابط الدفتر المشترك بعد. يمكنكِ إكمال كل الجولات هنا.";
  return `<a rel="noopener noreferrer" target="_blank" href="${notebookURL}">افتحي الدفتر المشترك ↗</a> في تبويب جديد. قد تطلب Google تسجيل الدخول حسب صلاحيات الدفتر.`;
}
function info(type,callback){
  const contents={
    empty:["لا أخطاء للمراجعة","ستجدين هنا كل سؤال يحتاج إلى محاولة أخرى في هذه الجلسة."],
    help:["طريقة اللعب","اختاري ٥ أو ١٠ أسئلة، ثم اختاري المادة. لقطعة النحو خمسة أسئلة ثابتة. بعد كل إجابة سترين التفسير ورقم الصفحة.<p>لكِ ١٠ نقاط عند أول إجابة صحيحة عن كل سؤال. تبقى الأخطاء في «أخطائي» حتى تصحّحيها. لا خصم للنقاط ولا مؤقّت.</p>تبقى النتائج في ذاكرة الصفحة فقط، وتبدأ جلسة جديدة عند إعادة التحميل. لا تسجيل ولا تتبّع."],
    sources:["الكتب والمقرّر",`الصف الأول الإعدادي الأزهري · ٢٠٢٦–٢٠٢٧<p><a href="https://mtrl.azhar.gov.eg/education/index.htm" target="_blank" rel="noopener noreferrer">الكتب على بوابة الأزهر ↗</a></p><p><b>اللغة العربية</b> · الفصل الأول، قسم النحو ص ٥–١٠٧. أمثلة اللعبة من إعدادنا، والإحالات لقواعدها.</p><p><b>تيسير التقريب في الفقه الشافعي</b> · من كلمة عن الإمام ص ٥ إلى نهاية سنن الصلاة بعد الدخول فيها ص ٥٥. الأحكام بحسب المقرر الشافعي.</p><p>اعتمدنا صورة ص ٨ الموقّعة من خطة القطاع في <a href="https://aloostaz.com/download/4469#page=2" target="_blank" rel="noopener noreferrer">نسخة لدى ألو أستاذ ↗</a>. لم نتحقق من رابط مباشر للخطة على موقع الأزهر.</p>هذه أسئلة تدريبية مختارة وليست امتحانًا رسميًا.`],
    notebook:["دفتر NotebookLM",notebook()],
    leave:["مغادرة الجولة؟","سينتهي تقدّم الجولة الحالية. ستبقى نقاطكِ وأخطاؤكِ في هذه الصفحة حتى تعيدي تحميلها."]
  };
  const [title,content]=contents[type];
  $("#body").innerHTML=`<h2 id="heading">${title}</h2><div>${content}</div>${callback?'<button class="outline" id="confirm">مغادرة الجولة</button>':""}`;
  $("#close").textContent=callback?"متابعة اللعب":"عودة";
  if(callback)$("#confirm").onclick=()=>{modal.close();callback();};
  modal.showModal();
}
function navigate(fn){
  if(game&&!game.finished)info("leave",fn);else fn();
}
$("#home").onclick=()=>navigate(home);
$("#review").onclick=()=>missed.size?navigate(()=>start("review")):info("empty");
$("#score").onclick=()=>info("help");
$("#close").onclick=()=>modal.close();
document.addEventListener("click",e=>{
  const btn=e.target.closest("button");
  if(!btn||btn.disabled)return;
  const d=btn.dataset;
  if(d.info)info(d.info);
  if(d.count){count=Number(d.count);document.querySelectorAll("[data-count]").forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));}
  if(d.start)start(d.start);
  if(d.answer!==undefined)answer(Number(d.answer));
  if(d.action==="home")navigate(home);
  if(d.action==="next"&&game.locked&&!game.finished){game.index++;if(game.index===game.list.length)finish();else ask();}
  if(d.action==="fix")start("review",game.results.filter(r=>!r.right).map(r=>r.q));
  if(d.action==="again")start(game.mode,game.list);
});
home();
