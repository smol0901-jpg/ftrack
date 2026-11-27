/* WebGL-просмотр фудтрака: z-buffer, свет, материалы (сталь, краска, ткань, стекло), тени, дверцы, режим «внутри». */
(function(){'use strict';
var FT=window.FT,S=FT.S,Y0=.5,cv=document.getElementById('c3d'),gl=cv.getContext('webgl',{antialias:true,alpha:true,stencil:true,premultipliedAlpha:false});
if(!gl){cv.parentNode.insertBefore(Object.assign(document.createElement('div'),{className:'nogl',textContent:'Ваш браузер не поддерживает WebGL: 3D недоступно, план и расчёты работают.'}),cv);cv.style.display='none';window.V3={dirty:function(){},mode:function(){},reset:function(){}};return}
/* --- матрицы --- */
function I(){return [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
function mul(a,b){var o=new Array(16),i,j,k;for(i=0;i<4;i++)for(j=0;j<4;j++){var s=0;for(k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
function Tr(x,y,z){var m=I();m[12]=x;m[13]=y;m[14]=z;return m}
function Ry(a){var m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m}
function pt(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]}
function nv(m,n){return [m[0]*n[0]+m[4]*n[1]+m[8]*n[2],m[1]*n[0]+m[5]*n[1]+m[9]*n[2],m[2]*n[0]+m[6]*n[1]+m[10]*n[2]]}
function persp(f,a,n,fa){var t=1/Math.tan(f/2),m=new Array(16).fill(0);m[0]=t/a;m[5]=t;m[10]=(fa+n)/(n-fa);m[11]=-1;m[14]=2*fa*n/(n-fa);return m}
function look(e,t,u){var z=norm([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),x=norm(cross(u,z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}function norm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
/* --- шейдеры --- */
function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o}
var VS='attribute vec3 aP,aN,aC;attribute vec2 aM,aT;uniform mat4 uVP;varying vec3 vP,vN,vC;varying vec2 vM,vT;void main(){vP=aP;vN=aN;vC=aC;vM=aM;vT=aT;gl_Position=uVP*vec4(aP,1.);}';
var FS='precision mediump float;varying vec3 vP,vN,vC;varying vec2 vM,vT;uniform vec3 uEye;uniform float uAlpha,uUnlit,uTex,uIn,uShadow;uniform sampler2D uS;'+
'void main(){if(uShadow>.5){gl_FragColor=vec4(0.,0.,0.,.3);return;}vec3 n=normalize(vN),V=normalize(uEye-vP);if(dot(n,V)<0.)n=-n;vec3 base=vC;float a=1.;if(uTex>.5){vec4 t=texture2D(uS,vT);base=t.rgb;a=t.a;}'+
'if(uUnlit>.5){gl_FragColor=vec4(base,a*uAlpha);return;}'+
'vec3 L=normalize(vec3(-.5,.85,.55)),L2=normalize(vec3(.6,.25,-.7));float d=max(dot(n,L),0.),d2=max(dot(n,L2),0.)*.3,h=.5+.5*n.y;'+
'vec3 amb=mix(vec3(.34,.35,.38),vec3(.66,.70,.76),h);amb+=uIn*vec3(.07,.07,.08);'+
'vec3 col=base*(amb+vec3(1.,.97,.92)*d*(.8-.25*uIn)+vec3(.7,.8,1.)*d2);'+
'vec3 R=reflect(-V,n);float sky=smoothstep(-.35,.8,R.y);vec3 env=mix(vec3(.20,.22,.25),vec3(.9,.94,1.),sky);env+=vec3(.5)*smoothstep(.55,.9,sin(R.x*2.2+R.z*1.7+1.))*step(.1,R.y);'+
'col=mix(col,base*env*1.3,vM.x*.8);vec3 H=normalize(L+V);float sp=pow(max(dot(n,H),0.),mix(110.,14.,vM.y));col+=vec3(1.)*sp*(.18+.6*vM.x)*(1.-vM.y*.8);'+
'gl_FragColor=vec4(col,a*uAlpha);}';
var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
var A={},U={};['aP','aN','aC','aM','aT'].forEach(function(n){A[n]=gl.getAttribLocation(pr,n);gl.enableVertexAttribArray(A[n])});['uVP','uEye','uAlpha','uUnlit','uTex','uIn','uShadow','uS'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
/* --- меш --- */
function MB(){this.d=[];this.n=0;this.buf=null}
MB.prototype.v=function(p,n,c,m,t){this.d.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],m[0],m[1],t?t[0]:0,t?t[1]:0);this.n++};
MB.prototype.quad=function(M,a,b,c,d,col,mt,uv,nrm){var P=[a,b,c,d].map(function(q){return pt(M,q)}),n=nrm?nv(M,nrm):norm(cross([P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]])),u=uv||[[0,0],[1,0],[1,1],[0,1]],s=this;[0,1,2,0,2,3].forEach(function(i){s.v(P[i],n,col,mt,u[i])})};
MB.prototype.box=function(M,x,y,z,w,h,d,col,mt){var p=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]],s=this,m=mt||[0,.6];[[0,3,2,1,[0,0,-1]],[4,5,6,7,[0,0,1]],[0,4,7,3,[-1,0,0]],[1,2,6,5,[1,0,0]],[0,1,5,4,[0,-1,0]],[3,7,6,2,[0,1,0]]].forEach(function(f){s.quad(M,p[f[0]],p[f[1]],p[f[2]],p[f[3]],col,m,null,f[4])})};
MB.prototype.cyl=function(M,cx,cy,cz,r,h,col,mt,axis,seg){seg=seg||14;var s=this,m=mt||[.5,.4],ring=function(i,hh){var a=i/seg*Math.PI*2,c=Math.cos(a)*r,sn=Math.sin(a)*r;return axis==='x'?[cx+hh,cy+c,cz+sn]:axis==='z'?[cx+c,cy+sn,cz+hh]:[cx+c,cy+hh,cz+sn]},nr=function(i){var a=(i+.5)/seg*Math.PI*2,c=Math.cos(a),sn=Math.sin(a);return axis==='x'?[0,c,sn]:axis==='z'?[c,sn,0]:[c,0,sn]};
 for(var i=0;i<seg;i++){var j=i+1;s.quad(M,ring(i,0),ring(j,0),ring(j,h),ring(i,h),col,m,null,nr(i));var ax=axis==='x'?[1,0,0]:axis==='z'?[0,0,1]:[0,1,0],c0=axis==='x'?[cx,cy,cz]:axis==='z'?[cx,cy,cz]:[cx,cy,cz],c1=axis==='x'?[cx+h,cy,cz]:axis==='z'?[cx,cy,cz+h]:[cx,cy+h,cz];
  [[c1,ring(i,h),ring(j,h),1],[c0,ring(j,0),ring(i,0),-1]].forEach(function(t){var n=[ax[0]*t[3],ax[1]*t[3],ax[2]*t[3]];s.v(pt(M,t[0]),nv(M,n),col,m);s.v(pt(M,t[1]),nv(M,n),col,m);s.v(pt(M,t[2]),nv(M,n),col,m)})}};
MB.prototype.up=function(){if(!this.buf)this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.d),gl.DYNAMIC_DRAW)};
MB.prototype.draw=function(){if(!this.n)return;gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);var f=52;gl.vertexAttribPointer(A.aP,3,gl.FLOAT,false,f,0);gl.vertexAttribPointer(A.aN,3,gl.FLOAT,false,f,12);gl.vertexAttribPointer(A.aC,3,gl.FLOAT,false,f,24);gl.vertexAttribPointer(A.aM,2,gl.FLOAT,false,f,36);gl.vertexAttribPointer(A.aT,2,gl.FLOAT,false,f,44);gl.drawArrays(gl.TRIANGLES,0,this.n)};
function hx(c){return [parseInt(c.substr(1,2),16)/255,parseInt(c.substr(3,2),16)/255,parseInt(c.substr(5,2),16)/255]}
function tex(src){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
function pow2(n){return n>0&&(n&(n-1))===0}
/* --- материалы --- */
var M={steel:[hx('#cfd4da'),[.9,.35]],steelD:[hx('#9aa1aa'),[.9,.42]],chrome:[hx('#eceff2'),[1,.12]],white:[hx('#f1f3f5'),[.25,.4]],black:[hx('#1b1e23'),[.2,.55]],rub:[hx('#25282d'),[0,.9]],glass:[hx('#9fc7dd'),[.2,.1]],oil:[hx('#c79a2b'),[.3,.3]],red:[hx('#d6342c'),[0,.5]],green:[hx('#2e9e5b'),[0,.5]],plate:[hx('#575d66'),[.85,.45]],inner:[hx('#e6e9ec'),[.2,.5]],dark:[hx('#0e1218'),[0,.8]]};
function m(k){return M[k]}
var texCache={},texQ=[];
function canvasTex(w,h,fn){var c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
var groundTex=tex(canvasTex(256,256,function(g,w,h){var r=g.createRadialGradient(w/2,h/2,10,w/2,h/2,w/2);r.addColorStop(0,'rgba(92,102,116,1)');r.addColorStop(.55,'rgba(80,90,104,.95)');r.addColorStop(1,'rgba(70,80,94,0)');g.fillStyle=r;g.fillRect(0,0,w,h)}));
var floorTex=tex(canvasTex(256,256,function(g,w,h){g.fillStyle='#4a4f57';g.fillRect(0,0,w,h);g.strokeStyle='rgba(255,255,255,.07)';g.lineWidth=2;for(var i=0;i<=w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i-40,h);g.stroke();g.beginPath();g.moveTo(i,0);g.lineTo(i+40,h);g.stroke()}}));
var signCv=document.createElement('canvas');signCv.width=1024;signCv.height=200;var signTex=tex(signCv),lastSign='';
function drawSign(){var key=S.name+S.col.txt+S.col.body;if(key===lastSign)return;lastSign=key;var g=signCv.getContext('2d');g.fillStyle='#10161e';g.fillRect(0,0,1024,200);g.fillStyle=S.col.txt;g.textAlign='center';g.textBaseline='middle';var sz=118,s=S.name||' ';g.font='800 '+sz+'px Onest,Arial,sans-serif';while(g.measureText(s).width>960&&sz>24){sz-=6;g.font='800 '+sz+'px Onest,Arial,sans-serif'}g.fillText(s,512,104);gl.bindTexture(gl.TEXTURE_2D,signTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,signCv)}
var decalTex=null,decalSrc=null;
/* --- сцена --- */
var st=new MB(),tr=new MB(),glow=new MB(),shw=new MB(),dyn=new MB(),dynT=new MB(),texQuads=[],picks=[],built='';
function IT(it){var c=FT.cat(it.c),w=FT.aw(it),d=FT.ad(it);return mul(mul(Tr(it.x+w/2,0,it.z+d/2),Ry(-it.r*Math.PI/2)),Tr(-c.w/2,0,-c.d/2))}
function fl(P){return [P[0]-P[1]*(-.5/.85),0.003,P[2]-P[1]*(.55/.85)]}
function shBox(M,x,y,z,w,h,d){[[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d],[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+d],[x,y+h,z+d]];var p=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]].map(function(q){return fl(pt(M,q))});[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]].forEach(function(f){shw.quad(I(),p[f[0]],p[f[1]],p[f[2]],p[f[3]],[0,0,0],[0,1],null,[0,1,0])})}
function wallSeg(w,a,b,y0,y1,cut){var t=FT.T(),th=.05,col=hx(S.col.body),I4=I(),mt=[.3,.45];if(y1-y0<.01||b-a<.01)return;var B=cut?tr:st;
 for(var s=a;s<b-.001;s+=1){var e=Math.min(b,s+1),Y=Y0+y0,h=y1-y0;
  if(w==='back'){B.box(I4,s,Y,-th,e-s,h,th,col,mt);st.box(I4,s,Y,0,e-s,h,.012,hx('#e6eaee'),[.1,.6])}
  else if(w==='front'){B.box(I4,s,Y,t.W,e-s,h,th,col,mt);st.box(I4,s,Y,t.W-.012,e-s,h,.012,hx('#e6eaee'),[.1,.6])}
  else if(w==='left'){B.box(I4,-th,Y,s,th,h,e-s,col,mt);st.box(I4,0,Y,s,.012,h,e-s,hx('#e6eaee'),[.1,.6])}
  else{B.box(I4,t.L,Y,s,th,h,e-s,col,mt);st.box(I4,t.L-.012,Y,s,.012,h,e-s,hx('#e6eaee'),[.1,.6])}}}
