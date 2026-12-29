/* المرشد الأكاديمي — واجهة كاملة: طالب / معيد / دكتور */
(function(){
"use strict";
var D=window.DATA, GP=D.gradePoints, BY={}, PASS={};
D.courses.forEach(function(c){BY[c.code]=c;});
Object.keys(GP).forEach(function(g){PASS[g]=GP[g]>0;});
var PASSWORD="Delta@2026", CAP=18, CAP_PROB=12, MAX_COURSES=7;
var S={user:null,sel:null,filter:"all",cases:D.cases.slice(),audit:D.audit.slice(),view:null};

/* ---------- helpers ---------- */
function el(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(m){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m];});}
function n1(x){return (Math.round(x*10)/10).toFixed(1);}
function n2(x){return (Math.round(x*100)/100).toFixed(2);}
function toast(msg){var t=el("toast");t.textContent=msg;t.className="toast on";setTimeout(function(){t.className="toast";},2200);}
function now(){var d=new Date();function p(n){return n<10?"0"+n:""+n;}return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes());}
function attemptedHours(st){return st.completed.reduce(function(a,r){return a+BY[r.c].hours;},0);}
function hoursOf(st){return st.completed.reduce(function(a,r){return a+(PASS[r.g]?BY[r.c].hours:0);},0);}
function cgpaOf(st){var h=attemptedHours(st);if(!h)return 0;return st.completed.reduce(function(a,r){return a+GP[r.g]*BY[r.c].hours;},0)/h;}
function planOf(st){var common=[],tr=[];
 D.courses.forEach(function(c){if(c.track===null&&c.kind!=="university-elective")common.push(c.code);if(c.track===st.track)tr.push(c.code);});
 return common.concat(st.electives||[],tr);}
function doneMap(st){var m={};st.completed.forEach(function(r){m[r.c]=r.g;});return m;}
function passedSet(st){var s={};st.completed.forEach(function(r){if(PASS[r.g])s[r.c]=1;});return s;}
function remainingOf(st){var d=passedSet(st);st.current.forEach(function(c){d[c.c]=1;});return planOf(st).filter(function(c){return !d[c];});}
function eligible(st,code){var p=passedSet(st);return (BY[code].pre||[]).every(function(x){return p[x];});}
function expGrade(c){
 var s=c.mid*0.5+c.quiz*0.3+c.att*0.2;
 var bands=[[93,"A"],[88,"A-"],[83,"B+"],[77,"B"],[72,"B-"],[66,"C+"],[60,"C"],[55,"C-"],[50,"D+"],[45,"D"]];
 for(var i=0;i<bands.length;i++){if(s>=bands[i][0])return bands[i][1];}
 return "F";}
function riskReasons(st){
 var out=[],cg=cgpaOf(st);
 st.current.forEach(function(c){var lo=Math.min(c.mid,c.quiz);if(lo<50)out.push(BY[c.c].ar+" : ميدتيرم "+c.mid+"% وكويز "+c.quiz+"% — تحت حد النجاح");});
 if(cg<2.0)out.push("المعدل التراكمي "+n2(cg)+" تحت حد المراقبة الأكاديمية 2.00");
 if(st.failed.length)out.push("مقررات شايلها: "+st.failed.map(function(c){return BY[c].ar;}).join("، "));
 if(st.current.length&&st.current.every(function(c){return c.att<75;}))out.push("نسبة حضور منخفضة في أغلب المقررات");
 if(!out.length)out.push("لا توجد إشارات خطر في بيانات هذا الترم");
 return out;}

function scoreOf(c){return c.mid*0.5+c.quiz*0.3+c.att*0.2;}
function computeRisk(st){
 if(!st.current.length)return cgpaOf(st)<2?0.5:0.08;
 var sc=st.current.map(scoreOf);
 var avg=sc.reduce(function(a,b){return a+b;},0)/sc.length, worst=Math.min.apply(null,sc);
 var r=0.6*(1-avg/100)+0.4*(1-worst/100);
 if(cgpaOf(st)<2.0)r+=0.12;
 if(st.failed.length)r+=0.05;
 return Math.max(0.02,Math.min(0.97,Math.round(r*1000)/1000));}
