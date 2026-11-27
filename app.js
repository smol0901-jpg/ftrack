(function(){
var $=function(i){return document.getElementById(i)},fm=function(n){return Math.round(n).toLocaleString('ru-RU')};
/* ---------- меню ---------- */
var mt=$('menuTabs'),mb=$('menuBody'),cur=0,M=window.MENU;
function badge(p){var c=p<=32?'ok':p<=35?'mid':'bad';return '<span class="fcb '+c+'">'+p.toFixed(1).replace('.',',')+'%</span>'}
function drawMenu(){var m=M[cur],h='<p class="lead">'+m.tag+'. Средний чек '+m.check+', цель food cost '+m.fc+'.</p><div class="tw"><table class="mt2"><tr><th>Позиция</th><th>Себест., ₽</th><th>Цена, ₽</th><th>Food cost</th><th>Маржа, ₽</th></tr>';
 m.items.forEach(function(it,i){h+='<tr><td>'+it[0]+'</td><td><input type="number" min="0" data-i="'+i+'" data-k="1" value="'+it[1]+'"></td><td><input type="number" min="0" data-i="'+i+'" data-k="2" value="'+it[2]+'"></td><td id="fc'+i+'">'+badge(it[1]/it[2]*100)+'</td><td id="mg'+i+'">'+fm(it[2]-it[1])+'</td></tr>'});
 h+='</table></div><p class="note"><b>Аудитория:</b> '+m.aud+'. <b>Оборудование:</b> '+m.eq+'.<br>Данные: '+m.src+'. Цифры в таблице можно менять, food cost пересчитается.</p>';mb.innerHTML=h}
function tabs(){mt.innerHTML=M.map(function(m,i){return '<button type="button" class="chem-tab'+(i===cur?' active':'')+'" data-t="'+i+'">'+m.name+'</button>'}).join('')}
mt.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;cur=+b.dataset.t;tabs();drawMenu()});
mb.addEventListener('input',function(e){var t=e.target;if(!t.dataset.i)return;var m=M[cur],i=+t.dataset.i;m.items[i][+t.dataset.k]=+t.value||0;var it=m.items[i];$('fc'+i).innerHTML=it[2]?badge(it[1]/it[2]*100):'—';$('mg'+i).textContent=fm(it[2]-it[1])});
tabs();drawMenu();
/* ---------- калькулятор ---------- */
var F=['check','cpd','days','fc','tax','pay','rent','oth','inv','mon'];
var SC={cautious:[450,35,26,32,6,150000,30000,60000,2500000,8],market:[500,40,26,30,6,150000,30000,60000,2500000,10],pack:[500,100,26,30,6,270000,55000,125000,3300000,12]};
function val(k){return +$('k_'+k).value||0}
function calc(){var r=val('check')*val('cpd')*val('days'),fc=r*val('fc')/100,tx=r*val('tax')/100,fx=val('pay')+val('rent')+val('oth'),pr=r-fc-tx-fx,ann=pr*val('mon')/12,pb=ann>0?val('inv')/ann:0,
 unit=val('check')*(1-val('fc')/100-val('tax')/100),be=unit>0?fx/(unit*val('days')):0;
 var rows=[['Выручка',r],['Продукты',-fc],['Налог',-tx],['ФОТ, аренда, прочее',-fx]];
 $('calcOut').innerHTML=rows.map(function(x){return '<div class="cr"><span>'+x[0]+'</span><b>'+(x[1]<0?'−':'')+fm(Math.abs(x[1]))+' ₽</b></div>'}).join('')+
 '<div class="cr tot '+(pr>0?'pos':'neg')+'"><span>Прибыль в месяц работы</span><b>'+(pr<0?'−':'')+fm(Math.abs(pr))+' ₽'+(r?' · '+(pr/r*100).toFixed(0)+'%':'')+'</b></div>'+
 '<div class="cr"><span>Окупаемость вложений</span><b>'+(pb?(pb<120?pb.toFixed(0)+' мес. (календарных)':'более 10 лет'):'не окупается')+'</b></div>'+
 '<div class="cr"><span>Безубыточность</span><b>≈ '+Math.ceil(be)+' чеков в день</b></div>'}
