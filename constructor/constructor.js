(function(){'use strict';
var $=function(i){return document.getElementById(i)},fm=function(n){return Math.round(n).toLocaleString('ru-RU')},C=window.CATALOG,TR=window.TRAILERS,Y0=.5;
var S={tr:'std',items:[],ops:[],col:{body:'#26323f',awn:'#f2b705',txt:'#f2b705'},name:'STREET KITCHEN',water:120,curb:0,gvw:0,uid:1,sel:null,decal:null};
function cat(id){return C.filter(function(c){return c.id===id})[0]}
function T(){return TR[S.tr]}
function aw(it){return it.r%2?cat(it.c).d:cat(it.c).w}function ad(it){return it.r%2?cat(it.c).w:cat(it.c).d}
function rc(it){return {x0:it.x,z0:it.z,x1:it.x+aw(it),z1:it.z+ad(it)}}
function inter(a,b){var w=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0),h=Math.min(a.z1,b.z1)-Math.max(a.z0,b.z0);return w>.001&&h>.001?w*h:0}
function gap(a,b){var dx=Math.max(0,Math.max(a.x0,b.x0)-Math.min(a.x1,b.x1)),dz=Math.max(0,Math.max(a.z0,b.z0)-Math.min(a.z1,b.z1));return {dx:dx,dz:dz,d:Math.hypot(dx,dz)}}
function snap(v){return Math.round(v/.05)*.05}
/* ---------- состояние ---------- */
function reset(){var t=T();S.items=[];S.ops=[{id:'o1',t:'door',wall:'left',c:1.1,w:.8,awn:0,open:0,tg:0},{id:'o2',t:'win',wall:'front',c:t.L*.6,w:1.4,awn:1,open:0,tg:0}];S.curb=t.curb;S.gvw=t.gvw;S.uid=3}
function addItem(id,x,z,r){var c=cat(id),it={id:'i'+S.uid++,c:id,x:x,z:z,r:r||0,zone:'raw',open:0,tg:0};S.items.push(it);return it}
function free(it){var a=rc(it),t=T();if(a.x0<-.001||a.z0<-.001||a.x1>t.L+.001||a.z1>t.W+.001)return false;var c=cat(it.c);
 return S.items.every(function(o){if(o===it)return true;var co=cat(o.c);if(c.type==='hood'||co.type==='hood')return true;if(!!c.tab!==!!co.tab)return true;return !inter(a,rc(o))})}
function place(id){var c=cat(id),t=T(),it=addItem(id,0,0,0);
 if(c.type==='hood'){it.x=.6;it.z=t.W-.8;it.r=0}
 else if(c.tab){var tb=S.items.filter(function(o){return cat(o.c).type==='table'});
  for(var k=0;k<tb.length;k++){var b=rc(tb[k]);for(var x=b.x0;x<=b.x1-c.w+.001;x+=.05){for(var z=b.z0;z<=b.z1-c.d+.001;z+=.05){it.x=snap(x);it.z=snap(z);it.r=tb[k].r;if(onTbl(it,tb[k])&&free(it))return sel(it)}}}
  S.items.pop();msg('Сначала поставьте стол: настольное оборудование ставится на него');return}
 else{for(var z2=0;z2<=t.W;z2+=.05)for(var x2=0;x2<=t.L;x2+=.05){it.x=snap(x2);it.z=snap(z2);if(free(it))return sel(it)}S.items.pop();msg('Нет свободного места')}
 sel(it)}
function onTbl(it,tb){var a=rc(it),b=rc(tb);return inter(a,b)>=(a.x1-a.x0)*(a.z1-a.z0)*.95}
function sel(it){S.sel=it?it.id:null;panel();redraw()}
function msg(t){$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(msg.t);msg.t=setTimeout(function(){$('toast').classList.remove('on')},2600)}
/* ---------- проверки СанПиН / ХАССП ---------- */
function check(){var t=T(),R=[],it=S.items,n=function(ty){return it.filter(function(o){return cat(o.c).type===ty})},ops=S.ops;
 function E(x){R.push({l:'e',t:x})}function W(x){R.push({l:'w',t:x})}
 if(!n('hand').length)E('Нет раковины для рук: она обязательна в каждой зоне работы с пищей.');
 if(!n('sink').length)E('Нет моечной ванны: нужна минимум 2 секции для посуды и инвентаря.');
 if(!n('fridge').length)E('Нет холодильного оборудования для хранения сырья (+2…+6 °C).');
 if(!ops.some(function(o){return o.t==='win'}))E('Нет окна выдачи.');
 if(!ops.some(function(o){return o.t==='door'}))E('Нет двери для персонала: нужен вход и эвакуационный выход.');
 var heat=n('heat'),hoods=n('hood');
 heat.forEach(function(h){var a=rc(h),ok=hoods.some(function(d){return inter(a,rc(d))>=(a.x1-a.x0)*(a.z1-a.z0)*.7});if(!ok)E('«'+cat(h.c).name+'» не под вытяжным зонтом: тепловое оборудование должно быть полностью под зонтом.')});
 it.forEach(function(o){var c=cat(o.c),a=rc(o);
  if(a.x0<-.001||a.z0<-.001||a.x1>t.L+.001||a.z1>t.W+.001)E('«'+c.name+'» выходит за стенки прицепа.');
  if(c.tab&&!n('table').some(function(tb){return onTbl(o,tb)}))E('«'+c.name+'» нужно поставить на производственный стол.');
  if(c.type==='fridge'||c.type==='freezer')heat.forEach(function(h){if(gap(a,rc(h)).d<.3)W('Горячее оборудование ближе 30 см к холодильному шкафу: компрессор будет перегружен.')});
  S.items.forEach(function(p){if(p.id<=o.id&&p!==o)return;if(p===o)return;var cp=cat(p.c);if(!!c.tab!==!!cp.tab||c.type==='hood'||cp.type==='hood')return;if(inter(a,rc(p)))E('Оборудование пересекается: «'+c.name+'» и «'+cp.name+'».')})});
 /* проходы */
 var fl=it.filter(function(o){var c=cat(o.c);return !c.tab&&c.type!=='hood'});
 fl.forEach(function(a,i){fl.slice(i+1).forEach(function(b){var A=rc(a),B=rc(b),ox=Math.min(A.x1,B.x1)-Math.max(A.x0,B.x0);if(ox<=.1)return;var g=Math.max(A.z0,B.z0)-Math.min(A.z1,B.z1);if(g>=-.001&&g<.795)(g<.595?E:W)('Узкий проход '+Math.round(g*100)+' см между «'+cat(a.c).name+'» и «'+cat(b.c).name+'»: нужно не меньше 80 см.')})});
 ops.filter(function(o){return o.t==='door'}).forEach(function(d){var r=doorRect(d);fl.forEach(function(o){if(inter(r,rc(o)))E('Перед дверью стоит «'+cat(o.c).name+'»: проход к двери должен быть свободен.')})});
 /* сырьё рядом с готовым */
 var tbs=n('table');tbs.forEach(function(a,i){tbs.slice(i+1).forEach(function(b){if(a.zone!==b.zone&&gap(rc(a),rc(b)).d<.4)W('Стол «сырьё» стоит вплотную к столу «готовое» (меньше 40 см): риск перекрёстного загрязнения.')})});
 var raw=tbs.filter(function(o){return o.zone==='raw'}),rd=tbs.filter(function(o){return o.zone==='ready'});
 if(tbs.length&&(!raw.length||!rd.length))W('Разделите столы по зонам: нужен стол «сырьё» и стол «готовое» (выберите зону в свойствах стола).');
 /* раковина рядом с работой */
 n('hand').forEach(function(h){var hc=rc(h);if(heat.length&&heat.every(function(x){return gap(hc,rc(x)).d>3}))W('Рукомойник дальше 3 м от тепловой линии: персоналу неудобно мыть руки.')});
 var kw=it.reduce(function(s,o){return s+cat(o.c).kw},0);if(kw>7)W('Суммарная мощность '+kw.toFixed(1)+' кВт: нужно подключение 380 В или распределение нагрузки.');
 var wt=weight();if(wt.pay<0)E('Перегруз: оборудование и вода тяжелее допустимой нагрузки прицепа на '+fm(-wt.pay)+' кг.');
 if(wt.tp<4||wt.tp>10)W('Нагрузка на сцепку '+wt.tp.toFixed(1).replace('.',',')+'% от массы (≈'+fm(wt.tk)+' кг): ориентир 4–10%. Сместите тяжёлое оборудование '+(wt.tp<4?'вперёд (к дышлу)':'назад')+'.');
 var seen={};R=R.filter(function(r){var k=r.l+r.t;if(seen[k])return false;seen[k]=1;return true});return {R:R,kw:kw,wt:wt}}
function doorRect(d){var t=T(),h=d.w/2,D=.7;if(d.wall==='left')return {x0:0,x1:D,z0:d.c-h,z1:d.c+h};if(d.wall==='right')return {x0:t.L-D,x1:t.L,z0:d.c-h,z1:d.c+h};if(d.wall==='back')return {x0:d.c-h,x1:d.c+h,z0:0,z1:D};return {x0:d.c-h,x1:d.c+h,z0:t.W-D,z1:t.W}}
function weight(){var t=T(),H=1,A=t.axle*t.L+H,tot=0,mom=0;function add(w,x){tot+=w;mom+=w*(A-(x+H))}
 add(S.curb,t.L/2);S.items.forEach(function(o){add(cat(o.c).kg,o.x+aw(o)/2)});add(S.water,t.L*.5);
 var eq=S.items.reduce(function(s,o){return s+cat(o.c).kg},0),pay=S.gvw-S.curb-eq-S.water,tk=mom/A;return {tot:tot,eq:eq,pay:pay,tk:tk,tp:tot?tk/tot*100:0}}
function cost(){var e=S.items.reduce(function(s,o){return s+cat(o.c).price},0),r=Math.round(e*.1);return {e:e,r:r,tr:T().price}}
/* ---------- отчёт ---------- */
function report(){var c=check(),k=cost(),w=c.wt,errs=c.R.filter(function(r){return r.l==='e'}).length,wr=c.R.length-errs;
 var h='<div class="sum '+(errs?'bad':wr?'mid':'ok')+'">'+(errs?'Есть нарушения: '+errs:wr?'Нарушений нет, замечаний: '+wr:'Нарушений и замечаний нет')+'</div><ul class="iss">'+c.R.map(function(r){return '<li class="'+r.l+'">'+(r.l==='e'?'Ошибка: ':'Замечание: ')+r.t+'</li>'}).join('')+'</ul>';
 h+='<h4>Вес</h4><div class="cr"><span>Прицеп (снаряжённый)</span><b>'+fm(S.curb)+' кг</b></div><div class="cr"><span>Оборудование</span><b>'+fm(w.eq)+' кг</b></div><div class="cr"><span>Вода и запас продуктов</span><b>'+fm(S.water)+' кг</b></div><div class="cr tot"><span>Общая масса / допустимая</span><b class="'+(w.pay<0?'neg':'pos')+'">'+fm(w.tot)+' / '+fm(S.gvw)+' кг</b></div><div class="cr"><span>Остаток грузоподъёмности</span><b>'+fm(w.pay)+' кг</b></div><div class="cr"><span>Нагрузка на сцепку</span><b>≈ '+fm(w.tk)+' кг ('+w.tp.toFixed(1).replace('.',',')+'%)</b></div><div class="cr"><span>Мощность</span><b>'+c.kw.toFixed(1).replace('.',',')+' кВт</b></div>';
 h+='<h4>Стоимость, ориентировочно</h4><div class="cr"><span>Прицеп</span><b>'+fm(k.tr)+' ₽</b></div><div class="cr"><span>Оборудование по прайсам</span><b>'+fm(k.e)+' ₽</b></div><div class="cr"><span>Запас на доставку и колебания цен (10%)</span><b>'+fm(k.r)+' ₽</b></div><div class="cr tot"><span>Итого</span><b>'+fm(k.tr+k.e+k.r)+' ₽</b></div>';
 $('rep').innerHTML=h}
function panel(){var it=S.items.filter(function(o){return o.id===S.sel})[0],op=S.ops.filter(function(o){return o.id===S.sel})[0],p=$('props'),h='';
 if(it){var c=cat(it.c);h='<b>'+c.name+'</b><div class="mut">'+Math.round(c.w*1000)+'×'+Math.round(c.d*1000)+'×'+Math.round(c.h*1000)+' мм, '+c.kg+(c.est?' (≈)':'')+' кг'+(c.kw?', '+c.kw+' кВт':'')+', '+fm(c.price)+' ₽</div><div class="mut">'+c.note+' · <a href="'+c.url+'" target="_blank" rel="noopener">источник цены</a></div><div class="row"><button id="bR">Повернуть</button><button id="bD">Удалить</button>'+(c.door?'<button id="bO">Открыть дверь</button>':'')+'</div>';
  if(c.type==='table')h+='<label>Зона стола <select id="zn"><option value="raw"'+(it.zone==='raw'?' selected':'')+'>сырьё</option><option value="ready"'+(it.zone==='ready'?' selected':'')+'>готовое</option></select></label>'}
 else if(op){h='<b>'+(op.t==='win'?'Окно':'Дверь')+'</b><label>Ширина, м <input id="ow" type="number" step=".1" min=".5" max="3" value="'+op.w+'"></label><label>Стена <select id="owl">'+['front:выдача','back:задняя','left:левая','right:правая'].map(function(s){var a=s.split(':');return '<option value="'+a[0]+'"'+(op.wall===a[0]?' selected':'')+'>'+a[1]+'</option>'}).join('')+'</select></label>'+(op.t==='win'?'<label><input id="oa" type="checkbox"'+(op.awn?' checked':'')+'> навес</label>':'')+'<div class="row"><button id="bD">Удалить</button><button id="bO">Открыть</button></div><div class="mut">Перетащите на плане, чтобы переместить.</div>'}
 else h='<div class="mut">Выберите предмет на плане, чтобы изменить или удалить его.</div>';
 p.innerHTML=h;var g=function(i,f){var e=$(i);if(e)e.onclick=f};
 g('bR',function(){rot(it)});g('bD',function(){if(it)S.items.splice(S.items.indexOf(it),1);else if(op)S.ops.splice(S.ops.indexOf(op),1);S.sel=null;panel();redraw()});g('bO',function(){var o=it||op;o.tg=o.tg?0:1});
 if($('zn'))$('zn').onchange=function(){it.zone=this.value;redraw()};
 if($('ow'))$('ow').onchange=function(){op.w=Math.max(.5,+this.value||op.w);clampOp(op);redraw()};
 if($('owl'))$('owl').onchange=function(){op.wall=this.value;clampOp(op);redraw()};if($('oa'))$('oa').onchange=function(){op.awn=this.checked?1:0;redraw()}}
function rot(it){var cx=it.x+aw(it)/2,cz=it.z+ad(it)/2;it.r=(it.r+1)%4;it.x=snap(cx-aw(it)/2);it.z=snap(cz-ad(it)/2);redraw();panel()}
function wlen(w){return w==='front'||w==='back'?T().L:T().W}
function clampOp(o){var l=wlen(o.wall);o.c=Math.max(o.w/2,Math.min(l-o.w/2,o.c))}
/* ---------- план (2D) ---------- */
var pc=$('plan'),px=pc.getContext('2d'),PS=1,POX=0,POY=0,drag=null;
function drawPlan(){var t=T(),dpr=Math.min(2,devicePixelRatio||1),w=pc.clientWidth,h=pc.clientHeight;if(pc.width!==w*dpr||pc.height!==h*dpr){pc.width=w*dpr;pc.height=h*dpr}px.setTransform(dpr,0,0,dpr,0,0);px.clearRect(0,0,w,h);
 PS=Math.min((w-80)/t.L,(h-80)/t.W);POX=(w-t.L*PS)/2;POY=(h-t.W*PS)/2;var X=function(x){return POX+x*PS},Z=function(z){return POY+z*PS};
 px.fillStyle='#0b1c2c';px.fillRect(X(0),Z(0),t.L*PS,t.W*PS);px.strokeStyle='rgba(120,160,200,.18)';px.lineWidth=1;for(var x=0;x<=t.L+.001;x+=.5){px.beginPath();px.moveTo(X(x),Z(0));px.lineTo(X(x),Z(t.W));px.stroke()}for(var z=0;z<=t.W+.001;z+=.5){px.beginPath();px.moveTo(X(0),Z(z));px.lineTo(X(t.L),Z(z));px.stroke()}
 px.strokeStyle='#cfe3f5';px.lineWidth=4;px.strokeRect(X(0),Z(0),t.L*PS,t.W*PS);
 S.ops.forEach(function(o){var r=opRect(o);px.fillStyle=o.t==='win'?'#5fd0a0':'#f2b705';var a=Math.max(8,.1*PS);px.fillRect(X(r.x0)-(o.wall==='left'?a/2:0),Z(r.z0)-(o.wall==='back'?a/2:0),(r.x1-r.x0)*PS+(o.wall==='left'||o.wall==='right'?a:0),(r.z1-r.z0)*PS+(o.wall==='back'||o.wall==='front'?a:0));if(o.id===S.sel){px.strokeStyle='#fff';px.lineWidth=2;px.strokeRect(X(r.x0)-6,Z(r.z0)-6,(r.x1-r.x0)*PS+12,(r.z1-r.z0)*PS+12)}
  px.fillStyle='#fff';px.font='600 11px Onest,sans-serif';px.textAlign='center';px.fillText(o.t==='win'?'окно':'дверь',X((r.x0+r.x1)/2),Z((r.z0+r.z1)/2)+(o.wall==='front'?22:o.wall==='back'?-12:4))});
 var order=S.items.slice().sort(function(a,b){var A=cat(a.c),B=cat(b.c);return (A.type==='hood'?2:A.tab?1:0)-(B.type==='hood'?2:B.tab?1:0)});
 order.forEach(function(o){var c=cat(o.c),r=rc(o),bad=!free(o);px.save();px.globalAlpha=c.type==='hood'?.35:1;px.fillStyle=c.color;px.fillRect(X(r.x0),Z(r.z0),(r.x1-r.x0)*PS,(r.z1-r.z0)*PS);px.restore();
  px.lineWidth=o.id===S.sel?3:1.5;px.strokeStyle=bad?'#ff4d4d':o.id===S.sel?'#fff':c.type==='hood'?'#f2b705':'rgba(0,0,0,.45)';if(c.type==='hood')px.setLineDash([6,4]);px.strokeRect(X(r.x0),Z(r.z0),(r.x1-r.x0)*PS,(r.z1-r.z0)*PS);px.setLineDash([]);
  px.fillStyle=c.type==='table'||c.type==='sink'?'#14202e':'#fff';px.font='600 10px Onest,sans-serif';px.textAlign='center';var lbl=c.name.replace(/^(Шкаф холодильный|Шкаф морозильный|Жарочная поверхность|Гриль контактный|Фритюрница|Ванна моечная|Стол производственный|Рукомойник|Зонт вытяжной пристенный)\s*/,'');px.fillText(c.type==='table'?(o.zone==='raw'?'стол: сырьё':'стол: готовое'):lbl.slice(0,18),X((r.x0+r.x1)/2),Z((r.z0+r.z1)/2)+3);
  if(c.type==='table'){px.fillStyle=o.zone==='raw'?'#d6342c':'#2e9e5b';px.fillRect(X(r.x0),Z(r.z0),6,(r.z1-r.z0)*PS)}
  /* фронт предмета */var fx=(r.x0+r.x1)/2,fz=(r.z0+r.z1)/2,dx=[0,-1,0,1][o.r],dz=[1,0,-1,0][o.r];px.strokeStyle='#ffe27a';px.lineWidth=3;px.beginPath();px.moveTo(X(fx+dx*(aw(o)/2-.0)-dz*.12*0),Z(fz+dz*(ad(o)/2)));px.lineTo(X(fx+dx*(aw(o)/2)),Z(fz+dz*(ad(o)/2)));px.stroke()});
 px.fillStyle='#9fc0dc';px.font='12px Onest,sans-serif';px.textAlign='left';px.fillText(t.L.toFixed(2)+' × '+t.W.toFixed(2)+' м (внутри). Тяните предметы мышью, шаг 5 см. Жёлтая метка: фронт предмета.',10,16);px.fillText('Окно выдачи: нижняя стена ↓  Вход: левая стена',10,h-8)}
function opRect(o){var h=o.w/2,t=T(),a=.0;if(o.wall==='front')return {x0:o.c-h,x1:o.c+h,z0:t.W,z1:t.W};if(o.wall==='back')return {x0:o.c-h,x1:o.c+h,z0:0,z1:0};if(o.wall==='left')return {x0:0,x1:0,z0:o.c-h,z1:o.c+h};return {x0:t.L,x1:t.L,z0:o.c-h,z1:o.c+h}}
function hit(mx,my){var x=(mx-POX)/PS,z=(my-POY)/PS,best=null,pr=-1;S.ops.forEach(function(o){var r=opRect(o),m=.18;if(x>=r.x0-m&&x<=r.x1+m&&z>=r.z0-m&&z<=r.z1+m){best=o;pr=9}});if(best)return best;
 S.items.forEach(function(o){var c=cat(o.c),r=rc(o),p=c.type==='hood'?0:c.tab?2:1;if(x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1&&p>pr){best=o;pr=p}});return best}
pc.addEventListener('pointerdown',function(e){var b=pc.getBoundingClientRect(),o=hit(e.clientX-b.left,e.clientY-b.top);if(!o){sel(null);return}S.sel=o.id;panel();drag={o:o,sx:e.clientX,sy:e.clientY,mv:0,ox:o.x,oz:o.z,oc:o.c};pc.setPointerCapture(e.pointerId);redraw()});
pc.addEventListener('pointermove',function(e){if(!drag)return;var b=pc.getBoundingClientRect(),o=drag.o,dx=(e.clientX-drag.sx)/PS,dz=(e.clientY-drag.sy)/PS;drag.mv=1;var t=T();
 if(o.t){var mx=(e.clientX-b.left-POX)/PS,mz=(e.clientY-b.top-POY)/PS,d=[mz,t.W-mz,mx,t.L-mx],mi=d.indexOf(Math.min.apply(null,d));o.wall=['back','front','left','right'][mi];o.c=snap(o.wall==='front'||o.wall==='back'?mx:mz);clampOp(o)}
 else{o.x=snap(Math.max(0,Math.min(t.L-aw(o),drag.ox+dx)));o.z=snap(Math.max(0,Math.min(t.W-ad(o),drag.oz+dz)))}redraw()});
['pointerup','pointercancel'].forEach(function(n){pc.addEventListener(n,function(){if(drag&&drag.o.t)panel();drag=null;redraw()})});
document.addEventListener('keydown',function(e){if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;var it=S.items.filter(function(o){return o.id===S.sel})[0];if(e.key==='r'||e.key==='к'){if(it)rot(it)}if((e.key==='Delete'||e.key==='Backspace')&&S.sel){var b=$('bD');if(b)b.click()}
 if(fpv){var s=.15,f=[-Math.sin(yaw),Math.cos(yaw)],r2=[Math.cos(yaw),Math.sin(yaw)];if(e.key==='w'||e.key==='ArrowUp'){P[0]+=f[0]*s;P[2]+=f[1]*s}if(e.key==='s'||e.key==='ArrowDown'){P[0]-=f[0]*s;P[2]-=f[1]*s}if(e.key==='d'||e.key==='ArrowRight'){P[0]+=r2[0]*s;P[2]+=r2[1]*s}if(e.key==='a'||e.key==='ArrowLeft'){P[0]-=r2[0]*s;P[2]-=r2[1]*s}}});
/* ---------- 3D ---------- */
var cv=$('c3d'),cx=cv.getContext('2d'),yaw=Math.PI-.55,pit=.38,zoom=1,inside=false,fpv=false,auto=true,P=[1,1.6,1],drag3=null,faces=[],hits=[],imgs={};
function hx(c){return [parseInt(c.substr(1,2),16),parseInt(c.substr(3,2),16),parseInt(c.substr(5,2),16)]}
function mk(p,c,t,o){var f={p:p,c:c,t:t};for(var k in o)f[k]=o[k];faces.push(f);return f}
function bx(x,y,z,w,h,d,col,t,o){var v=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]],ct=[x+w/2,y+h/2,z+d/2],c=hx(col);[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]].forEach(function(f){var p=f.map(function(i){return v[i]}),fc=[0,1,2].map(function(a){return (p[0][a]+p[2][a])/2});mk(p,c,t,Object.assign({n:[fc[0]-ct[0],fc[1]-ct[1],fc[2]-ct[2]]},o||{}))})}
function lbox(it,lx,ly,lz,w,h,d,col,t,o){var c=cat(it.c),cxw=it.x+aw(it)/2,czw=it.z+ad(it)/2,R=it.r,ch=hx(col);function W(a,b,cc){var u=a-c.w/2,v=cc-c.d/2,uu,vv;if(R===0){uu=u;vv=v}else if(R===1){uu=-v;vv=u}else if(R===2){uu=-u;vv=-v}else{uu=v;vv=-u}return [cxw+uu,b,czw+vv]}
 var v=[[lx,ly,lz],[lx+w,ly,lz],[lx+w,ly+h,lz],[lx,ly+h,lz],[lx,ly,lz+d],[lx+w,ly,lz+d],[lx+w,ly+h,lz+d],[lx,ly+h,lz+d]].map(function(q){return W(q[0],q[1],q[2])}),ct=W(lx+w/2,ly+h/2,lz+d/2);
 [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]].forEach(function(f){var p=f.map(function(i){return v[i]}),fc=[0,1,2].map(function(a){return (p[0][a]+p[2][a])/2});mk(p,ch,t,Object.assign({n:[fc[0]-ct[0],fc[1]-ct[1],fc[2]-ct[2]]},o))});
 return W}