function wpt(w,s,y){var t=FT.T();return w==='back'?[s,y,0]:w==='front'?[s,y,t.W]:w==='left'?[0,y,s]:[t.L,y,s]}
var cutMode=false,fpvMode=false;
function buildStatic(){st=new MB();tr=new MB();glow=new MB();shw=new MB();texQuads=[];drawSign();var t=FT.T(),L=t.L,W=t.W,H=t.H,I4=I(),col=hx(S.col.body),cut=cutMode&&!fpvMode,pt0=[0,0,0];
 /* рама, пол */
 st.box(I4,-.06,Y0-.1,-.06,L+.12,.1,W+.12,hx('#5b626c'),[.6,.5]);
 texQuads.push({q:[[0,Y0+.001,0],[L,Y0+.001,0],[L,Y0+.001,W],[0,Y0+.001,W]],t:'floor',uv:[[0,0],[L*1.5,0],[L*1.5,W*1.5],[0,W*1.5]],n:[0,1,0]});
 /* стены с проёмами */
 ['back','front','left','right'].forEach(function(w){var ops=S.ops.filter(function(o){return o.wall===w}).sort(function(a,b){return a.c-b.c}),len=FT.wlen(w),cur=0;
  ops.forEach(function(o){var a=o.c-o.w/2,b=o.c+o.w/2,y0=o.t==='win'?1.05:0,y1=o.t==='win'?1.85:2.05,skipF=cut&&w==='front';
   if(!skipF){wallSeg(w,cur,a,0,H,cut);wallSeg(w,a,b,0,y0,cut);wallSeg(w,a,b,y1,H,cut)}cur=b;
   if(o.t==='win'&&!skipF){wframe(w,a,b,y0,y1)}});
  if(!(cut&&w==='front'))wallSeg(w,cur,len,0,H,cut)});
 /* крыша и потолок */
 if(!cut){st.box(I4,-.08,Y0+H,-.08,L+.16,.08,W+.16,hx('#d5dbe2'),[.5,.4]);st.box(I4,.3,Y0+H-.03,.3,L-.6,.03,.06,hx('#fff'),[0,1]);glow.box(I4,.3,Y0+H-.035,.3,L-.6,.012,.06,[1,1,.95],[0,1]);glow.box(I4,.3,Y0+H-.035,W-.36,L-.6,.012,.06,[1,1,.95],[0,1]);
  st.box(I4,L*.18,Y0+H+.08,W*.25,.8,.18,.55,hx('#e9edf1'),[.3,.4]);st.box(I4,L*.18+.05,Y0+H+.26,W*.25+.05,.7,.015,.45,hx('#b9c0c8'),[.5,.4])}
 /* колёса, дышло, огни */
 var ax=t.axle*L;[ax,ax+.8].forEach(function(x){[-.215,W+.015].forEach(function(z){wheel(x,z)})});[[ax-.1,-.26],[ax-.1,W+.04]].forEach(function(a){st.box(I4,a[0],Y0-.06,a[1],1.1,.09,.28,col,[.3,.5])});
 var hb=Tr(0,0,0);st.box(I4,-1.15,Y0-.07,W/2-.3,1.15,.06,.05,m('steelD')[0],m('steelD')[1]);st.box(I4,-1.15,Y0-.07,W/2+.25,1.15,.06,.05,m('steelD')[0],m('steelD')[1]);st.cyl(I4,-1.2,Y0-.13,W/2,.07,.14,m('black')[0],m('black')[1],'y');st.cyl(I4,-.95,Y0-.4,W/2,.03,.34,m('steelD')[0],m('steelD')[1],'y');st.cyl(I4,-.95,.08,W/2,.08,.04,m('rub')[0],[0,.9],'y');
 [[L+.01,0],[L+.01,W-.12]].forEach(function(a){glow.box(I4,a[0],Y0+.22,a[1],.03,.12,.12,[.95,.1,.08],[0,1])});[[.02,.0],[.02,W-.06]].forEach(function(a){glow.box(I4,-.04,Y0+.3,a[1],.03,.08,.06,[1,.7,.1],[0,1])});
 st.box(I4,-.55,Y0-.1,W/2-.45,.5,.03,.9,m('steel')[0],m('steel')[1]);
 /* тень */
 var sc=mul(I(),I());shBox(sc,-.06,Y0-.1,-.06,L+.12,H+.28,W+.12);[ax,ax+.8].forEach(function(x){[0,1].forEach(function(s){shBox(sc,x-.3,.0,s?W:-.2,.6,.6,.2)})});
 S.ops.forEach(function(o){if(o.t==='win'&&o.awn&&o.wall==='front')shBox(sc,o.c-o.w/2-.1,Y0+1.9,W,o.w+.2,.05,.72)});shBox(sc,-1.2,Y0-.12,W/2-.3,1.2,.06,.6);
 /* оборудование (только в режиме «внутри»; снаружи спрятано за стенами) */
 S.items.forEach(function(it){equip(it,S.sel===it.id)});
 /* навес, вывеска */
 S.ops.forEach(function(o){if(o.t==='win'&&o.awn&&o.wall==='front'&&!cut)awning(o)});
 var fw=S.ops.filter(function(o){return o.wall==='front'&&o.t==='win'})[0],sx=fw?fw.c:L/2,sw=Math.min(2.6,L*.55);
 if(!cut){texQuads.push({q:[[sx-sw/2,Y0+H-.06,W+.07],[sx+sw/2,Y0+H-.06,W+.07],[sx+sw/2,Y0+H-.3,W+.07],[sx-sw/2,Y0+H-.3,W+.07]],t:'sign',unlit:1,n:[0,0,1]});st.box(I4,sx-sw/2-.03,Y0+H-.33,W+.045,sw+.06,.29,.012,hx('#10161e'),[.5,.4])}
 if(S.decal&&S.decal.img){var d=S.decal;if(!d.t){d.t=tex(prep(d.img))}var dw=d.scale,dh=dw*d.img.height/d.img.width,cy=Y0+H*.5+d.dy,o2=d.off;texQuads.push({q:d.wall==='front'?[[o2-dw/2,cy+dh/2,W+.07],[o2+dw/2,cy+dh/2,W+.07],[o2+dw/2,cy-dh/2,W+.07],[o2-dw/2,cy-dh/2,W+.07]]:[[o2+dw/2,cy+dh/2,-.07],[o2-dw/2,cy+dh/2,-.07],[o2-dw/2,cy-dh/2,-.07],[o2+dw/2,cy-dh/2,-.07]],t:'decal',n:[0,0,d.wall==='front'?1:-1]})}
 st.up();tr.up();glow.up();shw.up()}