/* ---------- login ---------- */
function renderLogin(){
 var html='<div class="login">'+
 '<div class="brand"><div class="crest">م</div>'+
 '<div class="k">جامعة الدلتا — كلية الذكاء الاصطناعي</div>'+
 '<h1>المرشد الأكاديمي</h1>'+
 '<div class="s">نظام التسجيل والمتابعة الأكاديمية — طالب / معيد / دكتور</div></div>'+
 '<form class="card" id="loginform">'+
 '<div class="field"><label for="uid">الرقم الجامعي أو كود المستخدم</label>'+
 '<input id="uid" name="uid" inputmode="text" autocomplete="username" placeholder="مثال: 4241001 أو TA1001" required></div>'+
 '<div class="field"><label for="pwd">كلمة المرور</label>'+
 '<input id="pwd" name="pwd" type="password" autocomplete="current-password" placeholder="••••••••" required></div>'+
 '<div id="loginerr" class="err hidden"></div>'+
 '<button class="btn" type="submit">دخول</button>'+
 '</form>'+
 '<div class="demo"><div class="small muted" style="margin-bottom:6px">حسابات التجربة (النظام كامل بالبيانات):</div>'+
 '<div class="row"><span>طالب</span><span><code>4241001</code> <code>'+PASSWORD+'</code></span></div>'+
 '<div class="row"><span>معيد</span><span><code>TA1001</code> <code>'+PASSWORD+'</code></span></div>'+
 '<div class="row"><span>دكتور</span><span><code>DOC1001</code> <code>'+PASSWORD+'</code></span></div>'+
 '</div></div>';
 el("app").innerHTML=html;
 el("loginform").addEventListener("submit",function(e){
  e.preventDefault();
  var uid=(el("uid").value||"").trim().toUpperCase(), pwd=el("pwd").value||"";
  var err=el("loginerr");
  var st=D.students.filter(function(s){return s.id===uid;})[0];
  var ta=D.advisors.filter(function(a){return a.id===uid;})[0];
  var doc=D.doctors.filter(function(d){return d.id===uid;})[0];
  if(!st&&!ta&&!doc){err.textContent="الرقم غير موجود في النظام. راجع الرقم الجامعي أو كود المستخدم.";err.classList.remove("hidden");return;}
  if(pwd!==PASSWORD){err.textContent="كلمة المرور غير صحيحة.";err.classList.remove("hidden");return;}
  S.user = st?{role:"student",id:st.id,name:st.name}:ta?{role:"ta",id:ta.id,name:ta.name}:{role:"doctor",id:doc.id,name:doc.name};
  try{localStorage.setItem("adv_user",JSON.stringify(S.user));}catch(e){}
  location.hash = "#/"+S.user.role;
  render();
 });
}

/* ---------- shell ---------- */
var NAV={
 student:[["overview","نظرة","◧"],["plan","التسجيل","▤"],["whatif","ماذا لو","◈"],["grad","التخرج","✦"],["record","سجلي","▦"]],
 ta:[["students","الطلاب","◧"],["cases","الحالات","▤"],["audit","التدقيق","▦"]],
 doctor:[["overview","الكلية","◧"],["courses","المقررات","▤"],["advisors","المعيدون","◈"],["rules","اللائحة","✦"]]
};
function shell(section,body){
 var role=S.user.role, navs=NAV[role]||[];
 var nav=navs.map(function(n){
  var on=(section===n[0])?" on":"";
  return '<a class="'+on.trim()+'" href="#/'+role+'/'+n[0]+'"><span class="g">'+n[2]+'</span>'+n[1]+'</a>';
 }).join("");
 var sub = role==="student"? "طالب — المستوى "+curStudent().level : role==="ta"? "معيد — قسم الذكاء الاصطناعي" : "دكتور — منسق البرنامج";
 return '<div class="topbar"><div class="avatar">'+esc(S.user.name.trim().charAt(0))+'</div>'+
  '<div class="who"><b>'+esc(S.user.name)+'</b><span>'+esc(S.user.id)+' · '+sub+'</span></div>'+
  '<button class="iconbtn" id="logout">خروج</button></div>'+
  '<div class="tabs2">'+navs.map(function(n){return '<a class="'+(section===n[0]?"on":"")+'" href="#/'+role+'/'+n[0]+'">'+n[1]+'</a>';}).join("")+'</div>'+
  body+
  '<div class="foot">المرشد الأكاديمي — مشروع AI317<br>كلية الذكاء الاصطناعي، جامعة الدلتا</div>'+
  '<div class="nav">'+nav+'</div>';
}
function curStudent(){return D.students.filter(function(s){return s.id===S.user.id;})[0];}