function build(){faces=[];var t=T(),L=t.L,Wd=t.W,H=t.H,k=S.col,wall=k.body;
 bx(-.05,Y0-.08,-.05,L+.1,.08,Wd+.1,'#6f7a87','ext');bx(0,Y0-.001,0,L,.001,Wd,'#9aa3ad','floor');
 /* стены с проёмами */
 ['back','front','left','right'].forEach(function(w){var ops=S.ops.filter(function(o){return o.wall===w}).sort(function(a,b){return a.c-b.c}),len=wlen(w),cur=0;
  function seg(a,b,y0,y1,tag,extra){if(b-a<.01||y1-y0<.01)return;for(var s=a;s<b-.001;s+=.9){var e=Math.min(b,s+.9);wb(w,s,e,y0,y1,tag,extra)}}
  ops.forEach(function(o){var a=o.c-o.w/2,b=o.c+o.w/2,wy0=o.t==='win'?1.05:0,wy1=o.t==='win'?1.85:2.05;seg(cur,a,0,H,'shell');seg(a,b,0,wy0,'shell');seg(a,b,wy1,H,'shell');cur=b;opening(o,w,a,b,wy0,wy1)});seg(cur,len,0,H,'shell')});
 bx(-.07,Y0+H,-.07,L+.14,.07,Wd+.14,'#c9d3de','roof');
 /* навесы, вывеска, колёса, дышло */
 S.ops.forEach(function(o){if(o.t==='win'&&o.awn){var o2=awn(o)}});
 var ax=t.axle*L;[ax,ax+.75].forEach(function(x){[-.18,Wd+.02].forEach(function(z){wheel(x,.32,z,.32,.16)})});bx(-1.1,Y0-.1,Wd/2-.04,1.1,.06,.08,'#555e69','ext');bx(-1.18,Y0-.14,Wd/2-.09,.12,.14,.18,'#555e69','ext');
 /* оборудование */
 S.items.forEach(function(it){var c=cat(it.c),base=c.y0!=null?Y0+c.y0:Y0,sl=it.id===S.sel?{sel:1}:{},ly=c.tab?Y0+.85:base;
  if(c.type==='hood'){lbox(it,0,Y0+c.y0,0,c.w,c.h,c.d,c.color,'eq',Object.assign({ly:2},sl));return}
  lbox(it,0,ly,0,c.w,c.h,c.d,c.color,'eq',Object.assign({ly:c.tab?1:0,item:it.id},sl));
  if(c.type==='table'||c.type==='sink'){lbox(it,.03,Y0+.12,.03,c.w-.06,.02,c.d-.06,'#8d98a4','eq',{ly:0});var cl=it.zone==='raw'?'#d6342c':'#2e9e5b';if(c.type==='table')lbox(it,0,ly+c.h-.0,0,.04,.012,c.d,cl,'eq',{ly:1})}
  if(c.door){var W=lbox(it,0,ly,0,0,0,0,'#fff','eq',{});var a=it.open*1.35,hh=c.h-.12,y1=ly+.06,y2=y1+hh;function pt(x,yy){return W(x*Math.cos(a),yy,c.d+x*Math.sin(a)+.004)}
   if(it.open>.04)mk([W(.04,y1,c.d+.003),W(c.w-.04,y1,c.d+.003),W(c.w-.04,y2,c.d+.003),W(.04,y2,c.d+.003)],[22,30,40],'eq',{ly:0,nc:1,item:it.id});
   mk([pt(0,y1),pt(c.w,y1),pt(c.w,y2),pt(0,y2)],c.type==='freezer'?[225,236,246]:[236,240,244],'eq',{ly:0,nc:1,item:it.id,door:1});mk([pt(c.w-.06,y1+hh*.42),pt(c.w-.04,y1+hh*.42),pt(c.w-.04,y1+hh*.6),pt(c.w-.06,y1+hh*.6)],[60,66,74],'eq',{ly:0,nc:1,item:it.id,door:1})}});
 /* вывеска и рисунок */
 var fw=S.ops.filter(function(o){return o.wall==='front'&&o.t==='win'})[0],sx=fw?fw.c:L/2,sw=Math.min(2.6,L*.55);
 mk([[sx+sw/2,Y0+H-.06,Wd+.052],[sx-sw/2,Y0+H-.06,Wd+.052],[sx-sw/2,Y0+H-.34,Wd+.052],[sx+sw/2,Y0+H-.34,Wd+.052]],[255,255,255],'dec',{img:sign(),nc:0,n:[0,0,1],ly:0,bias:-.2});
 if(S.decal&&S.decal.img){var d=S.decal,dw=d.scale,dh=dw*d.img.height/d.img.width,cy=Y0+H*.5+d.dy,o=d.off,pl=d.wall==='front'?[[o+dw/2,cy+dh/2,Wd+.056],[o-dw/2,cy+dh/2,Wd+.056],[o-dw/2,cy-dh/2,Wd+.056],[o+dw/2,cy-dh/2,Wd+.056]]:[[o-dw/2,cy+dh/2,-.056],[o+dw/2,cy+dh/2,-.056],[o+dw/2,cy-dh/2,-.056],[o-dw/2,cy-dh/2,-.056]];mk(pl,[255,255,255],'dec',{img:d.img,n:[0,0,d.wall==='front'?1:-1],ly:0,bias:-.2})}}
