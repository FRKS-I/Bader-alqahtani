/* FIIT: the data, audio, authentication and sync contracts live in index.html. */
const FI=(()=>{
'use strict';
const when=(d=new Date())=>new Date(+d+10800000).toISOString().slice(0,10);
const shift=foDateOffset, oldWeekOf=k=>shift(k,-((new Date(k+'T12:00:00Z').getUTCDay()+3)%7));
const transitionStart='2026-12-28', sundayStart='2027-01-03';
const weekOf=k=>k>=transitionStart?(k<sundayStart?transitionStart:shift(k,-new Date(k+'T12:00:00Z').getUTCDay())):oldWeekOf(k);
const weekEnd=start=>{const end=shift(start,6);return start<transitionStart&&end>=transitionStart?shift(transitionStart,-1):start===transitionStart?shift(sundayStart,-1):end};
const weekLength=start=>Math.round((Date.parse(weekEnd(start)+'T12:00:00Z')-Date.parse(start+'T12:00:00Z'))/86400000)+1;
const previousWeek=start=>start===sundayStart?transitionStart:start===transitionStart?oldWeekOf(shift(transitionStart,-1)):shift(start,-7);
const nextWeek=start=>start===transitionStart?sundayStart:start<transitionStart&&shift(start,7)>=transitionStart?transitionStart:shift(start,7);
const fmt=(k,opts={weekday:'long',day:'numeric',month:'long'})=>new Date(k+'T12:00Z').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{...opts,timeZone:'Asia/Riyadh'});
const dayNames=['الخميس','الجمعة','السبت','الأحد','الاثنين','الثلاثاء','الأربعاء'];
const titles={'Upper A':'الصدر والظهر والكتف والذراعان','Upper B':'الصدر والظهر والكتف والذراعان','Lower A':'الأرجل والأرداف والبطن','Lower B':'الأرجل والأرداف والبطن','Core & Cardio':'البطن والكارديو','Active Recovery':'استشفاء نشط',Recovery:'يوم راحة'};
const title=p=>titles[p.name]||esc(p.name);
const length=a=>Array.isArray(a)?a.length:0, sum=(a,fn)=>a.reduce((s,v)=>s+(+fn(v)||0),0);
const num=v=>v==null||!Number.isFinite(+v)?'—':(+v).toLocaleString('en-US',{maximumFractionDigits:1});
const min=s=>s>0?liveClock(Math.floor(s)):'—';
const idate=(v,fn)=>`<input aria-label="التاريخ" type="date" value="${v}" onchange="if(this.value)${fn}(this.value)">`;
const fold=(s,body,sub='')=>`<details><summary>${s}<small>${sub}</small></summary><div class="inside">${body}</div></details>`;
const button=(label,fn,cl='soft')=>`<button class="${cl}" onclick="${fn}">${label}</button>`;
const previous=name=>Object.keys(data.workouts).filter(k=>k<day&&length(data.workouts[k]?.sets?.[name])).sort().at(-1);
const demo=name=>`<a class="demo" href="https://www.youtube.com/results?search_query=${encodeURIComponent(name+' exercise proper form')}" target="_blank" rel="noopener noreferrer">شرح الحركة ↗</a>`;
let anchor='',report='',edit=-1,adding=false,comparison='',draft='',draftDay='',parsed=null;
const hrDay=x=>new Date(Date.parse(x.started_at)+10800000).toISOString().slice(0,10);
let moreHR={},moreDaily={},requested=new Set();
async function history(k){
 const start=weekOf(k),end=weekEnd(start);
 if(!uid||requested.has(start))return;
 requested.add(start);
 const owner=uid,base='?user_id=eq.'+encodeURIComponent(owner);
 const [daily,hr]=await Promise.allSettled([
 req('/rest/v1/health_daily'+base+'&activity_date=gte.'+start+'&activity_date=lte.'+end+'&select=activity_date,steps,active_calories,distance_km,exercise_minutes,updated_at'),
 req('/rest/v1/health_workout_hr'+base+'&started_at=gte.'+encodeURIComponent(start+'T00:00:00+03:00')+'&started_at=lt.'+encodeURIComponent(shift(end,1)+'T00:00:00+03:00')+'&select=started_at,ended_at,average_bpm')]);
 if(uid!==owner)return;
 if(daily.status==='fulfilled')daily.value.forEach(r=>moreDaily[r.activity_date]=r);
 if(hr.status==='fulfilled')hr.value.forEach(r=>moreHR[r.started_at]=r);
 if(daily.status==='rejected'||hr.status==='rejected')requested.delete(start);
 updateHealth()
}
function stats(k){
 const r=data.workouts[k]||{},a=healthRows[k]||moreDaily[k],m=data.activity?.[k],sets=Object.entries(r.sets||{}).filter(([,v])=>length(v));
 const all=Object.values({...moreHR,...Object.fromEntries((window.formOneWorkoutHR||[]).map(x=>[x.started_at,x]))});
 const h=all.filter(x=>Number.isFinite(Date.parse(x.started_at))&&hrDay(x)===k&&x.average_bpm>0);
 const dur=x=>Math.max(1,Date.parse(x.ended_at)-Date.parse(x.started_at)||1);
 const time=sum(r.liveSessions||[],x=>x.seconds)+(liveSession.active&&liveSession.day===k?liveElapsed():0);
 return {k,sets,count:sum(sets,x=>x[1].length),time,cal:a?.active_calories??m?.calories,minutes:a?.exercise_minutes??m?.minutes,
 steps:a?.steps??m?.steps,cardio:r.cardio||0,sync:a?.updated_at,manual:!!m&&!a,
 bpm:h.length?Math.round(sum(h,x=>x.average_bpm*dur(x))/sum(h,dur)):null,
 prep:sum(Object.values(r.routineChecklist||{}),g=>Object.values(g||{}).filter(Boolean).length)}
}
const metric=(l,v,u='')=>`<div><small>${l}</small><b dir="ltr">${v}</b> <small>${u}</small></div>`;
function detail(k){
 const s=stats(k),source=s.sync?'Apple Health · '+new Date(s.sync).toLocaleString('ar-SA-u-ca-gregory-nu-latn',{timeZone:'Asia/Riyadh',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):s.manual?'نشاط يدوي':'لا توجد قراءة نشاط لهذا اليوم';
 return `<div class="fi-metrics">${metric('الحرق النشط',num(s.cal),'سعرة')+metric('متوسط نبض التمرين',num(s.bpm),'ن/د')+metric('مدة جلسات FIIT',min(s.time),'د : ث')+metric('الكارديو المسجل',s.cardio||'—','د')+metric('دقائق النشاط',num(s.minutes),'د')+metric('الخطوات',num(s.steps))}</div>
 <small>${source} · الشرطة تعني عدم توفر سجل</small>
 <h3>${s.sets.length} حركات · ${s.count} مجموعات</h3>${s.sets.map(([n,rows])=>`<div class="line"><bdi>${esc(n)}</bdi><small dir="ltr">${rows.map(x=>num(x.weight)+' × '+num(x.reps)).join(' / ')}</small></div>`).join('')}
 <p>${s.sets.length?'الوزن بالكيلو × العدّات أو الثواني':s.cardio?'سُجّل كارديو فقط':'ما تسجّلت تمارين مقاومة'}${s.prep?' · '+s.prep+' حركات إحماء وقوام وتهدئة':''}</p>`
}
function show(k){
 report=k;const dlg=$('fi-report');dlg.innerHTML=`<div class="spread"><b>إحصائيات اليوم</b>${button('إغلاق',"document.getElementById('fi-report').close()")}</div><h2>${fmt(k)}</h2><div id="report-data">${detail(k)}</div>${button('مقارنة الأسبوع السابق',"FI.compare('"+k+"')",'primary')}`;
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;history(k)
}
function compare(k){$('fi-report').close();comparison=k;select('Progress')}
function strip(){
 const start=anchor||weekOf(day),end=weekEnd(start);
 return `<div class="spread week-title">${button('→',"FI.week(-7)") }<button class="link" onclick="FI.week(0)">${fmt(start,{day:'numeric',month:'short'})} – ${fmt(end,{day:'numeric',month:'short'})} · إحصائيات الأيام</button>${button('←',"FI.week(7)")}</div>
 <div class="days" style="--week-days:${weekLength(start)}">${Array.from({length:weekLength(start)},(_,i)=>{const k=shift(start,i),s=stats(k);return `<button class="${k===day?'focus':''}" aria-label="إحصائيات ${fmt(k)}" onclick="FI.show('${k}')"><small>${fmt(k,{weekday:'long'})}</small><b>${+k.slice(8)}</b><span data-cal="${k}">${s.cal==null?'—':Math.round(s.cal)}</span></button>`}).join('')}</div><div class="legend">السعرات النشطة لكل يوم</div>`
}
function week(step){const current=anchor||weekOf(day);anchor=step?(step>0?nextWeek(current):previousWeek(current)):weekOf(day);$('fi-week').innerHTML=strip();history(anchor)}
function updateHealth(){
 document.querySelectorAll('[data-cal]').forEach(el=>{const c=stats(el.dataset.cal).cal;el.textContent=c==null?'—':Math.round(c)});
 if($('report-data')&&report)$('report-data').innerHTML=detail(report);
 if($('fi-detail'))$('fi-detail').innerHTML=detail(comparison||day);
 if($('fi-peek'))$('fi-peek').innerHTML=peek()
}
const peek=()=>{const s=stats(day);return metric('الحرق النشط',num(s.cal),'سعرة')+metric('النبض',num(s.bpm),'ن/د')+metric('الكارديو',s.cardio||'—','د')};
function weekly(k){
 const start=weekOf(k),prev=previousWeek(start);
 const summarize=d=>{
 let a=Array.from({length:weekLength(d)},(_,i)=>stats(shift(d,i))),map=new Map;
 for(const s of a)for(const [name,rows] of s.sets){if(!map.has(name))map.set(name,[]);map.get(name).push(...rows)}
 return [a.filter(s=>s.count||s.cardio||s.time).length,sum(a,s=>s.count),sum(a,s=>s.cardio),min(sum(a,s=>s.time)),map]};
 let a=summarize(start),b=summarize(prev);
 const row=(x,y,z)=>`<div class="pair"><bdi>${x}</bdi><bdi dir="ltr">${y}</bdi><bdi dir="ltr">${z}</bdi></div>`;
 function best(t){if(!t)return '—';let r=t.reduce((a,b)=>+a.weight>+b.weight||(+a.weight===+b.weight&&+a.reps>+b.reps)?a:b);return num(r.weight)+' × '+num(r.reps)}
 const range=d=>d.slice(5).replace('-','/')+' – '+weekEnd(d).slice(5).replace('-','/');
 return `<section class="card"><div class="spread">${button('→',"FI.period(-7)")}<h2>مقارنة الأسابيع</h2>${button('←',"FI.period(7)")}</div>
 <p>${fmt(start,{weekday:'long'})} إلى ${fmt(weekEnd(start),{weekday:'long'})} · ${start===weekOf(when())?'هذا الأسبوع لم يكتمل':'حسب السجلات المتوفرة'}</p>
 ${row('الأسبوع',range(start),range(prev))}${['أيام التدريب','المجموعات','كارديو (د)','زمن FIIT (د:ث)'].map((l,i)=>row(l,a[i],b[i])).join('')}
 <h3>أفضل مجموعة لكل تمرين</h3><small>أعلى وزن × عدّات أو ثوانٍ · الشرطة لغياب السجل</small>
 ${Array.from(new Set([...a[4].keys(),...b[4].keys()])).map(n=>row(esc(n),best(a[4].get(n)),best(b[4].get(n)))).join('')||'<p>لم تُسجّل مجموعات في هذين الأسبوعين.</p>'}</section>`
}
function period(i){const start=weekOf(comparison||day);comparison=i>0?nextWeek(start):previousWeek(start);render();history(comparison)}
function progressPage(){
 const k=comparison||day;
 return `<div class="spread"><h1>التقدّم</h1>${idate(k,'FI.dateReport')}</div>${weekly(k)}<section class="card"><h2>${fmt(k)}</h2><div id="fi-detail">${detail(k)}</div></section>
 <h3>سجلات ${fmt(day)}</h3>${idate(day,'changeDay')}${fold('الوزن والقياسات والسجل',foSimpleRecords())+fold('النوم والاستشفاء',foSleepCard())+fold('تفاصيل النشاط',activityPanel())+fold('تقدّم الأوزان والاستمرارية',foOverload()+foConsistency())}`
}
function dateReport(k){comparison=k;render();history(k)}
function muscle(n){return (/triceps/i.test(n)?'تراي':/wrist/i.test(n)?'سواعد':/curl/i.test(n)?'باي':/shoulder|raise(?!.*calf)|fly/i.test(n)&&!/calf/i.test(n)?'كتف':/chest|push-up/i.test(n)?'صدر':/row|pulldown/i.test(n)?'ظهر':/calf/i.test(n)?'سمانة':/squat|extension/i.test(n)?'فخذ':/deadlift/i.test(n)?'خلفية وأرداف':'بطن')}
function steps(e,i,plan=false){
 const c=plan?0:length(w().sets[e.n]),full=c>=e.s;
 const inner=`<span class="index ${full?'ok':''}">${full?'✓':String(i+1).padStart(2,'0')}</span><span class="grow"><bdi>${esc(e.n)}</bdi><small>${muscle(e.n)} · <bdi dir="ltr">${e.s} × ${esc(e.r)}</bdi>${plan?' · '+foPrescribedLoad(e.n)+' كجم':''}</small></span>`;
 return plan?`<div class="move">${inner}${demo(e.n)}</div>`:`<button class="move" onclick="FI.open(${i})">${inner}<span class="ticks" aria-label="${c} من ${e.s}">${Array.from({length:e.s},(_,j)=>`<i class="${j<c?'filled':''}"></i>`).join('')}</span><span>‹</span></button>`
}
function planPage(){
 const first=weekOf(day);
 return `<h1>جدول التمارين</h1><p>اضغط اسم اليوم لمراجعة الخطة، أو التاريخ لعرض إحصائياتك.</p>${foWeekSelector()}<small>أوزان بداية مقترحة بالكيلو. الصفر لوزن الجسم.</small>${Array.from({length:weekLength(first)},(_,i)=>{const k=shift(first,i),n=fmt(k,{weekday:'long'}),p=planForDate(k)[new Date(k+'T12:00:00Z').getUTCDay()];
 return `<section class="planrow"><div class="spread"><b>${n}</b>${button('إحصائيات '+fmt(k,{day:'numeric',month:'short'}),"FI.show('"+k+"')",'link')}</div>${fold(title(p),p.ex.map((e,j)=>steps(e,j,true)).join('')+mdPlanPosture(p.name,k)+button('فتح سجل التمرين',"FI.chooseDate('"+k+"')"),p.ex.length+' تمارين · '+p.cardio+' د كارديو')}</section>`}).join('')}`
}
function chooseDate(k){if(liveSession.active&&k!==liveSession.day)return notice('أنه الجلسة الحالية قبل تغيير يوم التسجيل');if(k!==day){invalidate();draft='';photo=''}day=k;anchor='';comparison='';select('Today')}
function home(){
 const p=current(),r=mdDayRoutine(mdDayIndex()),post=mdPostureFor(p.name),count=sum(p.ex,e=>length(w().sets[e.n])),goal=sum(p.ex,e=>e.s),active=liveSession.active;
 const stage=(key,label,a,content)=>fold(label,content,`<bdi dir="ltr" data-md-progress="${key}">${mdStageProgress(key,a)}/${a.length}</bdi>`);
 return `<div id="fi-week">${strip()}</div>
 <section class="cover"><div class="eyebrow">${day===when()?'تمرين اليوم':fmt(day)} <i></i> ${p.cardio} د كارديو</div><h1>${title(p)}</h1>
 ${p.ex.length?`<p>${p.ex.length} تمارين · ${count} من ${goal} مجموعة</p>${button(active?'متابعة الجلسة ◀':count>=goal?'مراجعة التمارين':count?'استكمال التمرين ◀':'ابدأ التمرين ◀','FI.open()','primary')}`:button('عرض إحصائيات اليوم',"FI.show('"+day+"')",'primary')}</section>
 ${day!==when()?button('العودة لتاريخ اليوم','FI.resetDay()','link'):''}
 ${stage('warm','الإحماء',r.warm,mdStage('warm',r.warm,r.video))}
 <section id="madar-training">${p.ex.length?`<div class="spread"><h2>تمارين الجلسة</h2>${active?button('إنهاء الجلسة','FI.end()','link'):'<small>المجموعات</small>'}</div>${p.ex.map((e,i)=>steps(e,i)).join('')}`:''}</section>
 ${post.length?stage('posture','تمارين القوام',post,mdPosturePanel(post)):''}
 <details><summary>الكارديو <small>${w().cardio||0} / ${p.cardio} د</small></summary><div class="inside"><p>${esc(madarCardioAdvice(p))}</p><label>المدة بالدقائق<input id="cardio" type="number" min="0" max="1440" value="${w().cardio||0}"></label>${button('حفظ المدة','FI.cardio()','primary')}</div></details>
 ${stage('cool','الإطالات والتهدئة',r.cool,mdStage('cool',r.cool,null,!!post.length))}
 <button class="fi-metrics peek" id="fi-peek" onclick="FI.show('${day}')">${peek()}</button>
 ${button(w().done?'اكتمل اليوم ✓':'إنهاء اليوم','FI.end(true)','dark')}`
}

function open(i){
 const ex=current().ex;
 if(!ex.length)return;
 const first=ex.findIndex(e=>length(w().sets[e.n])<e.s);
 ix=i??(liveSession.active?ix:Math.max(first,0));edit=-1;adding=false;
 if(!liveSession.active&&first!==-1)begin();
 select('Exercise')
}
function begin(){
 if(liveSession.active)return;
 liveSession={active:true,paused:false,started:Date.now(),elapsed:0,day};
 clearInterval(liveTicker);liveTicker=setInterval(liveTick,1000)
}
function skip(){clearInterval(interval);interval=null;seconds=0;tick();window.madarRestFinished?.()}
function end(all=false){
 skip();
 if(liveSession.active)liveEnd();
 if(all)finish();else if(view!=='Today')select('Today')
}
function workout(){
 const e=current().ex[ix];if(!e)return home();
 const rows=w().sets[e.n]||[],saved=rows[edit],full=rows.length>=e.s,prior=previous(e.n),last=prior?data.workouts[prior].sets[e.n]:[],byTime=/sec|hold/i.test(e.r),unit=byTime?'ثوانٍ':'عدّات',next=current().ex[ix+1],paused=liveSession.paused;
 return `<div class="timer"><div class="spread"><button class="link" onclick="select('Today')">→ الجلسة</button><small>${ix+1} من ${current().ex.length}</small>${button('إنهاء','FI.end()','link')}</div>
 <div class="timing"><div><small>الراحة</small><strong id="clock" dir="ltr">${liveClock(seconds)}</strong></div><div><small>${paused?'متوقفة مؤقتًا':'مدة الجلسة'}</small><b id="live-elapsed" dir="ltr">${liveClock(liveElapsed())}</b></div>${liveSession.active?button(paused?'استئناف':'إيقاف مؤقت','livePause()'):'تَمّ'}</div>
 <div class="quick">${[30,60,90,120].map(t=>button(t+' ث','timer('+t+')')).join('')}${button('تخطّي','FI.skip()')}</div></div>
 <div class="spread"><small>${muscle(e.n)} · <bdi dir="ltr">${e.s} × ${esc(e.r)}</bdi></small>${demo(e.n)}</div>
 <h1 class="exname" dir="ltr">${esc(e.n)}</h1>
 <div class="previous">${last.length?`آخر جلسة · ${fmt(prior,{day:'numeric',month:'short'})}<strong dir="ltr">${last.map(r=>num(r.weight)+' × '+num(r.reps)).join('  /  ')}</strong>`:`أول تسجيل · الوزن المقترح ${foPrescribedLoad(e.n)||'وزن الجسم'} ${foPrescribedLoad(e.n)?'كجم':''}`}</div>
 <section class="card"><div class="spread"><h2>${saved?'تعديل المجموعة '+(edit+1):full&&!adding?'اكتمل التمرين ✓':'المجموعة '+(rows.length+1)}</h2><small>${rows.length} من ${e.s}</small></div>
 ${bar(rows.length,e.s)}
 ${!full||adding||saved?`<form onsubmit="event.preventDefault();FI.log()"><div class="grid">
 <label>الوزن (كجم)<input required id="weight" type="number" inputmode="decimal" min="0" max="1500" step="any" value="${Number(saved?.weight??foStartingWeight(e.n))}"></label>
 <label>${unit}${/side/.test(e.r)?' لكل جهة':''}<input required id="reps" type="number" inputmode="numeric" min="1" max="3600" value="${Number(saved?.reps??rows.at(-1)?.reps??last.at(-1)?.reps??parseInt(e.r))}"></label></div>
 <button class="primary">${saved?'حفظ التعديل':paused?'استئناف وتسجيل المجموعة':'تسجيل المجموعة ✓'}</button></form>${saved||adding?button('إلغاء','FI.changeSet(-1)','link'):''}`:button('＋ مجموعة إضافية','FI.changeSet(-2)')}
 ${rows.map((x,i)=>`<div class="line"><span>${i+1} ✓</span><bdi dir="ltr">${num(x.weight)} kg × ${num(x.reps)}${byTime?' s':''}</bdi>${button('تعديل','FI.changeSet('+i+')','link')}</div>`).join('')}</section>
 <div class="spread pager">${ix?button('السابق','FI.open('+(ix-1)+')'):''}${next?button('التالي · '+esc(next.n)+' ←','FI.open('+(ix+1)+')','dark'):button('العودة للجلسة',"select('Today')",'dark')}</div>`
}
function changeSet(i){edit=i;adding=i===-2;render();$('fi-scroll').scrollTo(0,0)}
function log(){
 const e=current().ex[ix],rows=w().sets[e.n]||[];
 if(edit>=0&&rows[edit]){
 rows[edit]={...rows[edit],reps:+$('reps').value,weight:+$('weight').value};save();changeSet(-1);return
 }
 if(rows.length>=e.s&&!adding)return;
 begin();if(liveSession.paused){liveSession.started=Date.now();liveSession.paused=false}
 edit=-1;adding=false;completeSet(ix);$('fi-scroll').scrollTo(0,0)
}
function cardio(){if($('cardio').reportValidity()&&$('cardio').value!=='')cardioSave()}
const labels={cal:'السعرات',protein:'البروتين',carbs:'الكارب',fat:'الدهون',fiber:'الألياف'};
const macro=t=>FiitFood.keys.map(k=>labels[k]+' '+num(t[k])+(k==='cal'?'':' جم')).join(' · ');
function preview(){
 if(!parsed)return '';
 return '<strong class="estimate-source">'+esc(parsed.source)+'</strong>'+parsed.parts.map((p,i)=>`<div class="line foodrow"><b>${esc(p.name)}</b><label><input type="number" min="0" max="5000" step="any" inputmode="decimal" aria-label="كمية ${esc(p.name)}" value="${p.grams}" oninput="FI.adjust(${i},this)">${p.unit}</label></div>`).join('')+
 `<p>${esc(parsed.notes.join(' '))}</p>`+(parsed.unknown.length?`<p class="warning">عدّل الوصف قبل الحفظ. لم أفهم «${esc(parsed.unknown.join('، '))}».</p>`:`<p id="macros">${macro(FiitFood.total(parsed.parts))}</p>${button('إضافة الوجبة','FI.add()','primary')}`)
}
function adjust(i,el){parsed.parts[i].grams=el.value!==''&&el.checkValidity()?+el.value:NaN;if($('macros'))$('macros').textContent=macro(FiitFood.total(parsed.parts))}
// Keep a photo in memory only, never include it in the synced meal payload.
const mealEndpoint=URL_+'/functions/v1/fiit-meal';
let photo='',preparing=false,revision=0,request=null,mealMessage='',statusText='',checking=false;
const mealErrors={
 setup:'مفتاح Gemini غير مفعّل. أضف GEMINI_API_KEY في أسرار Supabase ثم أعد المحاولة.',
 session:'انتهت صلاحية الدخول. أعد فتح FIIT لاستعادة الجلسة.',
 forbidden:'تحليل جيميناي متاح للحساب المخصّص فقط.',
 key:'تعذّر اعتماد مفتاح Gemini. تحقق من صلاحيته.',
 model:'مشروع Google لا يتيح نموذج Gemini بهذا المفتاح حاليًا.',
 google_request:'رفض Gemini صيغة الطلب. سأصلحها من الخادم.',
 google_500:'خادم Gemini أعاد خطأ 500. جرّب بعد قليل.',
 google_503:'خدمة Gemini غير متاحة مؤقتًا. جرّب بعد قليل.',
 quota:'رصيد Gemini API غير كافٍ.',
 billing:'حصة Gemini API غير كافية. تحقق من حدود الاستخدام.',
 project_spend_limit_exceeded:'بلغ مشروع Gemini حد الإنفاق المحدد له.',
 api_key_spend_limit_exceeded:'بلغ مفتاح API حد الإنفاق الشهري.',
 organization_spend_limit_exceeded:'بلغت مؤسستك في Gemini حد الإنفاق الشهري.',
 organization_usage_limit_exceeded:'بلغت مؤسستك حد الاستخدام المعتمد من Gemini.',
 unknown_limit:'وصل Groq إلى حد الاستخدام المجاني مؤقتًا. جرّب لاحقًا أو استخدم الحساب المحلي.',
 limit:'وصلت للحد المؤقت للطلبات. حاول لاحقًا.',
 busy:'فيه تحليل جارٍ. انتظر اكتماله قبل إرسال طلب آخر.',
 request:'تحقق من حجم الصورة وطول الوصف.',
 incomplete:'لم يكتمل التقدير. جرّب تقسيم الوجبة أو توضيح الكمية.',
 unavailable:'تأخر الرد أو تعذر الاتصال. لم تُضف أي وجبة.',
 provider:'تعذّر التحليل لدى Gemini. لم تُضف أي وجبة.'
};
function invalidate(){
 revision++;request?.abort();request=null;preparing=false;mealMessage='';parsed=null;
}
function mealPanel(){
 return `<div class="card fi-meal"><div class="spread"><h2>وش أكلت؟</h2><bdi class="astra-badge">Groq Free</bdi></div>
 <textarea id="describe" aria-label="وصف الوجبة" maxlength="1200" rows="3" oninput="FI.description(this.value)" placeholder="ثلاث بيضات مقلية بزيت خفيف مع توست بر وكوب عصير برتقال">${esc(draft)}</textarea>
 <div class="spread"><button type="button" class="soft attach" onclick="document.getElementById('meal-file').click()">＋ صورة وجبة أو ملصق</button>
 <input hidden type="file" id="meal-file" accept="image/*" onchange="FI.attach(this)">
 <button class="link" id="local-meal" onclick="FI.calculate()">حساب محلي</button></div>
 <div id="meal-photo"></div>
 <button id="astra-meal" class="dark" onclick="FI.analyze()">حلّل الوجبة بـ Groq</button>
 <p>عند التحليل يُرسل وصف الوجبة والصورة المرفقة فقط إلى Groq. راجع التقدير قبل الحفظ.</p>
 <div id="meal-state" aria-live="polite"></div><div id="estimate" aria-live="polite">${preview()}</div></div>`
}
function syncMeal(){
 if(!$('astra-meal'))return;
 const ai=$('astra-meal'),local=$('local-meal');
 ai.disabled=preparing||!!request;
 ai.textContent=preparing?'جارٍ تجهيز الصورة…':request?'جارٍ تحليل الوجبة…':'حلّل الوجبة عبر Groq';
 local.disabled=preparing||!!request||!!photo;
 local.title=photo?'أزل الصورة للحساب المحلي':'حساب النص دون اتصال بجيميناي';
 $('meal-photo').innerHTML=photo?`<div class="line"><img src="${photo}" alt="الصورة المرفقة">${button('إزالة الصورة','FI.removePhoto()','link')}</div>`:'';
 mealState()
}
function mealState(){
 const state=$('meal-state');if(!state)return;
 state.innerHTML=mealMessage?`<p class="warning">${esc(mealMessage)}</p>`:
   !parsed&&statusText?`<small>${esc(statusText)} ${button('تحقق مجددًا','FI.checkAI()','link')}</small>`:'';
}
async function checkAI(){
 if(checking)return;
 checking=true;
 try{
   const res=await fetch(mealEndpoint,{cache:'no-store',signal:AbortSignal.timeout(10000)});
   if(!res.ok)throw Error();
   statusText=(await res.json()).configured?'':mealErrors.setup
 }catch{statusText='تعذّر التحقق من اتصال جيميناي. الحساب المحلي متاح.'}
 finally{checking=false;mealState()}
}
function redrawEstimate(){if($('estimate'))$('estimate').innerHTML=preview();syncMeal()}
function description(txt){draft=txt;invalidate();redrawEstimate()}
function removePhoto(){invalidate();photo='';redrawEstimate()}
async function attach(field){
 const file=field.files?.[0];field.value='';if(!file)return;
 invalidate();photo='';preparing=true;const job=revision;redrawEstimate();
 const url=URL.createObjectURL(file);
 try{
   if(!file.type.startsWith('image/')||file.type==='image/svg+xml'||file.size>25*1024*1024)throw Error();
   const img=new Image();img.src=url;await img.decode();
   if(job!==revision)return;
   const canvas=document.createElement('canvas');
   for(const max of [1536,1200,900]){
     const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
     canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
     const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
     ctx.drawImage(img,0,0,canvas.width,canvas.height);
     const jpeg=canvas.toDataURL('image/jpeg',.84);
     if(jpeg.startsWith('data:image/jpeg;base64,')&&jpeg.length<2300000){photo=jpeg;break}
   }
   if(!photo)throw Error()
 }catch{if(job===revision)mealMessage='تعذر تجهيز الصورة. جرّب صورة أصغر أو لقطة شاشة واضحة.'}
 finally{URL.revokeObjectURL(url);if(job===revision){preparing=false;syncMeal()}}
}
async function analyze(){
 if(request||preparing)return;
 if(!draft.trim()&&!photo){mealMessage='اكتب وصفًا أو أرفق صورة أولًا.';mealState();return}
 invalidate();const job=revision,owner=uid,date=day,controller=new AbortController();request=controller;
 const timeout=setTimeout(()=>controller.abort(),115000);redrawEstimate();
 try{
   const res=await fetch(mealEndpoint,{method:'POST',headers:authHeader(),body:JSON.stringify({text:draft.trim(),image:photo}),signal:controller.signal});
   const answer=await res.json().catch(()=>({}));
   if(job!==revision||uid!==owner||day!==date)return;
   if(!res.ok){mealMessage=mealErrors[answer.code]||mealErrors[res.status===401?'session':'unavailable'];return}
   statusText='';
   if(answer.question){mealMessage=answer.question;return}
   if(answer.model!=='qwen/qwen3.8-27b'||!answer.parts?.length||
      !answer.parts.every(p=>['جم','مل'].includes(p.unit)&&Number.isFinite(p.grams)&&p.grams>0&&p.base===p.grams&&p.values?.length===5&&p.values.every(v=>Number.isFinite(v)&&v>=0)))throw Error();
   parsed={parts:answer.parts,notes:answer.notes||[],unknown:[],source:'Groq Free'}
 }catch{if(revision===job)mealMessage=mealErrors.unavailable}
 finally{clearTimeout(timeout);if(revision===job){request=null;redrawEstimate()}}
}
function calculate(){
 if(photo||request||preparing)return;
 if(!draft.trim())return $('describe').focus();
 invalidate();parsed=FiitFood.parse(draft);parsed.source='الحاسبة المحلية';redrawEstimate()
}
function add(){
 if(!parsed||parsed.unknown.length||draftDay!==day)return;
 if(parsed.parts.some(p=>!Number.isFinite(p.grams))||!parsed.parts.some(p=>p.grams>0))return notice('راجع الكميات قبل الحفظ');
 const meal={name:draft.trim()||parsed.parts.filter(p=>p.grams>0).map(p=>p.name).join("، "),source:parsed.source,...FiitFood.total(parsed.parts),estimate:parsed.parts.filter(p=>p.grams>0).map(({name,grams,unit})=>({name,grams,unit}))};
 n().meals.push(meal);draft='';photo='';invalidate();save();render();notice('أُضيفت الوجبة · '+meal.cal+' سعرة')
}
function foodPage(){
 if(draftDay!==day){draftDay=day;draft='';photo='';invalidate()}
 const a=n(),g=data.goals,tot=Object.fromEntries(FiitFood.keys.map(k=>[k,sum(a.meals,x=>x[k])]));
 return `<div class="spread"><h1>الغذاء</h1>${idate(day,'changeDay')}</div>
 ${mealPanel()}
 <div class="balance"><small>${tot.cal>g.cal?'فوق الهدف':'المتبقي اليوم'}</small><h1>${num(Math.abs(g.cal-tot.cal))} سعرة</h1>${bar(tot.cal,g.cal)}<p>تناولت ${num(tot.cal)} من ${num(g.cal)} سعرة</p></div>
 <div class="card">${FiitFood.keys.slice(1).map(k=>`<div class="spread"><b>${labels[k]}</b><bdi dir="ltr">${num(tot[k])} / ${num(g[k])} g</bdi></div>${bar(tot[k],g[k])}`).join('')}
 <div class="spread"><b>الماء · ${num(a.water)} مل</b>${button('＋ 250','addWater(250)')+button('− 250','addWater(-250)')}</div>${bar(a.water,g.water)}</div>
 <h2>وجبات اليوم</h2>${a.meals.map((m,i)=>`<div class="card"><b>${esc(m.name)}</b>${m.source?'<small>'+esc(m.source)+'</small>':''}<p>${(m.estimate||[]).map(p=>esc(p.name)+' '+num(p.grams)+' '+esc(p.unit)).join('، ')}</p><small>${macro(m)}</small><div class="spread">${button('حفظ بالمفضلة','foStoreMeal('+i+')','link')+button('حذف','delMeal('+i+')','link')}</div></div>`).join('')||'<p>ما سجّلت وجبات لهذا اليوم.</p>'}
 ${fold('الوجبات المحفوظة',(data.savedMeals||[]).map((m,i)=>button('＋ '+esc(m.name)+' · '+num(m.cal),'foSavedMeal('+i+')')).join('')||'احفظ وجبة من قائمة اليوم لتكرارها.')}
 ${fold('إدخال يدوي من الملصق الغذائي',`<label>الصنف<input id="food"></label><div class="grid">${FiitFood.keys.map(k=>`<label>${labels[k]}<input type="number" min="0" id="m_${k}"></label>`).join('')}</div>${button('إضافة','addMeal()','primary')}`)}`
}
const previousRender=render,oldHealth=window.madarUpdateHealth;
window.madarUpdateHealth=()=>{oldHealth?.();updateHealth()};
today=home;exercise=workout;nutrition=foodPage;progress=progressPage;foPlanDashboard=planPage;
authUI=()=>`<section class="cover login"><div class="eyebrow">FIIT &nbsp; / &nbsp; TRAINING</div><h1>جاهز للتمرين؟</h1><p>جدولك وسجلّك في مكان واحد.</p></section>
 <form class="card" onsubmit="event.preventDefault();login(false)"><h2>تسجيل الدخول</h2>
 <label>البريد الإلكتروني<input required dir="ltr" id="email" autocomplete="email" type="email"></label><label>كلمة المرور<input dir="ltr" id="password" required minlength="6" autocomplete="current-password" type="password"></label>
 <button class="primary">دخول</button></form>${button('إنشاء حساب','login(true)','dark')}`;
changeDay=k=>{if(!k||!/^\d{4}-\d{2}-\d{2}$/.test(k))return;
 if(liveSession.active&&liveSession.day!==k){render();return notice('أنه الجلسة قبل تغيير التاريخ')}
 if(k!==day){invalidate();draft='';photo=''}day=k;anchor='';comparison='';render();history(k)};
render=function(){
 previousRender();document.body.dataset.screen=uid?view:'Login';
 if(!uid)return;
 if(view==='Nutrition'){syncMeal();checkAI()}
 if(view==='Exercise')tick();
 if(view==='Today')history(anchor||day);
 if(view==='Progress')history(comparison||day);
 if(view==='Settings')$('app').querySelectorAll('.card').forEach(c=>{if(!c.closest('details'))c.dir='auto'});
};
const resetDay=()=>chooseDate(when());
return {open,end,changeSet,log,skip,show,compare,week,period,dateReport,chooseDate,resetDay,description,calculate,adjust,add,attach,removePhoto,analyze,checkAI,cardio,stats,weekly}
})();

