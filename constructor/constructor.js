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
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function tables(){return S.items.filter(function(o){return cat(o.c).type==='table'})}
function tableUnder(it){var a=rc(it),r=null;tables().forEach(function(t){if(inter(a,rc(t))>=(a.x1-a.x0)*(a.z1-a.z0)*.95)r=t});return r}
var U=[];function pushU(){U.push(JSON.stringify(pack()));if(U.length>40)U.shift()}
/* ---------- состояние ---------- */
function reset(){var t=T();S.items=[];S.ops=[{id:'o1',t:'door',wall:'left',c:1.1,w:.8,awn:0,open:0,tg:0},{id:'o2',t:'win',wall:'front',c:t.L*.6,w:1.4,awn:1,open:0,tg:0}];S.curb=t.curb;S.gvw=t.gvw;S.uid=3}
function addItem(id,x,z,r){var c=cat(id),it={id:'i'+S.uid++,c:id,x:x,z:z,r:r||0,zone:'raw',open:0,tg:0};S.items.push(it);return it}
function free(it){var a=rc(it),t=T();if(a.x0<-.001||a.z0<-.001||a.x1>t.L+.001||a.z1>t.W+.001)return false;var c=cat(it.c);
 return S.items.every(function(o){if(o===it)return true;var co=cat(o.c);if(c.type==='hood'||co.type==='hood')return true;if(!!c.tab!==!!co.tab)return true;return !inter(a,rc(o))})}
function place(id){pushU();var c=cat(id),t=T(),it=addItem(id,0,0,0);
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
 var cov=heat.every(function(h){var a=rc(h);return hoods.some(function(d){return inter(a,rc(d))>=(a.x1-a.x0)*(a.z1-a.z0)*.7})}),q=[['Рукомойник',n('hand').length>0],['Мойка 2 секции',n('sink').length>0],['Холод для сырья',n('fridge').length>0],['Окно выдачи',ops.some(function(o){return o.t==='win'})],['Вход для персонала',ops.some(function(o){return o.t==='door'})],['Жар под зонтом',cov&&(!heat.length||hoods.length>0)],['Вес в норме',wt.pay>=0&&wt.tp>=4&&wt.tp<=10]];var seen={};R=R.filter(function(r){var k=r.l+r.t;if(seen[k])return false;seen[k]=1;return true});return {R:R,kw:kw,wt:wt,q:q}}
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
 $('rep').innerHTML=h;hud(c,k,errs)}
function hud(c,k,errs){var el=$('hud');if(!el)return;var done=c.q.filter(function(x){return x[1]}).length;el.innerHTML='<div class="ht">МИССИЯ: допуск к запуску</div><div class="hb"><i style="width:'+Math.round(done/c.q.length*100)+'%"></i></div>'+c.q.map(function(x){return '<div class="hq '+(x[1]?'d':'')+'"><s>'+(x[1]?'✔':'○')+'</s>'+x[0]+'</div>'}).join('')+'<div class="hs"><span>Бюджет</span><b>'+fm(k.tr+k.e+k.r)+' ₽</b></div><div class="hs"><span>Нарушения</span><b class="'+(errs?'r':'g')+'">'+errs+'</b></div>'}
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

function wlen(w){return w==='front'||w==='back'?T().L:T().W}
function clampOp(o){var l=wlen(o.wall);o.c=Math.max(o.w/2,Math.min(l-o.w/2,o.c))}
/* ---------- правка ---------- */
function rot(it){pushU();var cx=it.x+aw(it)/2,cz=it.z+ad(it)/2;it.r=(it.r+1)%4;it.x=cx-aw(it)/2;it.z=cz-ad(it)/2;fit(it);if(!ok(it)){it.r=(it.r+3)%4;it.x=cx-aw(it)/2;it.z=cz-ad(it)/2;msg('Здесь нельзя повернуть: не хватает места')}redraw();panel()}
function fit(it){var t=T();it.x=snap(clamp(it.x,0,t.L-aw(it)));it.z=snap(clamp(it.z,0,t.W-ad(it)))}
function ok(it){var c=cat(it.c);return free(it)&&(!c.tab||!!tableUnder(it))}
function wallSnap(it){var c=cat(it.c),t=T(),best=null;[['back',0],['front',1],['left',2],['right',3]].forEach(function(w){var r=[0,2,3,1][w[1]],saveR=it.r;it.r=r;var W=aw(it),D=ad(it),d;if(w[0]==='back')d=Math.abs(it.z);else if(w[0]==='front')d=Math.abs(t.W-it.z-D);else if(w[0]==='left')d=Math.abs(it.x);else d=Math.abs(t.L-it.x-W);it.r=saveR;if(!best||d<best.d)best={d:d,w:w[0],r:r}});
 it.r=best.r;var W=aw(it),D=ad(it);if(best.w==='back')it.z=0;else if(best.w==='front')it.z=t.W-D;else if(best.w==='left')it.x=0;else it.x=t.L-W;fit(it)}