function wb(w,a,b,y0,y1,tag){var t=T(),th=.05,Y=Y0+y0,h=y1-y0,col=S.col.body;if(w==='back')bx(a,Y,-th,b-a,h,th,col,tag);else if(w==='front')bx(a,Y,t.W,b-a,h,th,col,tag,{fr:1});else if(w==='left')bx(-th,Y,a,th,h,b-a,col,tag);else bx(t.L,Y,a,th,h,b-a,col,tag)}
function wpt(w,s,y){var t=T();return w==='back'?[s,y,0]:w==='front'?[s,y,t.W]:w==='left'?[0,y,s]:[t.L,y,s]}
function opening(o,w,a,b,wy0,wy1){var t=T();if(o.t==='win'){var th=w==='front'||w==='back'?[a,b]:[a,b];var y0=Y0+wy0,y1=Y0+wy1,o2=w==='front'?t.W+.02:w==='back'?-.02:null;
  if(w==='front'||w==='back'){var zz=o2;var sh=o.open;if(sh<.05)mk([[a,y0,zz],[b,y0,zz],[b,y1,zz],[a,y1,zz]],[150,200,230],'win',{nc:1,al:.35,n:[0,0,w==='front'?1:-1],ly:0,op:o.id});else mk([[a,y1,zz],[b,y1,zz],[b,y1+.35,zz+(w==='front'?.5:-.5)],[a,y1+.35,zz+(w==='front'?.5:-.5)]],[190,200,210],'win',{nc:1,al:.9,ly:0,op:o.id})}
  else{var xx=w==='left'?-.02:t.L+.02;mk([[xx,y0,a],[xx,y0,b],[xx,y1,b],[xx,y1,a]],[150,200,230],'win',{nc:1,al:.35,n:[w==='left'?-1:1,0,0],ly:0,op:o.id})}
  bx(w==='front'||w==='back'?a-.04:(w==='left'?-.07:t.L+.02),y0-.04,w==='front'?t.W+.02:w==='back'?-.07:a-.04,w==='front'||w==='back'?b-a+.08:.05,.04,w==='front'||w==='back'?.07:b-a+.08,'#e9eef3','ext')}
 else{var an=o.open*1.4,y0d=Y0+.02,y1d=Y0+2.03;function dp(s,y){var u=s-a;var p=wpt(w,a+u*Math.cos(an),y),nx=-Math.sin(an)*u;if(w==='left')p[0]-=Math.abs(nx);else if(w==='right')p[0]+=Math.abs(nx);else if(w==='back')p[2]-=Math.abs(nx);else p[2]+=Math.abs(nx);return p}
  var q=[dp(a,y0d),dp(b,y0d),dp(b,y1d),dp(a,y1d)];mk(q,[60,150,95],'door',{nc:1,ly:0,op:o.id,n:[0,0,1]})}}