function prep(img){var c=document.createElement('canvas'),p=1;while(p<img.width&&p<1024)p*=2;var q=1;while(q<img.height&&q<1024)q*=2;c.width=p;c.height=q;c.getContext('2d').drawImage(img,0,0,p,q);return c}
function wframe(w,a,b,y0,y1){var I4=I(),f=.045,c=hx('#e9eef3'),Y=Y0+y0,h=y1-y0;if(w==='front'||w==='back'){var z=w==='front'?FT.T().W-.01:-.04;st.box(I4,a-f,Y-f,z,b-a+2*f,f,.06,c,[.4,.4]);st.box(I4,a-f,Y+h,z,b-a+2*f,f,.06,c,[.4,.4]);st.box(I4,a-f,Y,z,f,h,.06,c,[.4,.4]);st.box(I4,b,Y,z,f,h,.06,c,[.4,.4])}
 else{var x=w==='left'?-.04:FT.T().L-.01;st.box(I4,x,Y-f,a-f,.06,f,b-a+2*f,c,[.4,.4]);st.box(I4,x,Y+h,a-f,.06,f,b-a+2*f,c,[.4,.4]);st.box(I4,x,Y,a-f,.06,h,f,c,[.4,.4]);st.box(I4,x,Y,b,.06,h,f,c,[.4,.4])}}