function move(o,nx,nz){var t=T(),c=cat(o.c);o.x=nx;o.z=nz;fit(o);if(c.tab){var cx=o.x+aw(o)/2,cz=o.z+ad(o)/2,tb=null;tables().forEach(function(q){var r=rc(q);if(cx>r.x0-.12&&cx<r.x1+.12&&cz>r.z0-.12&&cz<r.z1+.12)tb=q});if(tb){var r=rc(tb);o.x=clamp(o.x,r.x0,r.x1-aw(o));o.z=clamp(o.z,r.z0,r.z1-ad(o));o.r=tb.r}return}
 if(c.wall){wallSnap(o);return}
 var a=rc(o),W=aw(o),D=ad(o),M=.07;S.items.forEach(function(p){if(p===o)return;var cp=cat(p.c);if(cp.tab||cp.type==='hood')return;var r=rc(p);if(Math.abs(o.x-r.x1)<M)o.x=r.x1;else if(Math.abs(o.x+W-r.x0)<M)o.x=r.x0-W;else if(Math.abs(o.x-r.x0)<M*.7)o.x=r.x0;if(Math.abs(o.z-r.z1)<M)o.z=r.z1;else if(Math.abs(o.z+D-r.z0)<M)o.z=r.z0-D;else if(Math.abs(o.z-r.z0)<M*.7)o.z=r.z0});
 if(Math.abs(o.x)<M)o.x=0;if(Math.abs(o.z)<M)o.z=0;if(Math.abs(t.L-o.x-W)<M)o.x=t.L-W;if(Math.abs(t.W-o.z-D)<M)o.z=t.W-D;fit(o)}