function awn(o){var t=T(),a=o.c-o.w/2-.1,b=o.c+o.w/2+.1,y=Y0+1.95,col=S.col.awn;if(o.wall==='front'){mk([[a,y,t.W],[b,y,t.W],[b,y-.18,t.W+.7],[a,y-.18,t.W+.7]],hx(col),'awn',{nc:1,n:[0,.5,1],ly:0});bx(a,y-.2,t.W+.68,b-a,.03,.03,'#444','ext')}}
function wheel(cx0,cy,z,r,len){var N=14,A=[],B=[];for(var i=0;i<N;i++){var q=i/N*Math.PI*2;A.push([cx0+r*Math.cos(q),Y0-.2+r*Math.sin(q)+.2,z]);B.push([cx0+r*Math.cos(q),Y0-.2+r*Math.sin(q)+.2,z+len])}
 for(i=0;i<N;i++){var j=(i+1)%N,m=(i+.5)/N*Math.PI*2;mk([A[i],A[j],B[j],B[i]],[28,31,36],'ext',{n:[Math.cos(m),Math.sin(m),0],ly:0})}mk(A.slice().reverse(),[60,66,74],'ext',{n:[0,0,-1],ly:0});mk(B,[60,66,74],'ext',{n:[0,0,1],ly:0})}