function setSc(n){var v=SC[n];F.forEach(function(k,i){$('k_'+k).value=v[i]});[].forEach.call(document.querySelectorAll('#scBtns button'),function(b){b.classList.toggle('active',b.dataset.s===n)});calc()}
$('scBtns').addEventListener('click',function(e){var b=e.target.closest('button');if(b)setSc(b.dataset.s)});
F.forEach(function(k){$('k_'+k).addEventListener('input',function(){[].forEach.call(document.querySelectorAll('#scBtns button'),function(b){b.classList.remove('active')});calc()})});
setSc('market');
/* ---------- 3D-модель (Canvas 2D, без внешних библиотек, работает офлайн) ---------- */

/* ---------- чек-лист смены ---------- */
(function(){var L={open:['Медкнижки и допуск персонала, осмотр рук','Санодежда, колпак, перчатки','Температура холодильников и морозильника записана','Проверка сроков годности и маркировки','Поверхности и инвентарь продезинфицированы','Вода, слив, мыло, антисептик, полотенца','Фритюр и гриль прогреты, вытяжка включена','Термометр-щуп и дезраствор на месте'],close:['Остатки промаркированы или списаны','Фритюрный жир отфильтрован, записан','Гриль и зонт очищены','Мойка, пол и ветошь обработаны','Мусор вынесен, слив опорожнён','Температуры холодильников записаны','Вода и газ/электричество отключены','Выручка и касса закрыты']},K='skcl',st={};try{st=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}
function draw(){['open','close'].forEach(function(k){var e=document.getElementById('cl_'+k);if(!e)return;e.innerHTML=L[k].map(function(t,i){var id=k+i;return '<label class="clr"><input type="checkbox" data-id="'+id+'"'+(st[id]?' checked':'')+'> '+t+'</label>'}).join('')})}
document.addEventListener('change',function(e){var i=e.target.dataset&&e.target.dataset.id;if(!i)return;st[i]=e.target.checked;try{localStorage.setItem(K,JSON.stringify(st))}catch(x){}});
var r=document.getElementById('clReset');if(r)r.addEventListener('click',function(){st={};try{localStorage.removeItem(K)}catch(x){}draw()});draw()})();
var cv=$('m3d');if(!cv)return;var ctx=cv.getContext('2d'),P=[],S=[];
function hex(c){return [parseInt(c.substr(1,2),16),parseInt(c.substr(3,2),16),parseInt(c.substr(5,2),16)]}
function box(x,y,z,w,h,d,c,t,n){var v=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]];
 var F6=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]],ct=[x+w/2,y+h/2,z+d/2];
 F6.forEach(function(f){var p=f.map(function(i){return v[i]}),fc=[0,1,2].map(function(a){return (p[0][a]+p[2][a])/2}),nn=[fc[0]-ct[0],fc[1]-ct[1],fc[2]-ct[2]],l=Math.hypot(nn[0],nn[1],nn[2])||1;
  P.push({p:p,n:[nn[0]/l,nn[1]/l,nn[2]/l],c:hex(c),t:t});});
 S.push({x:x,y:y,z:z,w:w,h:h,d:d,n:n,t:t,c:c})}
function wheel(cx,cy,z,r,len){var N=14,a=[],b=[],i;for(i=0;i<N;i++){var t=i/N*Math.PI*2;a.push([cx+r*Math.cos(t),cy+r*Math.sin(t),z]);b.push([cx+r*Math.cos(t),cy+r*Math.sin(t),z+len])}
 for(i=0;i<N;i++){var j=(i+1)%N,m=(i+.5)/N*Math.PI*2;P.push({p:[a[i],a[j],b[j],b[i]],n:[Math.cos(m),Math.sin(m),0],c:[30,34,40],t:'ext'})}
 P.push({p:a.slice().reverse(),n:[0,0,-1],c:[60,66,74],t:'ext'});P.push({p:b,n:[0,0,1],c:[60,66,74],t:'ext'})}