/* ---------- router ---------- */
function render(){
 D.students.forEach(function(x){x.risk=computeRisk(x);});
 var h=(location.hash||"#/").replace(/^#\/?/,"");
 var parts=h.split("/").filter(Boolean);
 var role=parts[0]||"";
 if(!S.user){
  try{var raw=localStorage.getItem("adv_user");if(raw)S.user=JSON.parse(raw);}catch(e){}
 }
 if(!S.user){renderLogin();return;}
 if(role!==S.user.role){renderLogin();return;}
 var section=parts[1]||(NAV[S.user.role][0][0]);
 var body="";
 if(S.user.role==="student")body=studentView(section,parts[2]);
 else if(S.user.role==="ta")body=taView(section,parts[2]);
 else body=doctorView(section,parts[2]);
 el("app").innerHTML=shell(section,body);
 var lo=el("logout"); if(lo)lo.addEventListener("click",function(){S.user=null;try{localStorage.removeItem("adv_user");}catch(e){}location.hash="#/";render();});
 window.scrollTo(0,0);
}
window.addEventListener("hashchange",function(){render();});
document.addEventListener("DOMContentLoaded",function(){render();});

/* ================= STUDENT ================= */
var BIND=null;
function standingBadge(st){
 var cg=cgpaOf(st);
 if(cg<2.0)return '<span class="badge bad">مراقبة أكاديمية</span>';
 if(cg<2.4)return '<span class="badge warn">إنذار</span>';
 if(cg>=3.3)return '<span class="badge good">متفوق</span>';
 return '<span class="badge good">وضع جيد</span>';}
function riskTier(r){return r>=0.55?"bad":r>=0.3?"warn":"good";}
function riskLabel(r){return r>=0.55?"خطر مرتفع":r>=0.3?"يحتاج متابعة":"مستقر";}

function studentOverview(st){
 var cg=cgpaOf(st), hrs=hoursOf(st), cur=st.current.reduce(function(a,c){return a+BY[c.c].hours;},0);
 var adv=D.advisors.filter(function(a){return a.id===st.advisor;})[0]||{name:"—",email:"",title:""};
 var rows=st.current.map(function(c){var b=BY[c.c];
  return "<tr><td>"+esc(b.ar)+"<div class='tiny muted'>"+b.code+" · "+b.hours+" ساعات</div></td>"+
   "<td class='c'>"+c.mid+"%</td><td class='c'>"+c.quiz+"%</td><td class='c'>"+c.att+"%</td>"+
   "<td class='c'><b>"+expGrade(c)+"</b></td></tr>";}).join("");
 if(!rows)rows="<tr><td colspan='4' class='empty'>مفيش مقررات مسجّلة في الترم الحالي</td></tr>";
 var warn = cg<2.0?'<div class="warnbox" style="margin-bottom:12px">أنت تحت المراقبة الأكاديمية. الحد الأقصى للتسجيل 12 ساعة، ومحتاج معدل 2.00 على الأقل للخروج منها.</div>':
   (cg<2.4?'<div class="note" style="margin-bottom:12px">معدلك قريب من حد المراقبة (2.00). راجع خطة التسجيل قبل ما تختار.</div>':"");
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>حسابي</h2></div>'+
  '<div class="sheet">'+
   '<div class="rowline" style="margin-bottom:10px"><div class="avatar" style="width:46px;height:46px">'+esc(st.name.trim().charAt(0))+'</div>'+
   '<div class="grow"><div class="t">'+esc(st.name)+'</div><div class="s">'+esc(st.id)+' · المستوى '+st.level+' · مسار '+esc(D.tracks[st.track].ar)+'</div></div>'+standingBadge(st)+'</div>'+
   warn+
   '<div class="stat">'+
    '<div class="b"><div class="l">المعدل التراكمي</div><div class="v">'+n2(cg)+'</div></div>'+
    '<div class="b"><div class="l">الساعات المنجزة</div><div class="v">'+hrs+'<span class="u">/142</span></div></div>'+
    '<div class="b"><div class="l">ساعات الترم</div><div class="v">'+cur+'</div></div>'+
    '<div class="b"><div class="l">حالة الخطر</div><div class="v" style="font-size:19px;font-family:inherit">'+riskLabel(st.risk)+'</div></div>'+
   '</div>'+
   '<div class="bar '+(cg<2.0?"bad":cg<2.4?"warn":"")+'"><i style="width:'+Math.round(hrs/142*100)+'%"></i></div>'+
   '<div class="tiny muted" style="margin-top:6px">أنجزت '+Math.round(hrs/142*100)+'% من ساعات التخرج</div>'+
  '</div></div>'+

 '<div class="sec"><div class="hd"><span class="n">٢</span><h2>الترم الحالي</h2></div><div class="card flush"><div class="scroll"><table>'+
  '<thead><tr><th>المقرر</th><th class="c">ميدتيرم</th><th class="c">كويز</th><th class="c">حضور</th><th class="c">متوقع</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'+
  '<div class="tiny muted" style="margin:8px 4px 0">التقدير المتوقع محسوب من الميدتيرم والكويز والحضور، وليس درجة نهائية.</div></div>'+

 '<div class="sec"><div class="hd"><span class="n">٣</span><h2>المرشد المسؤول</h2></div><div class="sheet">'+
  '<div class="kv"><span>الاسم</span><b>'+esc(adv.name)+'</b></div>'+
  '<div class="kv"><span>الصفة</span><span>'+esc(adv.title)+'</span></div>'+
  '<div class="kv"><span>البريد</span><span dir="ltr">'+esc(adv.email)+'</span></div>'+
  '<div class="spacer"></div><button class="btn ghost" id="reqmeet">طلب مقابلة مع المرشد</button>'+
 '</div></div>';
}

function nextTermPlan(st){
 var cap=cgpaOf(st)<2.0?CAP_PROB:CAP;
 var rem=remainingOf(st).filter(function(c){return eligible(st,c);});
 var fl={};st.failed.forEach(function(c){fl[c]=1;});
 rem.sort(function(a,b){return (fl[b]?1:0)-(fl[a]?1:0)||BY[a].level-BY[b].level||BY[a].code.localeCompare(BY[b].code);});
 var picked=[],h=0;
 rem.forEach(function(c){if(picked.length>=MAX_COURSES)return;if(h+BY[c].hours<=cap){picked.push(c);h+=BY[c].hours;}});
 var blocked=remainingOf(st).filter(function(c){return !eligible(st,c);}).map(function(c){
  var miss=(BY[c].pre||[]).filter(function(p){return !passedSet(st)[p];}).map(function(p){return BY[p].ar;});
  return {code:c,miss:miss};});
 return {picked:picked,hours:h,cap:cap,blocked:blocked};}

function studentPlan(st){
 var p=nextTermPlan(st);
 var rows=p.picked.map(function(c){var b=BY[c.c]||BY[c];b=BY[c];
  return "<tr><td>"+esc(b.ar)+"<div class='tiny muted'>"+b.code+" · مستوى "+b.level+"</div></td><td class='c'>"+b.hours+"</td><td class='c'><span class='badge good'>المتطلب سابق متحقق</span></td></tr>";}).join("");
 if(!rows)rows="<tr><td colspan='3' class='empty'>مفيش مقررات متاحة للتسجيل</td></tr>";
 var bl=p.blocked.slice(0,10).map(function(x){var b=BY[x.code];
  return "<li><div class='t'>"+esc(b.ar)+" <span class='tiny muted'>"+b.code+"</span></div><div class='s'>ناقص: "+esc(x.miss.join("، ")||"—")+"</div></li>";}).join("");
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>خطة الترم القادم</h2></div>'+
  '<div class="sheet" style="margin-bottom:12px"><div class="stat">'+
   '<div class="b"><div class="l">مقررات مقترحة</div><div class="v">'+p.picked.length+'</div></div>'+
   '<div class="b"><div class="l">ساعات</div><div class="v">'+p.hours+'<span class="u">/'+p.cap+'</span></div></div>'+
  '</div><div class="tiny muted" style="margin-top:8px">الحد الأقصى '+(p.cap===12?"12 ساعة (مراقبة أكاديمية)":"18 ساعة")+' و7 مقررات في الترم، والترتيب حسب المتطلبات السابقة في اللائحة.</div></div>'+
  '<div class="card flush"><div class="scroll"><table><thead><tr><th>المقرر</th><th class="c">ساعات</th><th class="c">الحالة</th></tr></thead><tbody>'+rows+'</tbody></table></div></div></div>'+
 '<div class="sec"><div class="hd"><span class="n">٢</span><h2>مقررات موقوفة عليك</h2></div><div class="sheet"><ul class="list">'+(bl||"<li class='empty'>مفيش مقررات موقوفة</li>")+'</ul></div></div>';
}

function studentWhatIf(st){
 var opts=Object.keys(GP).map(function(g){return '<option value="'+g+'">'+g+'</option>';}).join("");
 var cur=st.completed.reduce(function(a,r){return a+GP[r.g]*BY[r.c].hours;},0), hrs=hoursOf(st);
 var boxes=st.current.map(function(c,i){
  return '<div class="field"><label>'+esc(BY[c.c].ar)+' — متوقع دلوقتي: '+expGrade(c)+'</label>'+
   '<select data-wi="'+i+'">'+Object.keys(GP).map(function(g){return '<option value="'+g+'"'+(g===expGrade(c)?" selected":"")+'>'+g+'</option>';}).join("")+'</select></div>';}).join("");
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>لو الدرجات طلعت كذا؟</h2></div><div class="sheet">'+
  '<div class="tiny muted" style="margin-bottom:10px">غيّر التقدير المتوقع لأي مقرر وشوف المعدل الجديد على طول. الحساب على 4 نقاط.</div>'+
  boxes+
  '<div class="okbox" id="wiout">المعدل المتوقع: '+n2(cgpaOf(st))+'</div></div></div>'+
 '<div class="sec"><div class="hd"><span class="n">٢</span><h2>عايز أوصل لمعدل معين</h2></div><div class="sheet">'+
  '<div class="field"><label>المعدل المستهدف</label><input id="target" type="number" step="0.05" min="0" max="4" value="'+Math.min(4,Math.round((cgpaOf(st)+0.2)*100)/100)+'" inputmode="decimal"></div>'+
  '<div id="targetout" class="note">—</div></div></div>';
}

function studentGrad(st){
 var rem=remainingOf(st), h=rem.reduce(function(a,c){return a+BY[c].hours;},0);
 var terms=Math.ceil(h/16);
 var byLevel={};rem.forEach(function(c){var l=BY[c].level;(byLevel[l]=byLevel[l]||[]).push(c);});
 var rows="";
 Object.keys(byLevel).sort().forEach(function(l){
  byLevel[l].forEach(function(c){var b=BY[c],ok=eligible(st,c);
   rows+="<tr><td>"+esc(b.ar)+"<div class='tiny muted'>"+b.code+"</div></td><td class='c'>"+b.hours+"</td><td class='c'>"+l+"</td><td class='c'>"+
   (st.failed.indexOf(c)>=0?"<span class='badge bad'>إعادة</span>":ok?"<span class='badge good'>متاح</span>":"<span class='badge warn'>متطلب ناقص</span>")+"</td></tr>";});
 });
 if(!rows)rows="<tr><td colspan='4' class='empty'>مبروك — مفيش مقررات متبقية</td></tr>";
 var yr=new Date().getFullYear();
 var termNow=1;
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>طريق التخرج</h2></div><div class="sheet">'+
  '<div class="stat">'+
   '<div class="b"><div class="l">ساعات متبقية</div><div class="v">'+h+'</div></div>'+
   '<div class="b"><div class="l">مقررات متبقية</div><div class="v">'+rem.length+'</div></div>'+
   '<div class="b"><div class="l">ترمات متوقعة</div><div class="v">'+terms+'</div></div>'+
   '<div class="b"><div class="l">توقع التخرج</div><div class="v" style="font-size:16px;font-family:inherit">ربيع '+(yr+Math.ceil(terms/2))+'/'+(yr+Math.ceil(terms/2)+1)+'</div></div>'+
  '</div>'+
  '<div class="note" style="margin-top:12px">الحساب على 16 ساعة في الترم مع احتساب الترم الصيفي. مشروع التخرج (1) و(2) لازم يكونوا في ترمين مختلفين.</div>'+
 '</div></div>'+
 '<div class="sec"><div class="hd"><span class="n">٢</span><h2>المقررات المتبقية</h2></div><div class="card flush"><div class="scroll"><table>'+
  '<thead><tr><th>المقرر</th><th class="c">ساعات</th><th class="c">مستوى</th><th class="c">التسجيل</th></tr></thead><tbody>'+rows+'</tbody></table></div></div></div>';
}

function studentRecord(st){
 var rows=st.completed.slice().sort(function(a,b){return a.t<b.t?-1:1;}).map(function(r){var b=BY[r.c];
  return "<tr><td>"+esc(b.ar)+"<div class='tiny muted'>"+b.code+"</div></td><td class='c'>"+r.t+"</td><td class='c'>"+b.hours+"</td><td class='c'><b>"+r.g+"</b></td><td class='c'>"+n2(GP[r.g])+"</td></tr>";}).join("");
 var hrs=hoursOf(st);
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>السجل الأكاديمي</h2></div>'+
  '<div class="sheet" style="margin-bottom:12px"><div class="stat">'+
   '<div class="b"><div class="l">المعدل</div><div class="v">'+n2(cgpaOf(st))+'</div></div>'+
   '<div class="b"><div class="l">ساعات مكتسبة</div><div class="v">'+hrs+'</div></div>'+
   '<div class="b"><div class="l">مقررات نجحتها</div><div class="v">'+st.completed.filter(function(r){return PASS[r.g];}).length+'</div></div>'+
   '<div class="b"><div class="l">مقررات شايلها</div><div class="v">'+st.failed.length+'</div></div>'+
  '</div></div>'+
  '<div class="card flush"><div class="scroll"><table><thead><tr><th>المقرر</th><th class="c">الترم</th><th class="c">ساعات</th><th class="c">تقدير</th><th class="c">نقاط</th></tr></thead><tbody>'+rows+'</tbody></table></div></div></div>';
}

function studentView(section){
 var st=curStudent();
 if(!st)return '<div class="empty">الطالب غير موجود</div>';
 var body = section==="plan"?studentPlan(st): section==="whatif"?studentWhatIf(st):
   section==="grad"?studentGrad(st): section==="record"?studentRecord(st): studentOverview(st);
 BIND=function(){
  var rm=el("reqmeet");
  if(rm)rm.addEventListener("click",function(){
   S.audit.unshift({at:now(),actor:st.id,action:"طلب مقابلة",student:st.id});
   toast("تم إرسال طلب المقابلة للمرشد "+st.advisor);
  });
  var sels=document.querySelectorAll("[data-wi]");
  function recalc(){
   var add=0,addH=0;
   sels.forEach(function(s){var i=+s.getAttribute("data-wi"),c=st.current[i];add+=GP[s.value]*BY[c.c].hours;addH+=BY[c.c].hours;});
   var base=st.completed.reduce(function(a,r){return a+GP[r.g]*BY[r.c].hours;},0),h=hoursOf(st);
   var g=(base+add)/(h+addH);
   var out=el("wiout");if(out)out.textContent="المعدل المتوقع: "+n2(g)+" (كان "+n2(cgpaOf(st))+")";
  }
  sels.forEach(function(s){s.addEventListener("change",recalc);});
  if(sels.length)recalc();
  var tg=el("target");
  if(tg){
   function tt(){
    var target=parseFloat(tg.value||"0");
    var base=st.completed.reduce(function(a,r){return a+GP[r.g]*BY[r.c].hours;},0),h=hoursOf(st);
    var curH=st.current.reduce(function(a,c){return a+BY[c.c].hours;},0);
    var need=(target*(h+curH)-base)/curH;
    var out=el("targetout");
    if(!curH){out.textContent="مفيش مقررات في الترم الحالي.";return;}
    if(need>4)out.innerHTML="<b>مش ممكن في ترم واحد.</b> محتاج متوسط "+n2(need)+" نقطة في الترم ده، والحد الأقصى 4.00. أعلى معدل ممكن توصله: <b>"+n2((base+4*curH)/(h+curH))+"</b>";
    else if(need<=0)out.innerHTML="الهدف متحقق بالفعل — أي نجاح في الترم بيحافظ عليه.";
    else out.innerHTML="محتاج متوسط <b>"+n2(need)+"</b> نقطة في مقررات الترم ("+(need>=3.7?"يعني A وA- تقريبا":need>=3.0?"يعني B+ ومستقر":"ممكن بـC+ وB")+").";
   }
   tg.addEventListener("input",tt);tt();
  }
 };
 return body;
}

/* ================= TA ================= */
function myStudents(){
 var all=D.students.filter(function(s){return s.advisor===S.user.id;});
 return all;}
function taStudents(){
 var mine=myStudents(), consented=mine.filter(function(s){return s.consent;});
 var f=S.filter;
 var list=consented.filter(function(s){
  if(f==="risk")return s.risk>=0.55;
  if(f==="probation")return cgpaOf(s)<2.0;
  if(f==="follow")return s.risk>=0.3&&s.risk<0.55;
  return true;});
 list.sort(function(a,b){return b.risk-a.risk;});
 var pending=mine.length-consented.length;
 var rows=list.map(function(s){
  var cg=cgpaOf(s);
  return '<a href="#/ta/students/'+s.id+'" style="text-decoration:none;color:inherit"><li><div class="rowline">'+
   '<div class="grow"><div class="t">'+esc(s.name)+'</div><div class="s">'+esc(s.id)+' · مستوى '+s.level+' · '+n2(cg)+' · '+s.current.length+' مقررات</div>'+
   '<div class="bar '+riskTier(s.risk)+'" style="margin-top:6px"><i style="width:'+Math.round(s.risk*100)+'%"></i></div></div>'+
   '<span class="badge '+riskTier(s.risk)+'">'+riskLabel(s.risk)+'</span></div></li></a>';}).join("");
 if(!rows)rows='<li class="empty">مفيش طلاب في التصنيف ده</li>';
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>طلابي</h2></div>'+
  '<div class="sheet" style="margin-bottom:12px"><div class="stat">'+
   '<div class="b"><div class="l">إجمالي طلابي</div><div class="v">'+mine.length+'</div></div>'+
   '<div class="b"><div class="l">خطر مرتفع</div><div class="v">'+consented.filter(function(s){return s.risk>=0.55;}).length+'</div></div>'+
   '<div class="b"><div class="l">مراقبة أكاديمية</div><div class="v">'+consented.filter(function(s){return cgpaOf(s)<2.0;}).length+'</div></div>'+
   '<div class="b"><div class="l">بانتظار الموافقة</div><div class="v">'+pending+'</div></div>'+
  '</div></div>'+
  '<div class="chiprow">'+
   chip("all","الكل")+chip("risk","خطر مرتفع")+chip("follow","يحتاج متابعة")+chip("probation","مراقبة")+
  '</div>'+
  '<div class="sheet"><ul class="list">'+rows+'</ul></div>'+
  (pending?'<div class="note" style="margin-top:12px">'+pending+' طالب لسه ماوافقوش على ظهور سجلهم للمرشد، مش ظاهرين في القائمة.</div>':"")+
  '</div>';
}
function chip(v,label){return '<button class="chip'+(S.filter===v?" on":"")+'" data-filter="'+v+'">'+label+'</button>';}

function taStudentDetail(id){
 var s=D.students.filter(function(x){return x.id===id;})[0];
 if(!s)return '<div class="empty">الطالب غير موجود</div>';
 var cg=cgpaOf(s), hrs=hoursOf(s);
 var reasons=riskReasons(s).map(function(r){return "<li>"+esc(r)+"</li>";}).join("");
 var cur=s.current.map(function(c){return "<tr><td>"+esc(BY[c.c].ar)+"<div class='tiny muted'>"+c.c+"</div></td><td class='c'>"+c.mid+"%</td><td class='c'>"+c.quiz+"%</td><td class='c'>"+c.att+"%</td><td class='c'><b>"+expGrade(c)+"</b></td></tr>";}).join("");
 if(!cur)cur="<tr><td colspan='5' class='empty'>لا يوجد تسجيل حالي</td></tr>";
 var cs=S.cases.filter(function(c){return c.student===s.id;}).map(function(c){return "<li><div class='rowline'><div class='grow'><div class='t'>"+esc(c.kind)+"</div><div class='s'>"+c.id+" · "+c.opened+" · "+esc(c.note)+"</div></div><span class='badge neutral'>"+esc(c.state)+"</span></div></li>";}).join("");
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>ملف الطالب</h2></div><div class="sheet">'+
  '<div class="rowline" style="margin-bottom:10px"><div class="avatar" style="width:44px;height:44px">'+esc(s.name.trim().charAt(0))+'</div>'+
  '<div class="grow"><div class="t">'+esc(s.name)+'</div><div class="s">'+esc(s.id)+' · مستوى '+s.level+' · '+esc(D.tracks[s.track].ar)+'</div></div>'+
  '<span class="badge '+riskTier(s.risk)+'">'+riskLabel(s.risk)+'</span></div>'+
  '<div class="stat">'+
   '<div class="b"><div class="l">المعدل</div><div class="v">'+n2(cg)+'</div></div>'+
   '<div class="b"><div class="l">الساعات</div><div class="v">'+hrs+'<span class="u">/142</span></div></div>'+
   '<div class="b"><div class="l">درجة الخطر</div><div class="v">'+Math.round(s.risk*100)+'<span class="u">%</span></div></div>'+
   '<div class="b"><div class="l">شايل</div><div class="v">'+s.failed.length+'</div></div>'+
  '</div></div></div>'+
 '<div class="sec"><div class="hd"><span class="n">٢</span><h2>أسباب المتابعة</h2></div><div class="sheet"><ul class="list">'+reasons+'</ul></div></div>'+
 '<div class="sec"><div class="hd"><span class="n">٣</span><h2>الترم الحالي</h2></div><div class="card flush"><div class="scroll"><table><thead><tr><th>المقرر</th><th class="c">ميدتيرم</th><th class="c">كويز</th><th class="c">حضور</th><th class="c">متوقع</th></tr></thead><tbody>'+cur+'</tbody></table></div></div></div>'+
 '<div class="sec"><div class="hd"><span class="n">٤</span><h2>الحالات</h2></div><div class="sheet"><ul class="list">'+(cs||'<li class="empty">مفيش حالات مفتوحة</li>')+'</ul>'+
  '<div class="spacer"></div><button class="btn small" id="opencase">فتح حالة متابعة</button> '+
  '<button class="btn small ghost" id="sendalert">إرسال تنبيه للطالب</button></div></div>';
}

function taCases(){
 var f=S.filter;
 var list=S.cases.filter(function(c){return f==="all"||c.state===f;});
 var rows=list.map(function(c){var s=D.students.filter(function(x){return x.id===c.student;})[0]||{name:"—"};
  return "<tr><td>"+esc(c.kind)+"<div class='tiny muted'>"+c.id+" · "+c.opened+"</div></td><td>"+esc(s.name)+"<div class='tiny muted'>"+c.student+"</div></td><td class='c'>"+esc(c.state)+"</td></tr>";}).join("");
 if(!rows)rows="<tr><td colspan='3' class='empty'>مفيش حالات</td></tr>";
 var states=["all","مفتوحة","قيد المتابعة","بانتظار الطالب","مغلقة"];
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>الحالات</h2></div>'+
  '<div class="chiprow">'+states.map(function(v){return '<button class="chip'+(f===v?" on":"")+'" data-filter="'+v+'">'+(v==="all"?"الكل":v)+'</button>';}).join("")+'</div>'+
  '<div class="card flush"><div class="scroll"><table><thead><tr><th>الحالة</th><th>الطالب</th><th class="c">الوضع</th></tr></thead><tbody>'+rows+'</tbody></table></div></div></div>';
}

function taAudit(){
 var rows=S.audit.slice(0,40).map(function(a){var s=D.students.filter(function(x){return x.id===a.student;})[0]||{name:"—"};
  return "<tr><td class='tiny'>"+a.at+"</td><td>"+esc(a.actor)+"</td><td>"+esc(a.action)+"</td><td>"+esc(s.name)+"</td></tr>";}).join("");
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>سجل التدقيق</h2></div>'+
  '<div class="note" style="margin-bottom:12px">كل فتح ملف أو تعديل خطة أو تنبيه بيتسجل هنا بالوقت والمنفذ.</div>'+
  '<div class="card flush"><div class="scroll"><table><thead><tr><th>الوقت</th><th>المنفذ</th><th>العملية</th><th>الطالب</th></tr></thead><tbody>'+rows+'</tbody></table></div></div></div>';
}

function taView(section,arg){
 if(section==="students"&&arg){
  BIND=function(){
   var o=el("opencase");
   if(o)o.addEventListener("click",function(){
    S.cases.unshift({id:"C-"+Math.floor(2700+Math.random()*200),student:arg,advisor:S.user.id,kind:"متابعة أكاديمية",state:"مفتوحة",opened:now().slice(0,10),note:"تم فتح الحالة من بوابة المعيد."});
    S.audit.unshift({at:now(),actor:S.user.id,action:"فتح حالة",student:arg});
    toast("تم فتح حالة متابعة");render();});
   var a=el("sendalert");
   if(a)a.addEventListener("click",function(){
    S.audit.unshift({at:now(),actor:S.user.id,action:"إرسال تنبيه",student:arg});
    toast("تم إرسال تنبيه للطالب");});
  };
  return taStudentDetail(arg);
 }
 BIND=function(){
  document.querySelectorAll("[data-filter]").forEach(function(b){
   b.addEventListener("click",function(){S.filter=b.getAttribute("data-filter");render();});});
 };
 if(section==="cases")return taCases();
 if(section==="audit")return taAudit();
 return taStudents();
}

/* ================= DOCTOR ================= */
function doctorStats(){
 var all=D.students, n=all.length;
 var avg=all.reduce(function(a,s){return a+cgpaOf(s);},0)/n;
 var risk=all.filter(function(s){return s.risk>=0.55;}).length;
 var prob=all.filter(function(s){return cgpaOf(s)<2.0;}).length;
 return {n:n,avg:avg,risk:risk,prob:prob};}
function doctorOverview(){
 var st=doctorStats();
 var byLevel=[1,2,3,4].map(function(l){
  var g=D.students.filter(function(s){return s.level===l;});
  var a=g.length?g.reduce(function(x,s){return x+cgpaOf(s);},0)/g.length:0;
  return {label:"المستوى "+l,count:g.length,avg:a};});
 var maxA=4;
 var bars=byLevel.map(function(b){
  return '<div class="hbar"><span class="lbl">'+b.label+' ('+b.count+')</span><span class="track"><i style="width:'+(b.avg/maxA*100)+'%"></i></span><span class="val">'+n2(b.avg)+'</span></div>';}).join("");
 var tracks=Object.keys(D.tracks).map(function(k){
  var g=D.students.filter(function(s){return s.track===k;});
  return '<div class="hbar"><span class="lbl">'+esc(D.tracks[k].ar)+'</span><span class="track"><i style="width:'+(g.length/st.n*100)+'%"></i></span><span class="val">'+g.length+'</span></div>';}).join("");
 var standing=[["good","وضع جيد"],["warn","إنذار"],["bad","مراقبة"]].map(function(x){
  var c=D.students.filter(function(s){var cg=cgpaOf(s);return x[0]==="bad"?cg<2.0:x[0]==="warn"?cg>=2.0&&cg<2.4:cg>=2.4;}).length;
  return '<div class="hbar"><span class="lbl">'+x[1]+'</span><span class="track"><i style="width:'+(c/st.n*100)+'%;background:var(--'+(x[0]==="bad"?"red":x[0]==="warn"?"amber":"teal2")+')"></i></span><span class="val">'+c+'</span></div>';}).join("");
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>مؤشرات الكلية</h2></div>'+
  '<div class="sheet"><div class="kpi">'+
   '<div class="b" style="border:1px solid var(--rule);border-radius:9px;padding:12px;background:var(--paper2)"><div class="l tiny muted">طلاب مسجلين</div><div class="v num" style="font-size:24px">'+st.n+'</div></div>'+
   '<div class="b" style="border:1px solid var(--rule);border-radius:9px;padding:12px;background:var(--paper2)"><div class="l tiny muted">متوسط المعدل</div><div class="v num" style="font-size:24px">'+n2(st.avg)+'</div></div>'+
   '<div class="b" style="border:1px solid var(--rule);border-radius:9px;padding:12px;background:var(--paper2)"><div class="l tiny muted">خطر مرتفع</div><div class="v num" style="font-size:24px;color:var(--red)">'+st.risk+'</div></div>'+
   '<div class="b" style="border:1px solid var(--rule);border-radius:9px;padding:12px;background:var(--paper2)"><div class="l tiny muted">مراقبة أكاديمية</div><div class="v num" style="font-size:24px;color:var(--amber)">'+st.prob+'</div></div>'+
  '</div></div></div>'+
 '<div class="sec"><div class="hd"><span class="n">٢</span><h2>المعدل حسب المستوى</h2></div><div class="sheet">'+bars+'</div></div>'+
 '<div class="sec"><div class="hd"><span class="n">٣</span><h2>التوزيع على المسارات</h2></div><div class="sheet">'+tracks+'</div></div>'+
 '<div class="sec"><div class="hd"><span class="n">٤</span><h2>الوضع الأكاديمي</h2></div><div class="sheet">'+standing+'</div></div>';
}
function courseStats(){
 var m={};
 D.students.forEach(function(s){s.completed.forEach(function(r){
  var k=r.c;m[k]=m[k]||{code:k,att:0,pass:0,fail:0,pts:0};
  m[k].att++;m[k].pts+=GP[r.g];if(PASS[r.g])m[k].pass++;else m[k].fail++;});});
 return Object.keys(m).map(function(k){var x=m[k];x.rate=x.pass/x.att;return x;})
  .filter(function(x){return x.att>=5;}).sort(function(a,b){return a.rate-b.rate;});}
function doctorCourses(){
 var cs=courseStats(), worst=cs.slice(0,12);
 var rows=worst.map(function(x){var b=BY[x.code];
  return "<tr><td>"+esc(b.ar)+"<div class='tiny muted'>"+x.code+"</div></td><td class='c'>"+x.att+"</td><td class='c'>"+x.fail+"</td><td class='c'><b>"+Math.round(x.rate*100)+"%</b></td><td class='c'>"+n2(x.pts/x.att)+"</td></tr>";}).join("");
 var total=cs.reduce(function(a,x){return a+x.att;},0), fails=cs.reduce(function(a,x){return a+x.fail;},0);
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>نسب النجاح</h2></div>'+
  '<div class="sheet" style="margin-bottom:12px"><div class="stat">'+
   '<div class="b"><div class="l">مقررات لها بيانات</div><div class="v">'+cs.length+'</div></div>'+
   '<div class="b"><div class="l">إجمالي المحاولات</div><div class="v">'+total+'</div></div>'+
   '<div class="b"><div class="l">نسبة الرسوب</div><div class="v">'+Math.round(fails/total*100)+'<span class="u">%</span></div></div>'+
  '</div></div>'+
  '<div class="card flush"><div class="scroll"><table><thead><tr><th>المقرر</th><th class="c">محاولات</th><th class="c">رسوب</th><th class="c">نجاح</th><th class="c">متوسط</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'+
  '<div class="tiny muted" style="margin:8px 4px">مرتبة من أقل نسبة نجاح. المقررات اللي فيها أقل من 5 محاولات مستبعدة.</div></div>';
}
function doctorAdvisors(){
 var rows=D.advisors.map(function(a){
  var g=D.students.filter(function(s){return s.advisor===a.id;});
  var risk=g.filter(function(s){return s.risk>=0.55;}).length;
  var prob=g.filter(function(s){return cgpaOf(s)<2.0;}).length;
  var cases=S.cases.filter(function(c){return c.advisor===a.id&&c.state!=="مغلقة";}).length;
  return "<tr><td>"+esc(a.name)+"<div class='tiny muted'>"+a.id+"</div></td><td class='c'>"+g.length+"</td><td class='c'>"+risk+"</td><td class='c'>"+prob+"</td><td class='c'>"+cases+"</td></tr>";}).join("");
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>توزيع الحمل</h2></div>'+
  '<div class="card flush"><div class="scroll"><table><thead><tr><th>المعيد</th><th class="c">طلاب</th><th class="c">خطر</th><th class="c">مراقبة</th><th class="c">حالات</th></tr></thead><tbody>'+rows+'</tbody></table></div></div></div>';
}
function doctorRules(){
 var rows=D.rules.map(function(r){
  return '<li><div class="rowline"><div class="grow"><div class="t">'+esc(r.name)+'</div><div class="s">'+esc(r.text)+'</div></div>'+
   '<span class="badge neutral">'+esc(r.article)+' · '+esc(r.page)+'</span></div></li>';}).join("");
 return '<div class="sec"><div class="hd"><span class="n">١</span><h2>اللائحة كما يطبّقها النظام</h2></div>'+
  '<div class="sheet"><ul class="list">'+rows+'</ul></div>'+
  '<div class="note" style="margin-top:12px">كل قاعدة مربوطة بمادتها وصفحتها من لائحة الكلية 2021. ساعات التخرج 142 ساعة، والمقررات 67 مقررا بين إجباري واختياري.</div></div>';
}
function doctorView(section){
 BIND=null;
 if(section==="courses")return doctorCourses();
 if(section==="advisors")return doctorAdvisors();
 if(section==="rules")return doctorRules();
 return doctorOverview();
}

/* ---------- boot ---------- */
var _render=render;
render=function(){ _render(); if(typeof BIND==="function"){try{BIND();}catch(e){console.error(e);}} };
window.addEventListener("hashchange",function(){S.filter="all";});
render();
})();