var sc=document.createElement('canvas');sc.width=800;sc.height=140;
function sign(){var g=sc.getContext('2d');g.clearRect(0,0,800,140);g.fillStyle='#14202e';g.fillRect(0,0,800,140);g.fillStyle=S.col.txt;g.font='800 78px Onest,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';var s=S.name||' ',sz=78;while(g.measureText(s).width>760&&sz>20){sz-=4;g.font='800 '+sz+'px Onest,Arial,sans-serif'}g.fillText(s,400,72);return sc}
function render(){var dpr=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(cv.width!==w*dpr||cv.height!==h*dpr){cv.width=w*dpr;cv.height=h*dpr}cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,w,h);
 var t=T(),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit),D=fpv?0:Math.max(9,t.L*2)*1,Cn=fpv?P:[t.L/2,Y0+1.1,t.W/2],f=Math.min(w,h*1.5)*(fpv?.7:.8)*zoom*(fpv?1:1);
 function V(p){var x=p[0]-Cn[0],y=p[1]-Cn[1],z=p[2]-Cn[2],x1=cy*x+sy*z,z1=-sy*x+cy*z,y2=cp*y+sp*z1,z2=-sp*y+cp*z1;return [x1,y2,z2+D]}
 function RN(n){var x1=cy*n[0]+sy*n[2],z1=-sy*n[0]+cy*n[2];return [x1,cp*n[1]+sp*z1,-sp*n[1]+cp*z1]}
 function J(q){var k=f/q[2]*(fpv?1:D/9*(9/D));return [w/2+q[0]*k*(fpv?1:9/D*1),h*.58-q[1]*k*(fpv?1:9/D*1)]}
 build();var out=[],mid=!!(inside||fpv),cut=inside&&!fpv;
 faces.forEach(function(q){if(cut&&(q.t==='roof'||(q.t==='shell'&&q.fr)||q.t==='awn'||(q.t==='dec'&&q.n&&q.n[2]>0)))return;if(!mid&&q.t==='eq')return;if(fpv&&q.t==='awn')return;
  var pp=q.p.map(V),cz=0;pp.forEach(function(a){cz+=a[2]/pp.length});var n=q.n?RN(q.n):[0,0,-1],fc=[0,0,0];pp.forEach(function(a){fc[0]+=a[0]/pp.length;fc[1]+=a[1]/pp.length;fc[2]+=a[2]/pp.length});
  var dd=fc[0]*n[0]+fc[1]*n[1]+(fc[2]-(fpv?0:-D))*n[2]; if(!q.nc&&!fpv&&dd>=0)return; if(!q.nc&&fpv&&dd>=0)return;
  var cl=clip(pp);if(cl.length<3)return;out.push({pp:cl,z:cz-(q.ly||0)*.12+(q.bias||0)+(q.t==='floor'?3:(q.t==='shell'||q.t==='roof')?.5:0),n:n,q:q,al:q.al})});
 var gp=[[-2,0,-1.5],[t.L+2,0,-1.5],[t.L+2,0,t.W+1.5],[-2,0,t.W+1.5]].map(V);if(!fpv){var cg=clip(gp);if(cg.length>2){cx.fillStyle='rgba(120,135,150,.16)';cx.beginPath();cg.map(J).forEach(function(a,i){i?cx.lineTo(a[0],a[1]):cx.moveTo(a[0],a[1])});cx.fill()}}
 out.sort(function(a,b){return b.z-a.z});hits=[];
 out.forEach(function(o){var q=o.q,n=o.n,nn=n,s=.55+.45*Math.abs(nn[0]*-.4+nn[1]*.8+nn[2]*-.45),c=(fpv&&(q.t==='shell'||q.t==='roof'))?[222,229,236]:q.c,alp=o.al!=null?o.al:((cut&&q.t==='shell')?.2:1);var pts=o.pp.map(J);
  if(q.img){cx.save();cx.beginPath();pts.forEach(function(a,i){i?cx.lineTo(a[0],a[1]):cx.moveTo(a[0],a[1])});cx.closePath();cx.clip();var im=q.img,iw=im.width,ih=im.height,p0=pts[0],p1=pts[1],p3=pts[3];if(o.pp.length===4){cx.setTransform(dpr*(p1[0]-p0[0])/iw,dpr*(p1[1]-p0[1])/iw,dpr*(p3[0]-p0[0])/ih,dpr*(p3[1]-p0[1])/ih,dpr*p0[0],dpr*p0[1]);cx.drawImage(im,0,0)}cx.restore();return}
  cx.fillStyle='rgba('+Math.round(c[0]*s)+','+Math.round(c[1]*s)+','+Math.round(c[2]*s)+','+alp+')';cx.strokeStyle=q.sel?'#ffe27a':(cut&&q.t==='shell')?'rgba(200,215,230,.45)':'rgba(10,20,30,.4)';cx.lineWidth=q.sel?2.5:1;
  cx.beginPath();pts.forEach(function(a,i){i?cx.lineTo(a[0],a[1]):cx.moveTo(a[0],a[1])});cx.closePath();cx.fill();cx.stroke();if(q.door||q.op)hits.push({pts:pts,q:q})})}