var Y0=.5,SH='#dfe6ee',IN='shell';
box(0,.42,0,4.5,.08,2.2,'#7f8b99','ext');
box(0,Y0,0,4.5,2.4,.05,SH,IN);box(0,Y0,0,.05,2.4,.7,SH,IN);box(0,Y0,1.5,.05,2.4,.7,SH,IN);box(0,2.2,.7,.05,.7,.8,SH,IN);box(-.02,Y0,.7,.03,1.7,.8,'#2e9e5b','ext','вход');
box(4.45,Y0,0,.05,2.4,2.2,SH,IN);
box(0,Y0,2.15,2.3,2.4,.05,SH,'front');box(4.3,Y0,2.15,.2,2.4,.05,SH,'front');box(2.3,Y0,2.15,2,1.05,.05,SH,'front');box(2.3,2.35,2.15,2,.55,.05,SH,'front');box(2.3,1.55,2.16,2,.8,.01,'#0e1a26','front');
box(-.02,2.9,-.02,4.54,.06,2.24,'#c9d3de','roof');
box(2.2,2.42,2.2,2.2,.05,.6,'#f2b705','ext','навес');box(2.45,2.96,2.0,1.7,.3,.2,'#f2b705','ext','вывеска');
box(1.2,2.95,1.55,.3,.35,.3,'#9aa6b3','ext');
box(-1.1,.42,1.07,1.1,.07,.06,'#555e69','ext');box(-1.15,.38,1,.12,.16,.2,'#555e69','ext');
wheel(2.4,.3,-.17,.3,.22);wheel(3.0,.3,-.17,.3,.22);wheel(2.4,.3,2.15,.3,.22);wheel(3.0,.3,2.15,.3,.22);
var EQ=[[0,0,.45,.65,1.8,'#7d8da1','Шкаф'],[.45,0,.65,.65,1.9,'#4f9bd1','Холод. шкаф'],[1.1,0,1,.65,.9,'#a9bccd','Мойка'],[2.1,0,.4,.65,.9,'#3bb89f','Руки'],[2.5,0,.8,.65,.9,'#b4bfcb','Стол'],[3.3,0,1.1,.65,.9,'#4f9bd1','Морозильник'],
 [.7,1.45,.8,.65,.9,'#e0622d','Гриль'],[1.5,1.45,.6,.65,.9,'#e0622d','Фритюр'],[2.1,1.45,1.2,.65,.9,'#4cc38a','Сборка'],[3.3,1.45,1.1,.65,1.2,'#4f9bd1','Витрина']];