function awning(o){var W=FT.T().W,a=o.c-o.w/2-.12,b=o.c+o.w/2+.12,y=Y0+1.98,n=8,I4=I();for(var i=0;i<n;i++){var x0=a+(b-a)*i/n,x1=a+(b-a)*(i+1)/n,c=i%2?[1,1,1]:hx(S.col.awn);st.quad(I4,[x0,y,W+.02],[x1,y,W+.02],[x1,y-.22,W+.78],[x0,y-.22,W+.78],c,[0,.95]);st.quad(I4,[x0,y-.22,W+.78],[x1,y-.22,W+.78],[x1,y-.3,W+.78],[x0,y-.3,W+.78],c,[0,.95])}
 [a,b].forEach(function(x){st.cyl(I4,x,y-.1,W+.4,.012,.6,m('steelD')[0],m('steelD')[1],'z',6)});st.box(I4,a,Y0+1.05+.8-.03,W,b-a,.04,.22,m('steel')[0],m('steel')[1])}
function wheel(x,z){var I4=I(),N=Tr(0,0,0);st.cyl(I4,x,Y0-.22+.3-.3+.0,z,.0,0,[0,0,0],[0,1],'z',3);var cy=.32;st.cyl(I4,x,cy,z,.32,.2,m('rub')[0],[0,.9],'z',18);st.cyl(I4,x,cy,z+(z<0?.0:.0)-.001,.19,.205,m('chrome')[0],m('chrome')[1],'z',14);st.cyl(I4,x,cy,z-.002,.06,.21,m('steelD')[0],m('steelD')[1],'z',8)}
/* --- модели оборудования --- */
function equip(it,sel){var c=FT.cat(it.c),Mx=IT(it),B=st,y=c.y0!=null?Y0+c.y0:Y0,w=c.w,d=c.d,h=c.h,S1=m('steel'),S2=m('steelD'),tt=c.type;
 if(c.tab){var tb=FT.tableUnder(it);y=Y0+.85+(tb?0:0)}
 var Y=y;if(tt==='table'){B.box(Mx,0,Y+h-.04,0,w,.04,d,S1[0],S1[1]);B.box(Mx,.02,Y+h-.1,.02,w-.04,.06,d-.04,S2[0],S2[1]);B.box(Mx,0,Y+h-.015,0,w,.015,.02,S1[0],S1[1]);B.box(Mx,0,Y+h-.04,0,w,.1,.02,S1[0],S1[1]);[[.03,.03],[w-.07,.03],[.03,d-.07],[w-.07,d-.07]].forEach(function(l){B.box(Mx,l[0],Y,l[1],.04,h-.04,.04,S2[0],S2[1])});B.box(Mx,.03,Y+.2,.03,w-.06,.02,d-.06,S2[0],S2[1]);var zc=it.zone==='raw'?M.red:M.green;B.box(Mx,.1,Y+h,d-.05,w-.2,.008,.02,zc[0],zc[1]);B.box(Mx,w/2-.15,Y+h,d*.35,.3,.018,.22,it.zone==='raw'?hx('#e8b8b3'):hx('#b8e0c4'),[0,.7])}
 else if(tt==='sink'){B.box(Mx,0,Y+h-.05,0,w,.05,d,S1[0],S1[1]);B.box(Mx,0,Y+h-.05,0,w,.18,.025,S1[0],S1[1]);for(var k=0;k<2;k++){var bx=.05+k*(w/2);B.box(Mx,bx,Y+h-.0505,.07,w/2-.1,.052,d-.16,S2[0],S2[1]);B.box(Mx,bx+.02,Y+h-.2,.09,w/2-.14,.15,d-.2,hx('#8c939c'),[.7,.5])}
  [[.03,.03],[w-.07,.03],[.03,d-.07],[w-.07,d-.07]].forEach(function(l){B.box(Mx,l[0],Y,l[1],.04,h-.2,.04,S2[0],S2[1])});B.cyl(Mx,w/2,Y+h,.06,.018,.28,M.chrome[0],M.chrome[1],'y');B.cyl(Mx,w/2,Y+h+.26,.06,.014,.2,M.chrome[0],M.chrome[1],'z');B.cyl(Mx,w/2-.05,Y+h+.02,.06,.02,.04,M.red[0],[.3,.4],'y',8);B.cyl(Mx,w/2+.05,Y+h+.02,.06,.02,.04,hx('#2f6fd6'),[.3,.4],'y',8)}
 else if(tt==='hand'){B.box(Mx,0,Y,0,w,.1,d,M.white[0],[.3,.35]);B.box(Mx,.05,Y+.09,.05,w-.1,.02,d-.1,hx('#cfd5db'),[.6,.35]);B.cyl(Mx,w/2,Y+.1,.04,.016,.2,M.chrome[0],M.chrome[1],'y',10);B.cyl(Mx,w/2,Y+.28,.04,.012,.14,M.chrome[0],M.chrome[1],'z',8);B.box(Mx,0,Y-.5,0,w,.5,.015,S1[0],S1[1]);B.cyl(Mx,w/2,Y-.4,d*.5,.02,.4,M.black[0],M.black[1],'y',8);B.box(Mx,-.02,Y+.14,0,.1,.18,.1,M.white[0],[.2,.4]);}
 else if(tt==='fridge'||tt==='freezer'){var cl=tt==='freezer'?hx('#e4edf5'):hx('#d9dee4'),t0=.045;B.box(Mx,0,Y+.06,0,w,h-.06,.04,cl,[.7,.4]);B.box(Mx,0,Y+.06,0,t0,h-.06,d,cl,[.7,.4]);B.box(Mx,w-t0,Y+.06,0,t0,h-.06,d,cl,[.7,.4]);B.box(Mx,0,Y+h-t0,0,w,t0,d,cl,[.7,.4]);B.box(Mx,0,Y+.06,0,w,t0,d,cl,[.7,.4]);B.box(Mx,t0,Y+.1,.04,w-2*t0,h-.16,d-.09,M.inner[0],[.1,.6]);for(var s=1;s<6;s++)B.box(Mx,t0+.01,Y+.1+s*(h-.2)/6,.06,w-2*t0-.02,.012,d-.14,hx('#b9c0c8'),[.8,.4]);
  B.box(Mx,0,Y,0,w,.06,d,M.dark[0],[0,.8]);B.box(Mx,.04,Y,.04,.05,.06,.05,M.black[0],[0,.8]);B.box(Mx,w*.1,Y+h-.0,d*.1,w*.8,.01,d*.8,hx('#c4cad1'),[.6,.4]);glow.box(Mx,t0+.02,Y+h-t0-.012,.08,.03,.012,d-.2,[1,1,.95],[0,1]);var ctrl=Y+h-.14;B.box(Mx,.06,ctrl,d,w-.12,.08,.02,M.black[0],[.1,.5]);glow.box(Mx,.1,ctrl+.025,d+.021,.1,.03,.002,tt==='freezer'?[.2,.7,1]:[.3,1,.5],[0,1])}
 else if(tt==='heat'){var Yt=Y,bh=Math.min(h,.18),body=hx('#b9bec5');
  if(it.c==='fd8'){B.box(Mx,0,Yt,0,w,h,d,S1[0],S1[1]);B.box(Mx,.02,Yt+h-.0,.02,w-.04,.002,d*.55,M.oil[0],M.oil[1]);B.box(Mx,.015,Yt+h-.06,.015,w-.03,.06,d*.6,M.dark[0],[0,.8]);B.box(Mx,.02,Yt+h-.065,.02,w-.04,.05,d*.58-.02,M.oil[0],M.oil[1]);B.cyl(Mx,w/2,Yt+h,d*.8,.012,.2,M.black[0],M.black[1],'z',8);B.box(Mx,.04,Yt+h*.3,d,w-.08,.07,.015,M.black[0],M.black[1]);B.cyl(Mx,w/2,Yt+h*.3+.035,d+.015,.016,.02,M.chrome[0],M.chrome[1],'z',10);glow.box(Mx,w-.07,Yt+h*.3+.02,d+.016,.02,.02,.002,[1,.4,.1],[0,1])}
  else if(it.c==='pe44'){B.box(Mx,0,Yt,0,w,.09,d,S1[0],S1[1]);B.box(Mx,.01,Yt+.09,.01,w-.02,.035,d*.9,M.plate[0],M.plate[1]);B.box(Mx,0,Yt+.13,0,w,.07,d*.95,S2[0],S2[1]);B.cyl(Mx,w/2,Yt+.1,d,.014,.01,M.black[0],M.black[1],'z',8);B.cyl(Mx,w/2,Yt+.17,d*.96,.014,.18,M.black[0],M.black[1],'x',8);[.2,.5,.8].forEach(function(f){B.cyl(Mx,w*f,Yt+.045,d,.017,.025,M.black[0],M.black[1],'z',10)})}
  else{B.box(Mx,0,Yt,0,w,.18,d,S1[0],S1[1]);B.box(Mx,.012,Yt+.18,.012,w-.024,.012,d-.024,M.plate[0],M.plate[1]);B.box(Mx,0,Yt+.19,0,w,.045,.02,S2[0],S2[1]);B.box(Mx,0,Yt+.19,0,.02,.045,d,S2[0],S2[1]);B.box(Mx,w-.02,Yt+.19,0,.02,.045,d,S2[0],S2[1]);B.box(Mx,.03,Yt+.07,d,w-.06,.07,.012,M.black[0],M.black[1]);[.2,.5,.8].forEach(function(f){B.cyl(Mx,w*f,Yt+.105,d+.012,.016,.022,M.chrome[0],M.chrome[1],'z',10)});glow.box(Mx,w-.05,Yt+.12,d+.012,.018,.018,.002,[1,.4,.1],[0,1]);[[.02,.02],[w-.06,.02],[.02,d-.05],[w-.06,d-.05]].forEach(function(l){B.box(Mx,l[0],Yt-.015,l[1],.035,.015,.035,M.black[0],M.black[1])})}}
 else if(tt==='hood'){var Yh=Y,ct=Y0+FT.T().H;B.box(Mx,0,Yh,0,w,.14,d,S1[0],S1[1]);B.box(Mx,.04,Yh+.14,.06,w-.08,.16,d-.12,S1[0],S1[1]);B.box(Mx,.12,Yh+.3,.12,w-.24,ct-Yh-.3,.28,S1[0],S1[1]);B.box(Mx,.05,Yh+.01,d-.04,w-.1,.12,.02,hx('#6f7680'),[.8,.5]);for(var f=0;f<9;f++)B.box(Mx,.07+f*(w-.16)/9,Yh+.015,d-.045,.025,.11,.006,M.dark[0],[0,.8]);glow.box(Mx,.1,Yh-.004,.12,w-.2,.006,.08,[1,.96,.85],[0,1])}
 if(sel){selBox(Mx,c,Y)}}