// No sign-in DOM (or autofill targets) until session restoration has settled.
(async function launch(){
 function retry(message){
   if(!$('launch-note'))return;
   $('launch-note').textContent=message;
   $('retry-launch').hidden=false
 }
 const delayed=setTimeout(()=>retry('تأخر الاتصال. تقدر تنتظر أو تعيد المحاولة.'),15000);
 try{await restore()}
 catch{
   token='';uid='';
   retry('تعذر تحميل حسابك. تحقق من الاتصال ثم أعد المحاولة.');
   return
 }finally{clearTimeout(delayed)}
 render()
})();


// Contain a one-finger pull at either edge in installed iOS web apps.
// Never globally disable gestures: allow zoom, controls and ordinary scrolling.
(()=>{
 const pane=$('fi-scroll'), dialog=$('fi-report');
 let last=null,region=null;
 document.addEventListener('touchstart',e=>{
   last=e.touches.length===1?e.touches[0]:null;
   const target=e.target;
   if(!last||target.closest('input[type=range],select')){last=null;return}
   const field=target.closest('textarea');
   region=field&&field.scrollHeight>field.clientHeight?field:
     dialog.open?dialog:pane.contains(target)?pane:null;
 },{passive:true,capture:true});
 document.addEventListener('touchmove',e=>{
   if(e.touches.length!==1){last=null;return}
   if(!last)return;
   const t=e.touches[0],dy=last.clientY-t.clientY,dx=last.clientX-t.clientX;
   last=t;
   if(!e.cancelable||Math.abs(dx)>Math.abs(dy)||!dy)return;
   const limit=region?region.scrollHeight-region.clientHeight:0;
   if(limit<=0){e.preventDefault();return}
   const pos=region.scrollTop;
   if((dy<0&&pos<=0.5)||(dy>0&&pos>=limit-0.5)){
     e.preventDefault();
     region.scrollTop=dy<0?0:limit;
   }
 },{passive:false,capture:true});
 // When the software keyboard covers part of the layout keep active fields reachable.
 const vv=window.visualViewport;
 if(vv){
   let pending=false;
   function fit(){
     pending=false;
     const active=document.activeElement;
     const keyboard=vv.scale===1&&active?.matches('input,textarea,select')&&vv.height<document.documentElement.clientHeight-90;
     if(keyboard){
       document.body.style.height=vv.height+'px';
       if(pane.contains(active)){
         const box=active.getBoundingClientRect(),bounds=pane.getBoundingClientRect();
         const top=pane.querySelector('.timer')?.getBoundingClientRect().bottom||bounds.top;
         if(box.bottom>bounds.bottom||box.top<top)active.scrollIntoView({block:'nearest'});
       }
     }else document.body.style.removeProperty('height');
   }
   function schedule(){if(!pending){pending=true;requestAnimationFrame(fit)}}
   vv.addEventListener('resize',schedule);
   document.addEventListener('focusin',schedule);
   document.addEventListener('focusout',schedule);
 }
})();