function clip(pp){var N=.12,o=[];for(var i=0;i<pp.length;i++){var a=pp[i],b=pp[(i+1)%pp.length],ia=a[2]>=N,ib=b[2]>=N;if(ia)o.push(a);if(ia!==ib){var u=(N-a[2])/(b[2]-a[2]);o.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,N])}}return o}
function pip(pts,x,y){var r=false;for(var i=0,j=pts.length-1;i<pts.length;j=i++){var a=pts[i],b=pts[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])r=!r}return r}
function anim(){S.items.concat(S.ops).forEach(function(o){if(o.tg===undefined)return;o.open+=(o.tg-o.open)*.18;if(Math.abs(o.tg-o.open)<.005)o.open=o.tg})}
function loop(){if(auto&&!drag3&&!fpv)yaw+=.004;anim();render();requestAnimationFrame(loop)}
cv.addEventListener('pointerdown',function(e){drag3={x:e.clientX,y:e.clientY,mv:0};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',function(e){if(!drag3)return;var dx=e.clientX-drag3.x,dy=e.clientY-drag3.y;drag3.mv+=Math.abs(dx)+Math.abs(dy);yaw+=dx*.008*(fpv?-1:1);pit=Math.max(-.6,Math.min(1.25,pit+dy*.008));drag3.x=e.clientX;drag3.y=e.clientY});
cv.addEventListener('pointerup',function(e){var d=drag3;drag3=null;if(!d)return;if(d.mv<6){var b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;for(var i=hits.length-1;i>=0;i--){if(pip(hits[i].pts,x,y)){var q=hits[i].q,o=q.item?S.items.filter(function(z){return z.id===q.item})[0]:S.ops.filter(function(z){return z.id===q.op})[0];if(o){o.tg=o.tg?0:1;S.sel=o.id;panel();redraw()}return}}}else{auto=false;$('bAuto').classList.remove('on')}});
cv.addEventListener('wheel',function(e){e.preventDefault();zoom=Math.max(.5,Math.min(2.6,zoom*(e.deltaY<0?1.08:.92)))},{passive:false});
/* ---------- кнопки ---------- */
function redraw(){drawPlan();report()}
$('bIn').onclick=function(){inside=!inside;fpv=false;this.classList.toggle('on',inside);$('bFp').classList.remove('on');this.textContent=inside?'Снаружи':'Разрез: внутри'};
$('bFp').onclick=function(){fpv=!fpv;if(fpv){inside=true;P=[T().L*.15,Y0+1.6,T().W*.45];yaw=-Math.PI/2;pit=.02;auto=false;$('bAuto').classList.remove('on');msg('Ходите стрелками или WASD, мышью поворачивайте взгляд, клик по двери открывает её')}else{inside=false;pit=.38;yaw=Math.PI-.55}this.classList.toggle('on',fpv);this.textContent=fpv?'Выйти из режима':'Внутри, от первого лица'};
['U:0,-1','D:0,1','L:-1,0','R:1,0'].forEach(function(s){var a=s.split(':'),v=a[1].split(',');var b=$('mv'+a[0]);if(b)b.onclick=function(){var st=.25,f=[-Math.sin(yaw),Math.cos(yaw)],r=[Math.cos(yaw),Math.sin(yaw)];P[0]+=(-v[1]*f[0]+v[0]*r[0])*st;P[2]+=(-v[1]*f[1]+v[0]*r[1])*st}});
$('bAuto').onclick=function(){auto=!auto;this.classList.toggle('on',auto)};$('bZ').onclick=function(){zoom=Math.min(2.6,zoom*1.2)};$('bY').onclick=function(){zoom=Math.max(.5,zoom/1.2)};
$('bDoors').onclick=function(){var any=S.items.concat(S.ops).some(function(o){return o.tg});S.items.concat(S.ops).forEach(function(o){if(o.tg!==undefined)o.tg=any?0:1})};
$('trSel').onchange=function(){S.tr=this.value;reset();S.sel=null;panel();redraw()};
$('wat').oninput=function(){S.water=+this.value||0;redraw()};$('curb').oninput=function(){S.curb=+this.value||0;redraw()};$('gvw').oninput=function(){S.gvw=+this.value||0;redraw()};
$('cBody').oninput=function(){S.col.body=this.value};$('cAwn').oninput=function(){S.col.awn=this.value};$('cTxt').oninput=function(){S.col.txt=this.value};$('sname').oninput=function(){S.name=this.value};
$('upl').onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){S.decal={img:im,wall:$('dwall').value,scale:+$('dsc').value,off:T().L/2,dy:0};syncDecal();msg('Рисунок добавлен на стену')};im.src=r.result};r.readAsDataURL(f)};
function syncDecal(){if(!S.decal)return;S.decal.wall=$('dwall').value;S.decal.scale=+$('dsc').value;S.decal.off=+$('dof').value*T().L;S.decal.dy=+$('ddy').value}
['dwall','dsc','dof','ddy'].forEach(function(i){$(i).oninput=syncDecal});$('dclr').onclick=function(){S.decal=null;$('upl').value=''};
$('bAddW').onclick=function(){S.ops.push({id:'o'+S.uid++,t:'win',wall:'back',c:T().L/2,w:1.2,awn:0,open:0,tg:0});sel(S.ops[S.ops.length-1])};
$('bAddD').onclick=function(){S.ops.push({id:'o'+S.uid++,t:'door',wall:'right',c:T().W/2,w:.8,awn:0,open:0,tg:0});sel(S.ops[S.ops.length-1])};
/* каталог */
$('catl').innerHTML=C.map(function(c){return '<div class="ci"><div><b>'+c.name+'</b><div class="mut">'+Math.round(c.w*1000)+'×'+Math.round(c.d*1000)+'×'+Math.round(c.h*1000)+' мм · '+c.kg+(c.est?'≈':'')+' кг'+(c.kw?' · '+c.kw+' кВт':'')+' · '+fm(c.price)+' ₽ · <a href="'+c.url+'" target="_blank" rel="noopener">источник</a></div></div><button data-a="'+c.id+'" aria-label="Добавить">＋</button></div>'}).join('');
$('catl').onclick=function(e){var b=e.target.closest('button');if(b)place(b.dataset.a)};
/* шаблоны */
function tpl(n){var t=T();reset();var W=t.W,sx=t.L>5?.6:0;
 function A(id,x,z,r,zone){var it=addItem(id,x,z,r);if(zone)it.zone=zone;return it}
 A('cm105',0,0,0);A('sink2',.7,0,0);A('hand',1.95,0,0);A('tab12',2.5,0,0,'raw');if(n==='burger')A('db105',t.L-.697,0,0);
 var ft=A('tab12',.75,W-.6,2,'ready');A('psl730',.8,W-.55,2);if(n==='burger')A('fd8',1.55,W-.55,2);else A('pe44',1.55,W-.5,2);A('hood',.8,W-.8,0);A('tab12',1.95,W-.6,2,'ready');
 S.ops[1].c=2.55;S.ops[1].w=1.2;S.ops[0].c=1.1;sel(null)}