function selBox(Mx,c,Y){var o=.012,h=c.type==='hood'?c.h:c.h;glow.box(Mx,-o,Y-o,-o,c.w+2*o,.01,.01,[1,.88,.3],[0,1]);glow.box(Mx,-o,Y-o,c.d,c.w+2*o,.01,.01,[1,.88,.3],[0,1]);glow.box(Mx,-o,Y-o,-o,.01,.01,c.d+2*o,[1,.88,.3],[0,1]);glow.box(Mx+0,c.w,Y-o,-o,.01,.01,c.d+2*o,[1,.88,.3],[0,1]);glow.box(Mx,-o,Y+c.h,-o,c.w+2*o,.01,.01,[1,.88,.3],[0,1]);glow.box(Mx,-o,Y+c.h,c.d,c.w+2*o,.01,.01,[1,.88,.3],[0,1])}
/* --- динамика: дверцы, окна --- */
function buildDyn(){dyn=new MB();dynT=new MB();picks=[];var t=FT.T(),I4=I();
 S.items.forEach(function(it){var c=FT.cat(it.c);if(!c.door)return;var Mx=IT(it),a=it.open*1.45,Y=Y0,w=c.w,d=c.d,h=c.h,Ml=mul(mul(Mx,Tr(0,0,d)),Ry(-a)),cl=c.type==='freezer'?hx('#e9f0f6'):hx('#dfe4ea');
  dyn.box(Ml,0,Y+.07,0,w,h-.1,.05,cl,[.75,.38]);dyn.box(Ml,w-.08,Y+h*.35,.05,.025,h*.3,.04,M.chrome[0],M.chrome[1]);dyn.box(Ml,w-.08,Y+h*.35,.085,.025,.04,.03,M.chrome[0],M.chrome[1]);dyn.box(Ml,.04,Y+h-.12,.05,w-.08,.05,.006,hx('#2a3139'),[.2,.5]);
  var q=[pt(Ml,[0,Y+.07,.025]),pt(Ml,[w,Y+.07,.025]),pt(Ml,[w,Y+h-.03,.025]),pt(Ml,[0,Y+h-.03,.025])];picks.push({q:q,id:it.id})});
 S.ops.forEach(function(o){var a=o.c-o.w/2,b=o.c+o.w/2,w=o.wall,len=FT.wlen(w);
  if(o.t==='win'){var y0=Y0+1.05,y1=Y0+1.85,sl=o.open*o.w*.5,A=wpt(w,a+sl,y0),Bq=wpt(w,b+sl,y0),Cq=wpt(w,b+sl,y1),D=wpt(w,a+sl,y1),off=w==='front'?.015:w==='back'?-.015:0,offx=w==='left'?-.015:w==='right'?.015:0;[A,Bq,Cq,D].forEach(function(p){p[2]+=off;p[0]+=offx});dynT.quad(I4,A,Bq,Cq,D,M.glass[0],[.3,.1],null,w==='front'||w==='back'?[0,0,1]:[1,0,0]);picks.push({q:[wpt(w,a,y0),wpt(w,b,y0),wpt(w,b,y1),wpt(w,a,y1)],id:o.id})}
  else{var an=o.open*1.45,y0d=Y0+.01,y1d=Y0+2.04,hing=wpt(w,a,0),dir=w==='left'||w==='right'?[0,0,1]:[1,0,0],nrm=w==='left'?[-1,0,0]:w==='right'?[1,0,0]:w==='front'?[0,0,1]:[0,0,-1],sg=(w==='left'||w==='front')?1:-1,ca=Math.cos(an),sa=Math.sin(an),P=function(s,y){var u=s-a,p=wpt(w,a+u*ca,y),o2=u*sa*sg;p[0]+=nrm[0]*Math.abs(o2);p[1]=y;p[2]+=nrm[2]*Math.abs(o2);return p};
   var q=[P(a,y0d),P(b,y0d),P(b,y1d),P(a,y1d)],col=hx(S.col.body);dyn.quad(I4,q[0],q[1],q[2],q[3],col,[.3,.45]);var hp=P(b-.1,Y0+1.0);dyn.cyl(I4,hp[0],hp[1],hp[2],.02,.12,M.chrome[0],M.chrome[1],'y',8);picks.push({q:[wpt(w,a,y0d),wpt(w,b,y0d),wpt(w,b,y1d),wpt(w,a,y1d)],id:o.id,q2:q})}});
 dyn.up();dynT.up()}