EQ.forEach(function(e){box(e[0]+.05,Y0,e[1]+.05,e[2]-.02,e[4],e[3]-.02,e[5],'eq',e[6])});
box(.75,2.0,1.5,1.4,.4,.6,'#f2b705','eq','Зонт');
var yaw=Math.PI-.6,pit=.32,zoom=1,inside=false,auto=true,drag=null,C=[2.25,1.55,1.1];
function draw(){var dpr=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(cv.width!==w*dpr){cv.width=w*dpr;cv.height=h*dpr}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 var cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit),D=9,f=Math.min(w,h*1.5)*.8*zoom;
 function T(p){var x=p[0]-C[0],y=p[1]-C[1],z=p[2]-C[2],x1=cy*x+sy*z,z1=-sy*x+cy*z,y2=cp*y+sp*z1,z2=-sp*y+cp*z1;return [x1,y2,z2+D]}
 function R(n){var x1=cy*n[0]+sy*n[2],z1=-sy*n[0]+cy*n[2];return [x1,cp*n[1]+sp*z1,-sp*n[1]+cp*z1]}
 function J(q){var k=f/q[2]*D/ D*1;return [w/2+q[0]*k*1.0,h*.58-q[1]*k]}
 var F=[];
 P.forEach(function(q){if(inside&&(q.t==='roof'||q.t==='front'))return;if(!inside&&q.t==='eq')return;var pp=q.p.map(T),fc=[0,0,0];pp.forEach(function(a){fc[0]+=a[0]/pp.length;fc[1]+=a[1]/pp.length;fc[2]+=a[2]/pp.length});
  var n=R(q.n);if(fc[0]*n[0]+fc[1]*n[1]+(fc[2]-0)*n[2]>=0)return;F.push({pp:pp,z:fc[2],n:n,c:q.c,t:q.t})});
 var gp=[[-1.2,0,-.8],[5.7,0,-.8],[5.7,0,3],[-1.2,0,3]].map(T).map(J);ctx.fillStyle='rgba(120,135,150,.18)';ctx.beginPath();gp.forEach(function(a,i){i?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1])});ctx.fill();
 var Ly=function(q){return inside&&q.t==='eq'?1:0};F.sort(function(a,b){return Ly(a)-Ly(b)||b.z-a.z});
 F.forEach(function(q){var s=.55+.45*Math.max(0,q.n[0]*-.4+q.n[1]*.8+q.n[2]*-.45),a=(inside&&q.t==='shell')?.22:1;
  ctx.fillStyle='rgba('+Math.round(q.c[0]*s)+','+Math.round(q.c[1]*s)+','+Math.round(q.c[2]*s)+','+a+')';ctx.strokeStyle=(inside&&q.t==='shell')?'rgba(200,215,230,.5)':'rgba(10,20,30,.4)';ctx.lineWidth=1;
  ctx.beginPath();q.pp.map(J).forEach(function(a,i){i?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1])});ctx.closePath();ctx.fill();ctx.stroke()});
 if(inside){ctx.font='600 11px Onest,sans-serif';ctx.textAlign='center';S.forEach(function(b){if(b.t!=='eq'||!b.n)return;var q=J(T([b.x+b.w/2,b.y+b.h,b.z+b.d/2]));ctx.fillStyle='rgba(15,23,34,.75)';var tw=ctx.measureText(b.n).width+8;ctx.fillRect(q[0]-tw/2,q[1]-12,tw,15);ctx.fillStyle='#fff';ctx.fillText(b.n,q[0],q[1]-1)})}}
function loop(){if(auto&&!drag)yaw+=.004;draw();requestAnimationFrame(loop)}
cv.addEventListener('pointerdown',function(e){drag={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',function(e){if(!drag)return;yaw+=(e.clientX-drag.x)*.01;pit=Math.max(-.2,Math.min(1.2,pit+(e.clientY-drag.y)*.01));drag={x:e.clientX,y:e.clientY}});
['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){drag=null;auto=false;$('m3dAuto').classList.remove('active')})});
cv.addEventListener('wheel',function(e){e.preventDefault();zoom=Math.max(.6,Math.min(2.2,zoom*(e.deltaY<0?1.08:.92)))},{passive:false});
$('m3dIn').addEventListener('click',function(){inside=!inside;this.classList.toggle('active',inside);this.textContent=inside?'Снаружи':'Разрез: внутри'});
$('m3dAuto').addEventListener('click',function(){auto=!auto;this.classList.toggle('active',auto)});
$('m3dZ').addEventListener('click',function(){zoom=Math.min(2.2,zoom*1.2)});$('m3dY').addEventListener('click',function(){zoom=Math.max(.6,zoom/1.2)});
$('m3dObj').addEventListener('click',function(){var o='# STREET KITCHEN / Vagon 2.0, 3D model (m)\n',k=1;P.forEach(function(q,i){o+='o f'+i+'\n';q.p.forEach(function(v){o+='v '+v[0].toFixed(3)+' '+v[1].toFixed(3)+' '+v[2].toFixed(3)+'\n'});o+='f '+q.p.map(function(_,j){return k+j}).join(' ')+'\n';k+=q.p.length});
 var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([o],{type:'text/plain'}));a.download='street-kitchen-vagon-2.obj';a.click()});
loop();window.__m3d={set:function(y,p,i){yaw=y;pit=p;inside=!!i;auto=false}};
})();