$('tB').onclick=function(){tpl('burger')};$('tC').onclick=function(){tpl('compact')};
/* сохранение / смета */
function pack(){return {tr:S.tr,n:S.name,w:S.water,cu:S.curb,g:S.gvw,col:S.col,i:S.items.map(function(o){return [o.c,+o.x.toFixed(2),+o.z.toFixed(2),o.r,o.zone]}),o:S.ops.map(function(o){return [o.t,o.wall,+o.c.toFixed(2),o.w,o.awn]})}}
function unpack(d){S.tr=d.tr;$('trSel').value=S.tr;S.name=d.n;S.water=d.w;S.curb=d.cu;S.gvw=d.g;S.col=d.col;S.items=[];S.ops=[];S.uid=1;d.i.forEach(function(a){var it=addItem(a[0],a[1],a[2],a[3]);it.zone=a[4]});d.o.forEach(function(a){S.ops.push({id:'o'+S.uid++,t:a[0],wall:a[1],c:a[2],w:a[3],awn:a[4],open:0,tg:0})})}
$('bLink').onclick=function(){var s=btoa(unescape(encodeURIComponent(JSON.stringify(pack()))));var u=location.href.split('#')[0]+'#p='+s;location.hash='p='+s;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){msg('Ссылка на проект скопирована')},function(){msg('Ссылка в адресной строке: скопируйте её')})};
$('bCsv').onclick=function(){var rows=[['Позиция','Кол-во','Размеры, мм','Вес, кг','Мощность, кВт','Цена по прайсу, ₽','Источник']],m={};S.items.forEach(function(o){m[o.c]=(m[o.c]||0)+1});Object.keys(m).forEach(function(id){var c=cat(id);rows.push([c.name,m[id],Math.round(c.w*1000)+'x'+Math.round(c.d*1000)+'x'+Math.round(c.h*1000),c.kg,c.kw,c.price*m[id],c.url])});var k=cost();rows.push(['Прицеп',1,'','','',k.tr,T().url]);rows.push(['Запас на доставку и колебания цен (10%)','','','','',k.r,'']);rows.push(['Итого','','','','',k.tr+k.e+k.r,'']);
 var csv='\ufeff'+rows.map(function(r){return r.map(function(x){return '"'+String(x).replace(/"/g,'""')+'"'}).join(';')}).join('\n');var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='smeta-foodtruck.csv';a.click()};
$('bPng').onclick=function(){var a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='foodtruck-3d.png';a.click()};
$('bPrint').onclick=function(){window.print()};
/* старт */
reset();try{var m=/#p=(.+)$/.exec(location.hash);if(m)unpack(JSON.parse(decodeURIComponent(escape(atob(m[1])))))}catch(e){}
$('trSel').innerHTML=Object.keys(TR).map(function(k){return '<option value="'+k+'">'+TR[k].name+' · '+fm(TR[k].price)+' ₽</option>'}).join('');$('trSel').value=S.tr;
$('wat').value=S.water;$('curb').value=S.curb;$('gvw').value=S.gvw;$('cBody').value=S.col.body;$('cAwn').value=S.col.awn;$('cTxt').value=S.col.txt;$('sname').value=S.name;
if(!S.items.length&&!/#p=/.test(location.hash))tpl('burger');
panel();redraw();window.addEventListener('resize',redraw);loop();window.__S=S;window.__ck=check;window.__v=function(y,p,i,f){yaw=y;pit=p;inside=!!i;fpv=!!f;auto=false;if(f){inside=true;P=[T().L*.25,Y0+1.6,T().W*.5]}};
})();