/* --- камера --- */
var yaw=-.55,pit=.32,dist=0,zoom=1,fpv=false,auto=true,P=[1,2.1,1],drag=null,vp=I(),eye=[0,0,0],keys={};
function camera(w,h){var t=FT.T(),a=w/h,asp=a;if(fpv){var f=[Math.sin(yaw)*Math.cos(pit),Math.sin(pit),Math.cos(yaw)*Math.cos(pit)];eye=P.slice();vp=mul(persp(1.25,asp,.05,40),look(eye,[eye[0]+f[0],eye[1]+f[1],eye[2]+f[2]],[0,1,0]))}
 else{var tg=[t.L/2,Y0+1.1,t.W/2],d=Math.max(t.L,t.W)*1.9/zoom+2;eye=[tg[0]+d*Math.sin(yaw)*Math.cos(pit),tg[1]+d*Math.sin(pit),tg[2]+d*Math.cos(yaw)*Math.cos(pit)];vp=mul(persp(.72,asp,.2,80),look(eye,tg,[0,1,0]))}}
function ray(mx,my,w,h){var inv=invert(vp),a=pt4(inv,[mx/w*2-1,1-my/h*2,-1,1]),b=pt4(inv,[mx/w*2-1,1-my/h*2,1,1]);return {o:a,d:norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]])}}
function pt4(m,p){var x=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12]*p[3],y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13]*p[3],z=m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]*p[3],ww=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]*p[3];return [x/ww,y/ww,z/ww]}
function invert(m){var inv=new Array(16),i;inv[0]=m[5]*m[10]*m[15]-m[5]*m[11]*m[14]-m[9]*m[6]*m[15]+m[9]*m[7]*m[14]+m[13]*m[6]*m[11]-m[13]*m[7]*m[10];inv[4]=-m[4]*m[10]*m[15]+m[4]*m[11]*m[14]+m[8]*m[6]*m[15]-m[8]*m[7]*m[14]-m[12]*m[6]*m[11]+m[12]*m[7]*m[10];inv[8]=m[4]*m[9]*m[15]-m[4]*m[11]*m[13]-m[8]*m[5]*m[15]+m[8]*m[7]*m[13]+m[12]*m[5]*m[11]-m[12]*m[7]*m[9];inv[12]=-m[4]*m[9]*m[14]+m[4]*m[10]*m[13]+m[8]*m[5]*m[14]-m[8]*m[6]*m[13]-m[12]*m[5]*m[10]+m[12]*m[6]*m[9];inv[1]=-m[1]*m[10]*m[15]+m[1]*m[11]*m[14]+m[9]*m[2]*m[15]-m[9]*m[3]*m[14]-m[13]*m[2]*m[11]+m[13]*m[3]*m[10];inv[5]=m[0]*m[10]*m[15]-m[0]*m[11]*m[14]-m[8]*m[2]*m[15]+m[8]*m[3]*m[14]+m[12]*m[2]*m[11]-m[12]*m[3]*m[10];inv[9]=-m[0]*m[9]*m[15]+m[0]*m[11]*m[13]+m[8]*m[1]*m[15]-m[8]*m[3]*m[13]-m[12]*m[1]*m[11]+m[12]*m[3]*m[9];inv[13]=m[0]*m[9]*m[14]-m[0]*m[10]*m[13]-m[8]*m[1]*m[14]+m[8]*m[2]*m[13]+m[12]*m[1]*m[10]-m[12]*m[2]*m[9];inv[2]=m[1]*m[6]*m[15]-m[1]*m[7]*m[14]-m[5]*m[2]*m[15]+m[5]*m[3]*m[14]+m[13]*m[2]*m[7]-m[13]*m[3]*m[6];inv[6]=-m[0]*m[6]*m[15]+m[0]*m[7]*m[14]+m[4]*m[2]*m[15]-m[4]*m[3]*m[14]-m[12]*m[2]*m[7]+m[12]*m[3]*m[6];inv[10]=m[0]*m[5]*m[15]-m[0]*m[7]*m[13]-m[4]*m[1]*m[15]+m[4]*m[3]*m[13]+m[12]*m[1]*m[7]-m[12]*m[3]*m[5];inv[14]=-m[0]*m[5]*m[14]+m[0]*m[6]*m[13]+m[4]*m[1]*m[14]-m[4]*m[2]*m[13]-m[12]*m[1]*m[6]+m[12]*m[2]*m[5];inv[3]=-m[1]*m[6]*m[11]+m[1]*m[7]*m[10]+m[5]*m[2]*m[11]-m[5]*m[3]*m[10]-m[9]*m[2]*m[7]+m[9]*m[3]*m[6];inv[7]=m[0]*m[6]*m[11]-m[0]*m[7]*m[10]-m[4]*m[2]*m[11]+m[4]*m[3]*m[10]+m[8]*m[2]*m[7]-m[8]*m[3]*m[6];inv[11]=-m[0]*m[5]*m[11]+m[0]*m[7]*m[9]+m[4]*m[1]*m[11]-m[4]*m[3]*m[9]-m[8]*m[1]*m[7]+m[8]*m[3]*m[5];inv[15]=m[0]*m[5]*m[10]-m[0]*m[6]*m[9]-m[4]*m[1]*m[10]+m[4]*m[2]*m[9]+m[8]*m[1]*m[6]-m[8]*m[2]*m[5];var det=m[0]*inv[0]+m[1]*inv[4]+m[2]*inv[8]+m[3]*inv[12];det=1/det;for(i=0;i<16;i++)inv[i]*=det;return inv}
function hitQuad(r,q){var n=norm(cross([q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],[q[3][0]-q[0][0],q[3][1]-q[0][1],q[3][2]-q[0][2]])),dn=dot(n,r.d);if(Math.abs(dn)<1e-6)return -1;var tt=dot(n,[q[0][0]-r.o[0],q[0][1]-r.o[1],q[0][2]-r.o[2]])/dn;if(tt<0)return -1;var p=[r.o[0]+r.d[0]*tt,r.o[1]+r.d[1]*tt,r.o[2]+r.d[2]*tt],e1=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],e2=[q[3][0]-q[0][0],q[3][1]-q[0][1],q[3][2]-q[0][2]],v=[p[0]-q[0][0],p[1]-q[0][1],p[2]-q[0][2]],u=dot(v,e1)/dot(e1,e1),w=dot(v,e2)/dot(e2,e2);return u>=0&&u<=1&&w>=0&&w<=1?tt:-1}
/* --- отрисовка --- */
var dirty=true,lastW=0,lastH=0,groundMB=null;
function drawTex(tq){var B=new MB(),uv=tq.uv;B.quad(I(),tq.q[0],tq.q[1],tq.q[2],tq.q[3],[1,1,1],[0,1],uv,tq.n);B.up();var t=tq.t==='sign'?signTex:tq.t==='floor'?floorTex:tq.t==='ground'?groundTex:(S.decal&&S.decal.t);if(!t)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);if(tq.t==='floor'){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT)}gl.uniform1f(U.uTex,1);gl.uniform1f(U.uUnlit,tq.unlit?1:0);B.draw();gl.uniform1f(U.uTex,0);gl.uniform1f(U.uUnlit,0)}
var texFloorWrap=false;
function frame(){var dpr=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h){requestAnimationFrame(frame);return}if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
 if(FT.consume3()||dirty){cutMode=cutOn;fpvMode=fpv;buildStatic();dirty=false}
 anim();buildDyn();camera(w,h);moveKeys();
 gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.useProgram(pr);gl.uniformMatrix4fv(U.uVP,false,new Float32Array(vp));gl.uniform3fv(U.uEye,eye);gl.uniform1f(U.uAlpha,1);gl.uniform1f(U.uIn,(fpv||cutOn)?1:0);gl.uniform1i(U.uS,0);gl.uniform1f(U.uTex,0);gl.uniform1f(U.uUnlit,0);gl.uniform1f(U.uShadow,0);
 var t=FT.T();
 if(!fpv){gl.depthMask(false);drawTex({q:[[-14,0,-14],[t.L+14,0,-14],[t.L+14,0,t.W+14],[-14,0,t.W+14]],t:'ground',uv:[[0,0],[1,0],[1,1],[0,1]],n:[0,1,0]});gl.depthMask(true);
  gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.NOTEQUAL,1,1);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);gl.depthMask(false);gl.uniform1f(U.uShadow,1);shw.draw();gl.uniform1f(U.uShadow,0);gl.disable(gl.STENCIL_TEST);gl.depthMask(true)}
 texQuads.filter(function(q){return q.t==='floor'}).forEach(drawTex);
 st.draw();dyn.draw();glow.draw();gl.uniform1f(U.uUnlit,1);glow.draw();gl.uniform1f(U.uUnlit,0);
 texQuads.filter(function(q){return q.t!=='floor'}).forEach(drawTex);
 gl.depthMask(false);gl.uniform1f(U.uAlpha,cutOn&&!fpv?.22:1);if(cutOn&&!fpv)tr.draw();gl.uniform1f(U.uAlpha,.34);dynT.draw();gl.depthMask(true)}