/* ---------- план (2D) ---------- */
var pc=$('plan'),px=pc.getContext('2d'),PS=1,POX=0,POY=0,drag=null,raf=0;
function X(x){return POX+x*PS}function Z(z){return POY+z*PS}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function lg(g,x,y,w,h,a,b){var q=g.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,a);q.addColorStop(1,b);return q}
function drawPlan(){var t=T(),dpr=Math.min(2,devicePixelRatio||1),w=pc.clientWidth,h=pc.clientHeight;if(!w||!h)return;if(pc.width!==Math.round(w*dpr)||pc.height!==Math.round(h*dpr)){pc.width=Math.round(w*dpr);pc.height=Math.round(h*dpr)}px.setTransform(dpr,0,0,dpr,0,0);px.clearRect(0,0,w,h);
 PS=Math.min((w-90)/t.L,(h-80)/t.W);POX=(w-t.L*PS)/2;POY=(h-t.W*PS)/2+4;var g=px;
 g.fillStyle='#f4f6f8';g.fillRect(0,0,w,h);g.fillStyle='#e8ecf0';rr(g,X(0),Z(0),t.L*PS,t.W*PS,2);g.fill();g.strokeStyle='#d9dfe5';g.lineWidth=1;for(var x=.5;x<t.L;x+=.5){g.beginPath();g.moveTo(X(x),Z(0));g.lineTo(X(x),Z(t.W));g.stroke()}for(var z=.5;z<t.W;z+=.5){g.beginPath();g.moveTo(X(0),Z(z));g.lineTo(X(t.L),Z(z));g.stroke()}
 g.strokeStyle='#28303c';g.lineWidth=7;g.lineJoin='round';g.strokeRect(X(0),Z(0),t.L*PS,t.W*PS);
 S.ops.forEach(function(o){var r=opRect(o),hv=o.wall==='front'||o.wall==='back',th=9;g.save();if(o.t==='win'){g.fillStyle='#7fd6b0';g.fillRect(X(r.x0)-(hv?0:th/2),Z(r.z0)-(hv?th/2:0),hv?(r.x1-r.x0)*PS:th,hv?th:(r.z1-r.z0)*PS);g.strokeStyle='#fff';g.lineWidth=1.5;g.setLineDash([4,3]);g.beginPath();if(hv){g.moveTo(X(r.x0),Z(r.z0));g.lineTo(X(r.x1),Z(r.z0))}else{g.moveTo(X(r.x0),Z(r.z0));g.lineTo(X(r.x0),Z(r.z1))}g.stroke();g.setLineDash([])}
  else{g.fillStyle='#e8ecf0';g.fillRect(X(r.x0)-(hv?0:5),Z(r.z0)-(hv?5:0),hv?(r.x1-r.x0)*PS:10,hv?10:(r.z1-r.z0)*PS);g.strokeStyle='#e8a800';g.lineWidth=2;g.beginPath();var R=o.w*PS;if(o.wall==='left'){g.moveTo(X(0),Z(r.z0));g.arc(X(0),Z(r.z0),R,Math.PI/2,0,true);g.lineTo(X(0),Z(r.z0))}else if(o.wall==='right'){g.moveTo(X(t.L),Z(r.z0));g.arc(X(t.L),Z(r.z0),R,Math.PI/2,Math.PI)}else if(o.wall==='back'){g.moveTo(X(r.x0),Z(0));g.arc(X(r.x0),Z(0),R,0,Math.PI/2)}else{g.moveTo(X(r.x0),Z(t.W));g.arc(X(r.x0),Z(t.W),R,0,-Math.PI/2,true)}g.stroke()}
  if(o.id===S.sel){g.strokeStyle='#1673ff';g.lineWidth=2;g.strokeRect(X(r.x0)-8,Z(r.z0)-8,(r.x1-r.x0)*PS+16,(r.z1-r.z0)*PS+16)}g.restore()});
 var order=S.items.slice().sort(function(a,b){var A=cat(a.c),B=cat(b.c);return (A.type==='hood'?2:A.tab?1:0)-(B.type==='hood'?2:B.tab?1:0)});order.forEach(drawItem);
 var si=S.items.filter(function(o){return o.id===S.sel})[0];if(si&&!(cat(si.c).type==='hood')){var q=rc(si),mx=(q.x0+q.x1)/2,mz=(q.z0+q.z1)/2;g.save();g.strokeStyle='#1673ff';g.fillStyle='#1673ff';g.lineWidth=1.4;g.setLineDash([5,4]);g.font='700 11px Onest,sans-serif';g.textAlign='center';[[0,mz,q.x0,mz,q.x0],[q.x1,mz,t.L,mz,t.L-q.x1],[mx,0,mx,q.z0,q.z0],[mx,q.z1,mx,t.W,t.W-q.z1]].forEach(function(d){if(d[4]<.02)return;g.beginPath();g.moveTo(X(d[0]),Z(d[1]));g.lineTo(X(d[2]),Z(d[3]));g.stroke();var tx=(X(d[0])+X(d[2]))/2,tz=(Z(d[1])+Z(d[3]))/2;g.setLineDash([]);g.fillStyle='#fff';g.fillRect(tx-17,tz-9,34,15);g.fillStyle='#1673ff';g.fillText(Math.round(d[4]*100)+' см',tx,tz+3);g.setLineDash([5,4])});g.restore()}
 g.fillStyle='#6a7686';g.font='12px Onest,sans-serif';g.textAlign='center';g.fillText(t.L.toFixed(2).replace('.',',')+' м',X(t.L/2),Z(0)-14);g.save();g.translate(X(0)-18,Z(t.W/2));g.rotate(-Math.PI/2);g.fillText(t.W.toFixed(2).replace('.',',')+' м',0,0);g.restore();g.fillText('окно выдачи по умолчанию — нижняя стена',X(t.L/2),Z(t.W)+24)}