/* glow рисуем как unlit: переиспользуем MB с цветом свечения */
var cutOn=false;
function anim(){var ch=false;S.items.concat(S.ops).forEach(function(o){if(o.tg===undefined)return;var n=o.open+(o.tg-o.open)*.16;if(Math.abs(o.tg-n)<.004)n=o.tg;if(n!==o.open){o.open=n;ch=true}})}
function moveKeys(){if(!fpv)return;var s=.045,f=[Math.sin(yaw),Math.cos(yaw)],r=[-Math.cos(yaw),Math.sin(yaw)],dx=0,dz=0;if(keys.w||keys.ArrowUp){dx+=f[0];dz+=f[1]}if(keys.s||keys.ArrowDown){dx-=f[0];dz-=f[1]}if(keys.d||keys.ArrowRight){dx-=r[0];dz-=r[1]}if(keys.a||keys.ArrowLeft){dx+=r[0];dz+=r[1]}if(!dx&&!dz)return;walk(dx*s,dz*s)}
function walk(dx,dz){var t=FT.T(),nx=Math.max(.25,Math.min(t.L-.25,P[0]+dx)),nz=Math.max(.25,Math.min(t.W-.25,P[2]+dz));function blocked(x,z){return S.items.some(function(o){var c=FT.cat(o.c);if(c.type==='hood'||c.tab)return false;var r=FT.rc(o);return x>r.x0-.2&&x<r.x1+.2&&z>r.z0-.2&&z<r.z1+.2})}if(!blocked(nx,P[2]))P[0]=nx;if(!blocked(P[0],nz))P[2]=nz}
/* --- события --- */
cv.addEventListener('pointerdown',function(e){drag={x:e.clientX,y:e.clientY,mv:0};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.mv+=Math.abs(dx)+Math.abs(dy);if(fpv){yaw-=dx*.005;pit=Math.max(-1.1,Math.min(1.1,pit-dy*.005))}else{yaw-=dx*.007;pit=Math.max(.02,Math.min(1.45,pit+dy*.006))}drag.x=e.clientX;drag.y=e.clientY});
cv.addEventListener('pointerup',function(e){var d=drag;drag=null;if(!d)return;if(d.mv<6){var b=cv.getBoundingClientRect(),r=ray(e.clientX-b.left,e.clientY-b.top,b.width,b.height),best=null,bt=1e9;picks.forEach(function(p){var tq=hitQuad(r,p.q);if(tq>0&&tq<bt){bt=tq;best=p}});if(best){var o=S.items.concat(S.ops).filter(function(z){return z.id===best.id})[0];if(o){o.tg=o.tg?0:1;FT.select(o.id)}}}else{auto=false;FT.autoBtn(false)}});
cv.addEventListener('wheel',function(e){e.preventDefault();zoom=Math.max(.55,Math.min(3,zoom*(e.deltaY<0?1.08:.92)))},{passive:false});
document.addEventListener('keydown',function(e){if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;keys[e.key.length===1?e.key.toLowerCase():e.key]=1});document.addEventListener('keyup',function(e){keys[e.key.length===1?e.key.toLowerCase():e.key]=0});
(function loop(){if(auto&&!drag&&!fpv)yaw-=.003;frame();requestAnimationFrame(loop)})();
window.V3={dirty:function(){dirty=true},decal:function(img){if(S.decal)S.decal.t=null;dirty=true},
 mode:function(m){fpv=m==='fpv';cutOn=m==='cut';if(fpv){var t=FT.T();P=[t.L*.14,Y0+1.62,t.W*.42];yaw=Math.PI/2;pit=-.03;auto=false}else if(m==='top'){pit=1.45;auto=false}else{pit=.32}dirty=true},
 view:function(y,p){yaw=y;pit=p;auto=false},auto:function(v){auto=v},zoom:function(f){zoom=Math.max(.55,Math.min(3,zoom*f))},walk:function(f,s){var a=[Math.sin(yaw),Math.cos(yaw)],r=[-Math.cos(yaw),Math.sin(yaw)];walk(a[0]*f*.25-r[0]*s*.25,a[1]*f*.25-r[1]*s*.25)},
 shot:function(){return cv.toDataURL('image/png')},reset:function(){yaw=-.55;pit=.32;zoom=1;dirty=true}};
})();