function drawItem(o){var g=px,c=cat(o.c),w=c.w*PS,d=c.d*PS,r=rc(o),cx=X((r.x0+r.x1)/2),cz=Z((r.z0+r.z1)/2),bad=!free(o)||(c.tab&&!tableUnder(o)),selc=o.id===S.sel;g.save();g.translate(cx,cz);g.rotate(o.r*Math.PI/2);g.translate(-w/2,-d/2);
 if(c.type!=='hood'){g.shadowColor='rgba(20,30,45,.28)';g.shadowBlur=c.tab?3:8;g.shadowOffsetY=c.tab?1:3}
 var ty=c.type;if(ty==='table'){g.fillStyle=lg(g,0,0,w,d,'#e9edf1','#b9c1ca');rr(g,0,0,w,d,3);g.fill();g.shadowColor='transparent';g.strokeStyle='#8b95a1';g.lineWidth=1;g.stroke();g.strokeStyle='rgba(255,255,255,.7)';g.strokeRect(3,3,w-6,d-6);g.fillStyle=o.zone==='raw'?'#d6342c':'#2e9e5b';g.fillRect(w*.08,d-5,w*.84,3)}
 else if(ty==='sink'){g.fillStyle=lg(g,0,0,w,d,'#e3e8ec','#aab3bd');rr(g,0,0,w,d,3);g.fill();g.shadowColor='transparent';g.strokeStyle='#7d8894';g.stroke();for(var k=0;k<2;k++){g.fillStyle='#8e98a3';rr(g,w*(.05+k*.5),d*.12,w*.4,d*.7,4);g.fill();g.fillStyle='#74808c';rr(g,w*(.08+k*.5),d*.18,w*.34,d*.58,3);g.fill()}g.fillStyle='#d8dde2';g.beginPath();g.arc(w/2,d*.1,4,0,7);g.fill()}
 else if(ty==='hand'){g.fillStyle='#f7f9fb';rr(g,0,0,w,d,5);g.fill();g.shadowColor='transparent';g.strokeStyle='#9aa5b1';g.stroke();g.fillStyle='#c9d2db';g.beginPath();g.ellipse(w/2,d*.55,w*.32,d*.28,0,0,7);g.fill();g.fillStyle='#8e98a3';g.beginPath();g.arc(w/2,d*.14,3,0,7);g.fill()}
 else if(ty==='fridge'||ty==='freezer'){g.fillStyle=lg(g,0,0,w,d,ty==='freezer'?'#f1f6fb':'#f4f6f8','#cfd6dd');rr(g,0,0,w,d,3);g.fill();g.shadowColor='transparent';g.strokeStyle='#8b95a1';g.stroke();g.fillStyle='#b4bdc6';g.fillRect(w*.08,d*.08,w*.84,d*.6);g.fillStyle='#fff';g.fillRect(2,d-4,w-4,3);g.fillStyle='#515a66';g.fillRect(w-7,d-9,3,6)}
 else if(ty==='heat'){var fd=o.c==='fd8';g.fillStyle=lg(g,0,0,w,d,'#dfe4e9','#9ba4ae');rr(g,0,0,w,d,3);g.fill();g.shadowColor='transparent';g.strokeStyle='#6c7682';g.stroke();g.fillStyle=fd?'#c79a2b':'#4a5058';rr(g,w*.08,d*.1,w*.84,d*.62,2);g.fill();if(!fd){g.strokeStyle='rgba(255,255,255,.12)';for(var i=1;i<6;i++){g.beginPath();g.moveTo(w*.08,d*.1+i*d*.1);g.lineTo(w*.92,d*.1+i*d*.1);g.stroke()}}g.fillStyle='#16181c';[.25,.5,.75].forEach(function(f){g.beginPath();g.arc(w*f,d*.88,Math.max(2.5,w*.035),0,7);g.fill()})}
 else if(ty==='hood'){g.shadowColor='transparent';g.fillStyle='rgba(255,196,0,.14)';rr(g,0,0,w,d,4);g.fill();g.strokeStyle='#e8a800';g.lineWidth=2;g.setLineDash([7,5]);g.stroke();g.setLineDash([]);g.strokeStyle='rgba(232,168,0,.35)';g.lineWidth=1;for(var j=1;j<9;j++){g.beginPath();g.moveTo(j*w/9,0);g.lineTo(j*w/9-d*.25,d);g.stroke()}}
 if(bad||selc){g.shadowColor='transparent';g.lineWidth=2.5;g.strokeStyle=bad?'#ff3b3b':'#1673ff';g.setLineDash(bad?[5,3]:[]);rr(g,-1,-1,w+2,d+2,4);g.stroke();g.setLineDash([])}
 g.restore();g.save();g.fillStyle=ty==='hood'?'#a37300':'#26303c';g.font='600 '+Math.max(9,Math.min(12,PS*.1))+'px Onest,sans-serif';g.textAlign='center';var lb=ty==='table'?(o.zone==='raw'?'сырьё':'готовое'):ty==='hood'?'зонт':c.name.replace(/^(Шкаф холодильный|Шкаф морозильный|Жарочная поверхность|Гриль контактный|Фритюрница|Ванна моечная|Стол производственный|Рукомойник|Зонт вытяжной пристенный)\s*/,'').replace(/\s*\(.*\)/,'').replace(/^Hurakan\s+/,'').replace(/^Assum\s+/,'');if(ty!=='sink'&&ty!=='hand')g.fillText(lb.slice(0,16),cx,cz+4);g.restore();
 var f=[[0,1],[-1,0],[0,-1],[1,0]][o.r],ex=cx+f[0]*(rotw(o)*PS/2),ez=cz+f[1]*(rotd(o)*PS/2);if(ty!=='hood'){g.save();g.fillStyle='#ffb400';g.beginPath();g.arc(ex-f[0]*5,ez-f[1]*5,3.2,0,7);g.fill();g.restore()}}
function rotw(o){return aw(o)}function rotd(o){return ad(o)}
function opRect(o){var h=o.w/2,t=T();if(o.wall==='front')return {x0:o.c-h,x1:o.c+h,z0:t.W,z1:t.W};if(o.wall==='back')return {x0:o.c-h,x1:o.c+h,z0:0,z1:0};if(o.wall==='left')return {x0:0,x1:0,z0:o.c-h,z1:o.c+h};return {x0:t.L,x1:t.L,z0:o.c-h,z1:o.c+h}}
function hitAll(mx,my){var x=(mx-POX)/PS,z=(my-POY)/PS,L=[];S.ops.forEach(function(o){var r=opRect(o),m=.16;if(x>=r.x0-m&&x<=r.x1+m&&z>=r.z0-m&&z<=r.z1+m)L.push([9,o])});S.items.forEach(function(o){var c=cat(o.c),r=rc(o),p=c.tab?2:c.type==='hood'?1.5:1;if(x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1)L.push([p,o])});L.sort(function(a,b){return b[0]-a[0]});return L.map(function(q){return q[1]})}
function redraw(){FT.dirty3=true;if(raf)return;raf=requestAnimationFrame(function(){raf=0;drawPlan();report()})}
pc.addEventListener('pointerdown',function(e){var b=pc.getBoundingClientRect(),list=hitAll(e.clientX-b.left,e.clientY-b.top),o=list[0];if(!o){S.sel=null;panel();redraw();return}var had=S.sel===o.id;S.sel=o.id;panel();pushU();drag={o:o,list:list,had:had,sx:e.clientX,sy:e.clientY,ox:o.x,oz:o.z,or:o.r,oc:o.c,ow:o.wall,moved:0};pc.setPointerCapture(e.pointerId);redraw()});
pc.addEventListener('pointermove',function(e){if(!drag)return;var b=pc.getBoundingClientRect(),o=drag.o,t=T();drag.moved=1;if(o.t){var mx=(e.clientX-b.left-POX)/PS,mz=(e.clientY-b.top-POY)/PS,d=[mz,t.W-mz,mx,t.L-mx],mi=d.indexOf(Math.min.apply(null,d));o.wall=['back','front','left','right'][mi];o.c=snap(o.wall==='front'||o.wall==='back'?mx:mz);clampOp(o)}else move(o,drag.ox+(e.clientX-drag.sx)/PS,drag.oz+(e.clientY-drag.sy)/PS);redraw()});
['pointerup','pointercancel'].forEach(function(n){pc.addEventListener(n,function(){if(!drag)return;var o=drag.o;if(!o.t&&!ok(o)){o.x=drag.ox;o.z=drag.oz;o.r=drag.or;if(drag.moved)msg('Сюда поставить нельзя: пересечение или нет стола. Предмет возвращён на место.')}if(!drag.moved){U.pop();if(drag.had&&drag.list.length>1){var nx=drag.list[(drag.list.indexOf(o)+1)%drag.list.length];S.sel=nx.id}}if(o.t||!drag.moved)panel();drag=null;redraw()})});
/* ---------- кнопки ---------- */
function undo(){if(!U.length)return;unpack(JSON.parse(U.pop()));S.sel=null;panel();redraw()}
document.addEventListener('keydown',function(e){if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;var it=S.items.filter(function(o){return o.id===S.sel})[0];if((e.ctrlKey||e.metaKey)&&(e.key==='z'||e.key==='я')){e.preventDefault();undo();return}if(e.key==='r'||e.key==='к'){if(it)rot(it)}if((e.key==='Delete'||e.key==='Backspace')&&S.sel){var b=$('bD');if(b)b.click()}});
function setMode(m){['mOut','mCut','mTop','mFp'].forEach(function(i){$(i).classList.toggle('on',i==={out:'mOut',cut:'mCut',top:'mTop',fp:'mFp'}[m])});$('walk').style.display=m==='fp'?'flex':'none';V3.mode(m==='fp'?'fpv':m);if(m==='fp')msg('Ходите стрелками или WASD, мышью поворачивайте взгляд, клик по двери и холодильнику открывает их')}
$('mOut').onclick=function(){setMode('out')};$('mCut').onclick=function(){setMode('cut')};$('mTop').onclick=function(){setMode('top')};$('mFp').onclick=function(){setMode('fp')};
if($('qSel'))$('qSel').onchange=function(){V3.quality(this.value)};
$('bAuto').onclick=function(){var on=!this.classList.contains('on');this.classList.toggle('on',on);V3.auto(on)};$('bZ').onclick=function(){V3.zoom(1.2)};$('bY').onclick=function(){V3.zoom(1/1.2)};
$('bDoors').onclick=function(){var all=S.items.concat(S.ops).filter(function(o){return o.tg!==undefined}),any=all.some(function(o){return o.tg});all.forEach(function(o){o.tg=any?0:1})};
$('bDay').onclick=function(){var n=!V3.nightNow();V3.night(n);this.textContent=n?'☀':'🌙';this.title=n?'День':'Ночь'};$('bCine').onclick=function(){var on=!this.classList.contains('on');this.classList.toggle('on',on);V3.cine(on);if(on){$('bAuto').classList.remove('on')}};
$('mvU').onclick=function(){V3.walk(1,0)};$('mvD').onclick=function(){V3.walk(-1,0)};$('mvL').onclick=function(){V3.walk(0,-1)};$('mvR').onclick=function(){V3.walk(0,1)};
$('trSel').onchange=function(){pushU();S.tr=this.value;reset();S.sel=null;tpl('burger',1);panel();redraw()};
$('wat').oninput=function(){S.water=+this.value||0;redraw()};$('curb').oninput=function(){S.curb=+this.value||0;redraw()};$('gvw').oninput=function(){S.gvw=+this.value||0;redraw()};
$('cBody').oninput=function(){S.col.body=this.value;redraw()};$('cAwn').oninput=function(){S.col.awn=this.value;redraw()};$('cTxt').oninput=function(){S.col.txt=this.value;redraw()};$('sname').oninput=function(){S.name=this.value;redraw()};
document.querySelectorAll('.sw').forEach(function(b){b.onclick=function(){S.col.body=b.dataset.c;$('cBody').value=b.dataset.c;redraw()}});
$('upl').onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){S.decal={img:im,wall:$('dwall').value,scale:+$('dsc').value,off:T().L/2,dy:0,t:null};syncDecal();msg('Картинка добавлена на стену');redraw()};im.src=r.result};r.readAsDataURL(f)};
function syncDecal(){if(!S.decal)return;S.decal.wall=$('dwall').value;S.decal.scale=+$('dsc').value||1;S.decal.off=(+$('dof').value||.5)*T().L;S.decal.dy=+$('ddy').value||0;redraw()}
['dwall','dsc','dof','ddy'].forEach(function(i){$(i).oninput=syncDecal});$('dclr').onclick=function(){S.decal=null;$('upl').value='';redraw()};
$('bAddW').onclick=function(){pushU();S.ops.push({id:'o'+S.uid++,t:'win',wall:'back',c:T().L/2,w:1.2,awn:0,open:0,tg:0});sel(S.ops[S.ops.length-1])};
$('bAddD').onclick=function(){pushU();S.ops.push({id:'o'+S.uid++,t:'door',wall:'right',c:T().W/2,w:.8,awn:0,open:0,tg:0});sel(S.ops[S.ops.length-1])};
$('bUndo').onclick=undo;$('bClear').onclick=function(){pushU();S.items=[];S.sel=null;panel();redraw()};
$('catl').innerHTML=C.map(function(c){return '<div class="ci" data-a="'+c.id+'"><i class="ic ic-'+c.type+'" style="--c:'+c.color+'"></i><div class="cx"><b>'+c.name+'</b><div class="mut">'+Math.round(c.w*1000)+'×'+Math.round(c.d*1000)+'×'+Math.round(c.h*1000)+' мм · '+c.kg+(c.est?'≈':'')+' кг'+(c.kw?' · '+c.kw+' кВт':'')+'</div><div class="pr">'+fm(c.price)+' ₽ <a href="'+c.url+'" target="_blank" rel="noopener">источник</a></div></div><button type="button" aria-label="Добавить">＋</button></div>'}).join('');
$('catl').onclick=function(e){if(e.target.tagName==='A')return;var r=e.target.closest('.ci');if(r)place(r.dataset.a)};
function tpl(n,silent){var t=T();if(!silent)pushU();reset();var W=t.W;function A(id,x,z,r,zone){var it=addItem(id,x,z,r);if(zone)it.zone=zone;return it}
 A('cm105',0,0,0);A('sink2',.7,0,0);A('hand',1.95,0,0);A('tab12',2.5,0,0,'raw');if(n==='burger')A('db105',t.L-.697,0,0);
 A('tab12',.75,W-.6,2,'ready');A('psl730',.8,W-.55,2);if(n==='burger')A('fd8',1.55,W-.55,2);else A('pe44',1.55,W-.5,2);A('hood',.8,W-.8,0);A('tab12',1.95,W-.6,2,'ready');
 S.ops[1].c=2.55;S.ops[1].w=1.2;S.ops[0].c=1.1;S.sel=null;panel();redraw()}
$('tB').onclick=function(){tpl('burger')};$('tC').onclick=function(){tpl('compact')};
function pack(){return {tr:S.tr,n:S.name,w:S.water,cu:S.curb,g:S.gvw,col:S.col,i:S.items.map(function(o){return [o.c,+o.x.toFixed(2),+o.z.toFixed(2),o.r,o.zone]}),o:S.ops.map(function(o){return [o.t,o.wall,+o.c.toFixed(2),o.w,o.awn]})}}
function unpack(d){S.tr=d.tr;$('trSel').value=S.tr;S.name=d.n;S.water=d.w;S.curb=d.cu;S.gvw=d.g;S.col=d.col;S.items=[];S.ops=[];S.uid=1;d.i.forEach(function(a){var it=addItem(a[0],a[1],a[2],a[3]);it.zone=a[4]});d.o.forEach(function(a){S.ops.push({id:'o'+S.uid++,t:a[0],wall:a[1],c:a[2],w:a[3],awn:a[4],open:0,tg:0})});['wat','curb','gvw','sname','cBody','cAwn','cTxt'].forEach(function(i){var m={wat:S.water,curb:S.curb,gvw:S.gvw,sname:S.name,cBody:S.col.body,cAwn:S.col.awn,cTxt:S.col.txt};$(i).value=m[i]})}
$('bLink').onclick=function(){var s=btoa(unescape(encodeURIComponent(JSON.stringify(pack()))));var u=location.href.split('#')[0]+'#p='+s;location.hash='p='+s;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){msg('Ссылка на проект скопирована')},function(){msg('Ссылка в адресной строке: скопируйте её')})};
$('bCsv').onclick=function(){var rows=[['Позиция','Кол-во','Размеры, мм','Вес, кг','Мощность, кВт','Цена по прайсу, ₽','Источник']],m={};S.items.forEach(function(o){m[o.c]=(m[o.c]||0)+1});Object.keys(m).forEach(function(id){var c=cat(id);rows.push([c.name,m[id],Math.round(c.w*1000)+'x'+Math.round(c.d*1000)+'x'+Math.round(c.h*1000),c.kg,c.kw,c.price*m[id],c.url])});var k=cost();rows.push(['Прицеп',1,'','','',k.tr,T().url]);rows.push(['Запас на доставку и колебания цен (10%)','','','','',k.r,'']);rows.push(['Итого','','','','',k.tr+k.e+k.r,'']);
 var csv='\ufeff'+rows.map(function(r){return r.map(function(x){return '"'+String(x).replace(/"/g,'""')+'"'}).join(';')}).join('\n');var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='smeta-foodtruck.csv';a.click()};
$('bPng').onclick=function(){var a=document.createElement('a');a.href=V3.shot();a.download='foodtruck-3d.png';a.click()};$('bPrint').onclick=function(){window.print()};
/* ---------- чертежи ---------- */
var dwI=0;function dwShow(i){dwI=i;$('dwv').innerHTML=FTD.svg(i);[].forEach.call($('dwt').children,function(b,k){b.classList.toggle('on',k===i)})}
$('bDraw').onclick=function(){$('dwt').innerHTML=FTD.sheets.map(function(s,i){return '<button type="button" data-i="'+i+'">'+s.t+'</button>'}).join('');$('dw').classList.add('on');document.body.style.overflow='hidden';dwShow(dwI)};
$('dwt').onclick=function(e){var b=e.target.closest('button');if(b)dwShow(+b.dataset.i)};$('dwx').onclick=function(){$('dw').classList.remove('on');document.body.style.overflow=''};
function dwBlob(){return new Blob([FTD.svg(dwI)],{type:'image/svg+xml'})}
$('dwSvg').onclick=function(){var a=document.createElement('a');a.href=URL.createObjectURL(dwBlob());a.download='chertezh-'+FTD.sheets[dwI].id+'.svg';a.click()};
$('dwPng').onclick=function(){var img=new Image(),u=URL.createObjectURL(dwBlob());img.onload=function(){var c=document.createElement('canvas');c.width=4960;c.height=Math.round(4960*2970/4200);var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);var a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='chertezh-'+FTD.sheets[dwI].id+'.png';a.click()};img.src=u};
$('dwPdf').onclick=function(){var w=window.open('','_blank');if(!w){msg('Разрешите всплывающие окна для печати');return}var all=FTD.sheets.map(function(s,i){return '<div class="pg">'+FTD.svg(i)+'</div>'}).join('');w.document.write('<!doctype html><title>Чертежи фудтрака</title><style>@page{size:A3 landscape;margin:0}body{margin:0}.pg{width:420mm;height:297mm;page-break-after:always;overflow:hidden}svg{width:420mm;height:297mm;display:block}</style>'+all);w.document.close();setTimeout(function(){w.focus();w.print()},500)};
/* ---------- старт ---------- */
window.FT={toast:msg,S:S,T:T,cat:cat,aw:aw,ad:ad,rc:rc,wlen:wlen,tableUnder:tableUnder,check:check,cost:cost,weight:weight,dirty3:true,consume3:function(){var d=this.dirty3;this.dirty3=false;return d},select:function(id){S.sel=id;panel();redraw()},autoBtn:function(v){$('bAuto').classList.toggle('on',v)}};
reset();try{var mm=/#p=(.+)$/.exec(location.hash);if(mm)unpack(JSON.parse(decodeURIComponent(escape(atob(mm[1])))))}catch(e){}
$('trSel').innerHTML=Object.keys(TR).map(function(k){return '<option value="'+k+'">'+TR[k].name+' · '+fm(TR[k].price)+' ₽</option>'}).join('');$('trSel').value=S.tr;
['wat','curb','gvw'].forEach(function(i){$(i).value={wat:S.water,curb:S.curb,gvw:S.gvw}[i]});$('cBody').value=S.col.body;$('cAwn').value=S.col.awn;$('cTxt').value=S.col.txt;$('sname').value=S.name;
if(!S.items.length&&!/#p=/.test(location.hash))tpl('burger',1);
panel();redraw();window.addEventListener('resize',redraw);window.__S=S;window.__ck=check;
})();
