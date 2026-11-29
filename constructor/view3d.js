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
var FS='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec3 vP,vN,vC;varying vec2 vM,vT;uniform vec3 uEye,uLd,uSun,uAT,uAB,uFog,uRim;uniform vec4 uBox;uniform float uAlpha,uUnlit,uTex,uIn,uSOn,uFD,uSM,uRep,uSoft;uniform sampler2D uS,uSh;uniform mat4 uLS;'+
'float unp(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}'+
'float shadow(vec3 p,vec3 n){vec4 lp=uLS*vec4(p+n*.02,1.);vec3 q=lp.xyz/lp.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;float s=0.,e=1./uSM,rot=hs(gl_FragCoord.xy)*6.2831;for(int i=0;i<16;i++){float a=float(i)*2.39996+rot,r=sqrt((float(i)+.5)/16.)*uSoft;float d=unp(texture2D(uSh,q.xy+vec2(cos(a),sin(a))*r*e));s+=(q.z-.0035>d)?0.:1.;}return s/16.;}'+
'void main(){vec3 base=vC;float a=1.;if(uTex>.5){vec2 uv=vT*uRep;vec4 t=texture2D(uS,uv);base=t.rgb;a=t.a;}float dist=length(uEye-vP),fg=1.-exp(-uFD*uFD*dist*dist);'+
'if(uUnlit>.5){gl_FragColor=vec4(mix(base,uFog,fg*.8),a*uAlpha);return;}'+
'vec3 n=normalize(vN),V=normalize(uEye-vP);if(dot(n,V)<0.)n=-n;'+
'float d=max(dot(n,uLd),0.);float cel=smoothstep(0.,.1,d)*.4+smoothstep(.4,.6,d)*.5;cel=mix(d,cel,.55);float sd=(uSOn>.5&&d>0.)?shadow(vP,n):1.;'+
'vec3 amb=mix(uAB,uAT,.5+.5*n.y);float ao=1.;if(abs(n.y)<.9)ao=mix(.62,1.,smoothstep(0.,.9,vP.y));'+
'if(uBox.x>0.&&vP.x>-.05&&vP.x<uBox.x+.05&&vP.z>-.05&&vP.z<uBox.y+.05&&vP.y>uBox.z-.02&&vP.y<uBox.z+uBox.w){float dw=min(min(vP.x,uBox.x-vP.x),min(vP.z,uBox.y-vP.z));float fl=1.-smoothstep(.0,.09,vP.y-uBox.z);ao*=mix(1.,.55+.45*smoothstep(0.,.5,dw),fl);ao*=.84+.16*smoothstep(uBox.z,uBox.z+.7,vP.y);}'+
'vec3 col=base*(amb*ao+uSun*cel*sd);'+
'vec3 R=reflect(-V,n);float sky=smoothstep(-.35,.8,R.y);vec3 env=mix(uAB*.9,uAT*1.35,sky);env+=uSun*.25*smoothstep(.55,.9,sin(R.x*2.2+R.z*1.7+1.))*step(.1,R.y);'+
'float streak=1.-.07*vM.x*hs(vec2(floor((vP.x+vP.z)*420.),floor(vP.y*14.)));col=mix(col,base*env*1.35,vM.x*.7)*streak;vec3 H=normalize(uLd+V);float sp=pow(max(dot(n,H),0.),mix(110.,16.,vM.y));col+=uSun*sp*(.15+.55*vM.x)*(1.-vM.y*.8)*sd;'+
'float rm=pow(1.-max(dot(n,V),0.),3.);col+=uRim*rm*.3;col=vec3(1.)-exp(-col*1.18);col=pow(col,vec3(.95));col=mix(col,uFog,fg);gl_FragColor=vec4(col,a*uAlpha);}';
var FS2='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvoid main(){float d=gl_FragCoord.z;vec4 e=vec4(1.,255.,65025.,16581375.)*d;e=fract(e);e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}';
function mkProg(fs){var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));['aP','aN','aC','aM','aT'].forEach(function(n,i){gl.bindAttribLocation(p,i,n)});gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(p));return p}
var pr=mkProg(FS),pr2=mkProg(FS2),A={aP:0,aN:1,aC:2,aM:3,aT:4},U={},U2={uVP:gl.getUniformLocation(pr2,'uVP')};[0,1,2,3,4].forEach(function(i){gl.enableVertexAttribArray(i)});
['uVP','uEye','uLd','uSun','uAT','uAB','uFog','uRim','uAlpha','uUnlit','uTex','uIn','uSOn','uFD','uSM','uRep','uS','uSh','uLS','uSoft','uBox'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
var SMS=3072,curSM=3072,shT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SMS,SMS,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
var fbo=gl.createFramebuffer(),rbo=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rbo);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,SMS,SMS);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shT,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rbo);var shOK=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);
function setSM(n){if(n===curSM)return;curSM=SMS=n;gl.bindTexture(gl.TEXTURE_2D,shT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindRenderbuffer(gl.RENDERBUFFER,rbo);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,n,n)}
function ortho(l,r,b,t,n,f){var m=new Array(16).fill(0);m[0]=2/(r-l);m[5]=2/(t-b);m[10]=-2/(f-n);m[12]=-(r+l)/(r-l);m[13]=-(t+b)/(t-b);m[14]=-(f+n)/(f-n);m[15]=1;return m}
function Rx(a){var m=I(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m}
/* --- меш --- */
function MB(){this.d=[];this.n=0;this.buf=null}
MB.prototype.v=function(p,n,c,m,t){this.d.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],m[0],m[1],t?t[0]:0,t?t[1]:0);this.n++};
MB.prototype.quad=function(M,a,b,c,d,col,mt,uv,nrm){var P=[a,b,c,d].map(function(q){return pt(M,q)}),n=nrm?nv(M,nrm):norm(cross([P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]])),u=uv||[[0,0],[1,0],[1,1],[0,1]],s=this;[0,1,2,0,2,3].forEach(function(i){s.v(P[i],n,col,mt,u[i])})};
MB.prototype.box=function(M,x,y,z,w,h,d,col,mt){var p=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]],s=this,m=mt||[0,.6];[[0,3,2,1,[0,0,-1]],[4,5,6,7,[0,0,1]],[0,4,7,3,[-1,0,0]],[1,2,6,5,[1,0,0]],[0,1,5,4,[0,-1,0]],[3,7,6,2,[0,1,0]]].forEach(function(f){s.quad(M,p[f[0]],p[f[1]],p[f[2]],p[f[3]],col,m,null,f[4])})};
MB.prototype.cyl=function(M,cx,cy,cz,r,h,col,mt,axis,seg){seg=seg||14;var s=this,m=mt||[.5,.4],ring=function(i,hh){var a=i/seg*Math.PI*2,c=Math.cos(a)*r,sn=Math.sin(a)*r;return axis==='x'?[cx+hh,cy+c,cz+sn]:axis==='z'?[cx+c,cy+sn,cz+hh]:[cx+c,cy+hh,cz+sn]},nr=function(i){var a=(i+.5)/seg*Math.PI*2,c=Math.cos(a),sn=Math.sin(a);return axis==='x'?[0,c,sn]:axis==='z'?[c,sn,0]:[c,0,sn]};
 for(var i=0;i<seg;i++){var j=i+1;s.quad(M,ring(i,0),ring(j,0),ring(j,h),ring(i,h),col,m,null,nr(i));var ax=axis==='x'?[1,0,0]:axis==='z'?[0,0,1]:[0,1,0],c0=axis==='x'?[cx,cy,cz]:axis==='z'?[cx,cy,cz]:[cx,cy,cz],c1=axis==='x'?[cx+h,cy,cz]:axis==='z'?[cx,cy,cz+h]:[cx,cy+h,cz];
  [[c1,ring(i,h),ring(j,h),1],[c0,ring(j,0),ring(i,0),-1]].forEach(function(t){var n=[ax[0]*t[3],ax[1]*t[3],ax[2]*t[3]];s.v(pt(M,t[0]),nv(M,n),col,m);s.v(pt(M,t[1]),nv(M,n),col,m);s.v(pt(M,t[2]),nv(M,n),col,m)})}};
MB.prototype.sph=function(M,cx,cy,cz,r,col,mt,sg){sg=sg||9;var m=mt||[0,.6],s=this,P=function(i,j){var a=i/sg*Math.PI*2,b=j/sg*Math.PI-Math.PI/2,cb=Math.cos(b);return [cx+r*cb*Math.cos(a),cy+r*Math.sin(b),cz+r*cb*Math.sin(a)]};for(var i=0;i<sg;i++)for(var j=0;j<sg;j++){var p0=P(i,j),p1=P(i+1,j),p2=P(i+1,j+1),p3=P(i,j+1),n=[(p0[0]+p2[0])/2-cx,(p0[1]+p2[1])/2-cy,(p0[2]+p2[2])/2-cz];s.quad(M,p0,p1,p2,p3,col,m,null,n)}};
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
function shBox(M,x,y,z,w,h,d){return;[[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d],[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+d],[x,y+h,z+d]];var p=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]].map(function(q){return fl(pt(M,q))});[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]].forEach(function(f){shw.quad(I(),p[f[0]],p[f[1]],p[f[2]],p[f[3]],[0,0,0],[0,1],null,[0,1,0])})}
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
 details();st.up();tr.up();glow.up();shw.up();aoMB.up()}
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
  if(o.t==='win'){var y0=Y0+1.05,y1=Y0+1.85,sl=o.open*o.w*.5,A=wpt(w,a+sl,y0),Bq=wpt(w,b+sl,y0),Cq=wpt(w,b+sl,y1),D=wpt(w,a+sl,y1),off=w==='front'?.015:w==='back'?-.015:0,offx=w==='left'?-.015:w==='right'?.015:0;[A,Bq,Cq,D].forEach(function(p){p[2]+=off;p[0]+=offx});dynT.quad(I4,A,Bq,Cq,D,lerp3(M.glass[0],[1,.82,.45],night),[.3,.1],null,w==='front'||w==='back'?[0,0,1]:[1,0,0]);picks.push({q:[wpt(w,a,y0),wpt(w,b,y0),wpt(w,b,y1),wpt(w,a,y1)],id:o.id})}
  else{var an=o.open*1.45,y0d=Y0+.01,y1d=Y0+2.04,hing=wpt(w,a,0),dir=w==='left'||w==='right'?[0,0,1]:[1,0,0],nrm=w==='left'?[-1,0,0]:w==='right'?[1,0,0]:w==='front'?[0,0,1]:[0,0,-1],sg=(w==='left'||w==='front')?1:-1,ca=Math.cos(an),sa=Math.sin(an),P=function(s,y){var u=s-a,p=wpt(w,a+u*ca,y),o2=u*sa*sg;p[0]+=nrm[0]*Math.abs(o2);p[1]=y;p[2]+=nrm[2]*Math.abs(o2);return p};
   var q=[P(a,y0d),P(b,y0d),P(b,y1d),P(a,y1d)],col=hx(S.col.body);dyn.quad(I4,q[0],q[1],q[2],q[3],col,[.3,.45]);var hp=P(b-.1,Y0+1.0);dyn.cyl(I4,hp[0],hp[1],hp[2],.02,.12,M.chrome[0],M.chrome[1],'y',8);picks.push({q:[wpt(w,a,y0d),wpt(w,b,y0d),wpt(w,b,y1d),wpt(w,a,y1d)],id:o.id,q2:q})}});
 dyn.up();dynT.up()}

var aoMB=new MB();
function tableProps(it){var c=FT.cat(it.c),r=FT.rc(it),I4=I(),B=st,long=(r.x1-r.x0)>=(r.z1-r.z0),a0=long?r.x0:r.z0,a1=long?r.x1:r.z1,occ=[];
 S.items.forEach(function(o){var co=FT.cat(o.c);if(!co.tab)return;var q=FT.rc(o);if(q.x1<=r.x0||q.x0>=r.x1||q.z1<=r.z0||q.z0>=r.z1)return;occ.push(long?[q.x0-.03,q.x1+.03]:[q.z0-.03,q.z1+.03])});
 occ.sort(function(a,b){return a[0]-b[0]});var free=[],cur=a0+.03;occ.forEach(function(o){if(o[0]-cur>=.32)free.push([cur,o[0]]);cur=Math.max(cur,o[1])});if(a1-.03-cur>=.32)free.push([cur,a1-.03]);
 var cc=long?(r.z0+r.z1)/2:(r.x0+r.x1)/2,yy=Y0+.85,raw=it.zone==='raw',cols=raw?['#b04a40','#79a85a','#d9a24a']:['#e0b04a','#c8693a','#eadfc6'],k=0;
 free.forEach(function(f){var n=Math.min(3,Math.floor((f[1]-f[0])/.34));for(var i=0;i<n;i++){var p=f[0]+.17+i*.34+((f[1]-f[0])-n*.34)/2,w=long?.325:.265,d=long?.265:.325,x=long?p-w/2:cc-w/2,z=long?cc-d/2:p-d/2;B.box(I4,x,yy,z,w,.065,d,hx('#c7ced6'),[.9,.35]);B.box(I4,x+.02,yy+.04,z+.02,w-.04,.03,d-.04,hx(cols[k%3]),[0,.7]);k++}
  if(!raw){var sx=long?f[1]-.08:cc,sz=long?r.z0+.1:f[1]-.08;[['#d6342c',0],['#e0b020',.07]].forEach(function(s){B.cyl(I4,(long?sx-s[1]:sz-s[1]),yy,(long?sz:sx),.028,.2,hx(s[0]),[.1,.5],'y',8)})}})}
function details(){var t=FT.T(),L=t.L,W=t.W,H=t.H,I4=I(),B=st,cut=cutMode&&!fpvMode,bc=hx(S.col.body),tc=hx('#cfd6dd'),dk=hx('#1d2127'),stl=M.steel;
 [[-.05,-.05],[L+.05,-.05],[-.05,W+.05],[L+.05,W+.05]].forEach(function(p){B.cyl(I4,p[0],Y0,p[1],.055,H,bc,[.3,.45],'y',10)});
 if(!cut){B.cyl(I4,-.08,Y0+H+.04,-.08,.045,L+.16,tc,[.6,.4],'x',10);B.cyl(I4,-.08,Y0+H+.04,W+.08,.045,L+.16,tc,[.6,.4],'x',10);B.cyl(I4,-.08,Y0+H+.04,-.08,.045,W+.16,tc,[.6,.4],'z',10);B.cyl(I4,L+.08,Y0+H+.04,-.08,.045,W+.16,tc,[.6,.4],'z',10);
  var hd=S.items.filter(function(o){return o.c==='hood'})[0];if(hd){var hxx=hd.x+FT.aw(hd)/2,hz=hd.z+FT.ad(hd)/2;B.cyl(I4,hxx,Y0+H+.07,hz,.12,.28,stl[0],stl[1],'y',12);B.cyl(I4,hxx,Y0+H+.33,hz,.19,.03,stl[0],stl[1],'y',14)}}
 for(var x=.5;x<L;x+=.9){glow.box(I4,x,Y0+.12,W+.052,.12,.035,.01,[1,.7,.1],[0,1]);glow.box(I4,x,Y0+.12,-.062,.12,.035,.01,[1,.7,.1],[0,1])}
 B.box(I4,L+.055,Y0+.3,W/2-.26,.012,.12,.52,hx('#f4f4f4'),[0,.5]);for(var i=0;i<6;i++)B.box(I4,L+.068,Y0+.33,W/2-.23+i*.085,.004,.06,.04,dk,[0,.8]);
 [-.2,.2].forEach(function(o){B.cyl(I4,-.62,Y0-.06,W/2+o-.0,.12,.46,hx('#d9531e'),[.3,.4],'y',12);B.cyl(I4,-.62,Y0+.4,W/2+o,.05,.06,tc,[.8,.3],'y',8)});
 S.ops.forEach(function(o){var h=o.w/2,a=o.c-h,b=o.c+h;
  if(o.t==='door'){var ex,ez;if(o.wall==='left'){ex=-.35;B.box(I4,-.45,.02,a,.4,Y0-.02,o.w,stl[0],stl[1])}else if(o.wall==='right'){B.box(I4,L+.05,.02,a,.4,Y0-.02,o.w,stl[0],stl[1])}
   var px=o.wall==='left'?.06:o.wall==='right'?L-.06:a+o.w+.22,pz=o.wall==='left'||o.wall==='right'?a+o.w+.22:o.wall==='back'?.06:W-.06;B.cyl(I4,px,Y0+.7,pz,.06,.38,hx('#d6342c'),[.2,.4],'y',10);B.cyl(I4,px,Y0+1.08,pz,.025,.08,dk,[.5,.4],'y',8);B.box(I4,px-.05,Y0+1.12,pz-.012,.1,.03,.024,dk,[.5,.4])}
  if(o.t==='win'&&o.wall==='front'){var cy=Y0+1.0;B.box(I4,a-.06,cy,W-.42,o.w+.12,.04,.42,stl[0],stl[1]);B.box(I4,a+.1,cy+.04,W-.32,.24,.014,.17,dk,[.2,.5]);glow.box(I4,a+.11,cy+.056,W-.31,.22,.004,.15,[.35,.8,1],[0,1]);B.box(I4,a+.45,cy+.04,W-.34,.14,.07,.14,hx('#2b2f36'),[.2,.5]);B.cyl(I4,a+.75,cy+.04,W-.26,.05,.06,hx('#dcdfe3'),[.5,.4],'y',10);B.sph(I4,a+.95,cy+.09,W-.2,.04,hx('#e8c34a'),[.9,.2],6);B.box(I4,a+1.0,cy+.04,W-.35,.09,.12,.1,hx('#f0f0f0'),[0,.6])}});
 /* полка на задней стене */
 var blk=[];S.items.forEach(function(o){var c=FT.cat(o.c),q=FT.rc(o);if(q.z0>.3||c.type==='hood')return;var top=(c.tab?.85:0)+c.h;if(top>1.25||c.type==='hand')blk.push([q.x0-.05,q.x1+.05])});S.ops.filter(function(o){return o.wall==='back'}).forEach(function(o){blk.push([o.c-o.w/2-.1,o.c+o.w/2+.1])});blk.sort(function(a,b){return a[0]-b[0]});var cur=.1,seg=[];blk.forEach(function(b){if(b[0]-cur>=.6)seg.push([cur,b[0]]);cur=Math.max(cur,b[1])});if(L-.1-cur>=.6)seg.push([cur,L-.1]);
 seg.forEach(function(s){B.box(I4,s[0],Y0+1.45,0,s[1]-s[0],.025,.28,stl[0],stl[1]);B.box(I4,s[0]+.05,Y0+1.35,0,.03,.1,.04,stl[1][0]?stl[0]:stl[0],stl[1]);B.box(I4,s[1]-.08,Y0+1.35,0,.03,.1,.04,stl[0],stl[1]);for(var k=0;k<Math.min(3,Math.floor((s[1]-s[0])/.3));k++){var x0=s[0]+.15+k*.3;for(var j=0;j<5;j++)B.cyl(I4,x0,Y0+1.475+j*.022,.14,.1,.02,hx('#f6f7f9'),[.1,.3],'y',12);B.cyl(I4,x0+.12,Y0+1.475,.06,.04,.13,hx(['#c8693a','#6aa84f','#e0b04a'][k%3]),[.1,.4],'y',8)}});
 /* часы, щиток, аптечка */
 B.cyl(I4,L-.7,Y0+H-.35,.012,.11,.02,hx('#f4f4f4'),[.1,.4],'z',16);B.box(I4,L-.705,Y0+H-.35,.034,.008,.1,.006,dk,[0,.8]);B.box(I4,L-.76,Y0+H-.351,.034,.07,.006,.006,dk,[0,.8]);
 B.box(I4,.01,Y0+1.4,.18,.08,.3,.22,hx('#b9c0c8'),[.4,.5]);B.box(I4,.09,Y0+1.5,.22,.006,.03,.14,hx('#d6342c'),[0,.5]);B.box(I4,.09,Y0+1.58,.22,.006,.03,.14,hx('#2e9e5b'),[0,.5]);
 B.box(I4,L-.07,Y0+1.3,W-.5,.06,.2,.26,hx('#f4f4f4'),[0,.5]);B.box(I4,L-.075,Y0+1.37,W-.42,.004,.06,.1,hx('#2e9e5b'),[0,.5]);B.box(I4,L-.075,Y0+1.35,W-.38,.004,.1,.02,hx('#2e9e5b'),[0,.5]);
 /* оборудование: реквизит, коврики, контактные тени */
 aoMB=new MB();S.items.forEach(function(it){var c=FT.cat(it.c),r=FT.rc(it);if(c.type==='table')tableProps(it);if(c.type==='heat'){var cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2,y=Y0+.85+c.h;if(it.c==='fd8'){for(var q=0;q<4;q++)B.box(I4,cx-.07+q*.035,y-.01,cz-.04+q*.015,.025,.02,.18,hx('#e8bf4a'),[0,.8])}else if(it.c==='pe44'){}else{for(var p=0;p<3;p++)B.cyl(I4,r.x0+.14+p*.14,y+.0,cz-.02,.045,.018,hx('#6b3a28'),[0,.8],'y',10)}}
  if(c.type==='heat'){var tb=FT.tableUnder(it);if(tb){var f=[[0,1],[-1,0],[0,-1],[1,0]][tb.r],q=FT.rc(tb),x0=f[0]===1?q.x1:f[0]===-1?q.x0-.7:q.x0-.1,x1=f[0]===1?q.x1+.7:f[0]===-1?q.x0:q.x1+.1,z0=f[1]===1?q.z1:f[1]===-1?q.z0-.7:q.z0-.1,z1=f[1]===1?q.z1+.7:f[1]===-1?q.z0:q.z1+.1;B.box(I4,Math.max(0,x0),Y0+.001,Math.max(0,z0),Math.min(L,x1)-Math.max(0,x0),.014,Math.min(W,z1)-Math.max(0,z0),hx('#2a2d33'),[0,.9])}}
  if(c.type!=='hood'&&!c.tab&&c.type!=='hand'){[.09,.05,.02].forEach(function(e){aoMB.quad(I4,[r.x0-e,Y0+.003,r.z0-e],[r.x1+e,Y0+.003,r.z0-e],[r.x1+e,Y0+.003,r.z1+e],[r.x0-e,Y0+.003,r.z1+e],[0,0,0],[0,1],null,[0,1,0])})}})}

/* --- камера --- */
var yaw=-.55,pit=.32,dist=0,zoom=1,fpv=false,auto=true,P=[1,2.1,1],drag=null,vp=I(),viewM=I(),eye=[0,0,0],keys={},tYaw=-.55,tPit=.32,tZoom=1,night=0,tNight=0,cine=false,T0=0;
function camera(w,h){var t=FT.T(),a=w/h,asp=a;if(fpv){var f=[Math.sin(yaw)*Math.cos(pit),Math.sin(pit),Math.cos(yaw)*Math.cos(pit)];eye=P.slice();viewM=look(eye,[eye[0]+f[0],eye[1]+f[1],eye[2]+f[2]],[0,1,0]);vp=mul(persp(1.25,asp,.05,60),viewM)}
 else{var tg=[t.L/2,Y0+1.1,t.W/2],d=Math.max(t.L,t.W)*1.9/zoom+2;eye=[tg[0]+d*Math.sin(yaw)*Math.cos(pit),tg[1]+d*Math.sin(pit),tg[2]+d*Math.cos(yaw)*Math.cos(pit)];viewM=look(eye,tg,[0,1,0]);vp=mul(persp(.72,asp,.2,200),viewM)}}
function ray(mx,my,w,h){var inv=invert(vp),a=pt4(inv,[mx/w*2-1,1-my/h*2,-1,1]),b=pt4(inv,[mx/w*2-1,1-my/h*2,1,1]);return {o:a,d:norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]])}}
function pt4(m,p){var x=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12]*p[3],y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13]*p[3],z=m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]*p[3],ww=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]*p[3];return [x/ww,y/ww,z/ww]}
function invert(m){var inv=new Array(16),i;inv[0]=m[5]*m[10]*m[15]-m[5]*m[11]*m[14]-m[9]*m[6]*m[15]+m[9]*m[7]*m[14]+m[13]*m[6]*m[11]-m[13]*m[7]*m[10];inv[4]=-m[4]*m[10]*m[15]+m[4]*m[11]*m[14]+m[8]*m[6]*m[15]-m[8]*m[7]*m[14]-m[12]*m[6]*m[11]+m[12]*m[7]*m[10];inv[8]=m[4]*m[9]*m[15]-m[4]*m[11]*m[13]-m[8]*m[5]*m[15]+m[8]*m[7]*m[13]+m[12]*m[5]*m[11]-m[12]*m[7]*m[9];inv[12]=-m[4]*m[9]*m[14]+m[4]*m[10]*m[13]+m[8]*m[5]*m[14]-m[8]*m[6]*m[13]-m[12]*m[5]*m[10]+m[12]*m[6]*m[9];inv[1]=-m[1]*m[10]*m[15]+m[1]*m[11]*m[14]+m[9]*m[2]*m[15]-m[9]*m[3]*m[14]-m[13]*m[2]*m[11]+m[13]*m[3]*m[10];inv[5]=m[0]*m[10]*m[15]-m[0]*m[11]*m[14]-m[8]*m[2]*m[15]+m[8]*m[3]*m[14]+m[12]*m[2]*m[11]-m[12]*m[3]*m[10];inv[9]=-m[0]*m[9]*m[15]+m[0]*m[11]*m[13]+m[8]*m[1]*m[15]-m[8]*m[3]*m[13]-m[12]*m[1]*m[11]+m[12]*m[3]*m[9];inv[13]=m[0]*m[9]*m[14]-m[0]*m[10]*m[13]-m[8]*m[1]*m[14]+m[8]*m[2]*m[13]+m[12]*m[1]*m[10]-m[12]*m[2]*m[9];inv[2]=m[1]*m[6]*m[15]-m[1]*m[7]*m[14]-m[5]*m[2]*m[15]+m[5]*m[3]*m[14]+m[13]*m[2]*m[7]-m[13]*m[3]*m[6];inv[6]=-m[0]*m[6]*m[15]+m[0]*m[7]*m[14]+m[4]*m[2]*m[15]-m[4]*m[3]*m[14]-m[12]*m[2]*m[7]+m[12]*m[3]*m[6];inv[10]=m[0]*m[5]*m[15]-m[0]*m[7]*m[13]-m[4]*m[1]*m[15]+m[4]*m[3]*m[13]+m[12]*m[1]*m[7]-m[12]*m[3]*m[5];inv[14]=-m[0]*m[5]*m[14]+m[0]*m[6]*m[13]+m[4]*m[1]*m[14]-m[4]*m[2]*m[13]-m[12]*m[1]*m[6]+m[12]*m[2]*m[5];inv[3]=-m[1]*m[6]*m[11]+m[1]*m[7]*m[10]+m[5]*m[2]*m[11]-m[5]*m[3]*m[10]-m[9]*m[2]*m[7]+m[9]*m[3]*m[6];inv[7]=m[0]*m[6]*m[11]-m[0]*m[7]*m[10]-m[4]*m[2]*m[11]+m[4]*m[3]*m[10]+m[8]*m[2]*m[7]-m[8]*m[3]*m[6];inv[11]=-m[0]*m[5]*m[11]+m[0]*m[7]*m[9]+m[4]*m[1]*m[11]-m[4]*m[3]*m[9]-m[8]*m[1]*m[7]+m[8]*m[3]*m[5];inv[15]=m[0]*m[5]*m[10]-m[0]*m[6]*m[9]-m[4]*m[1]*m[10]+m[4]*m[2]*m[9]+m[8]*m[1]*m[6]-m[8]*m[2]*m[5];var det=m[0]*inv[0]+m[1]*inv[4]+m[2]*inv[8]+m[3]*inv[12];det=1/det;for(i=0;i<16;i++)inv[i]*=det;return inv}
function hitQuad(r,q){var n=norm(cross([q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],[q[3][0]-q[0][0],q[3][1]-q[0][1],q[3][2]-q[0][2]])),dn=dot(n,r.d);if(Math.abs(dn)<1e-6)return -1;var tt=dot(n,[q[0][0]-r.o[0],q[0][1]-r.o[1],q[0][2]-r.o[2]])/dn;if(tt<0)return -1;var p=[r.o[0]+r.d[0]*tt,r.o[1]+r.d[1]*tt,r.o[2]+r.d[2]*tt],e1=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],e2=[q[3][0]-q[0][0],q[3][1]-q[0][1],q[3][2]-q[0][2]],v=[p[0]-q[0][0],p[1]-q[0][1],p[2]-q[0][2]],u=dot(v,e1)/dot(e1,e1),w=dot(v,e2)/dot(e2,e2);return u>=0&&u<=1&&w>=0&&w<=1?tt:-1}
/* --- окружение, персонажи, пар --- */
var env=new MB(),envG=new MB(),envQ=[],envKey='',chars=new MB(),steam=new MB();
function rnd(seed){var s=seed;return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
function tile(c1,c2,n){return canvasTex(256,256,function(g,w,h){g.fillStyle=c1;g.fillRect(0,0,w,h);g.strokeStyle=c2;g.lineWidth=3;var k=w/n;for(var i=0;i<=n;i++){g.beginPath();g.moveTo(i*k,0);g.lineTo(i*k,h);g.stroke();g.beginPath();g.moveTo(0,i*k);g.lineTo(w,i*k);g.stroke()}var r=rnd(3);for(i=0;i<180;i++){g.fillStyle='rgba(0,0,0,'+(r()*.05)+')';g.fillRect(r()*w,r()*h,3,3)}})}
var plazaTex=tex(tile('#a7afb9','#8e97a2',4)),asphTex=tex(canvasTex(256,256,function(g,w,h){g.fillStyle='#4b5059';g.fillRect(0,0,w,h);var r=rnd(5);for(var i=0;i<900;i++){var v=Math.floor(60+r()*40);g.fillStyle='rgba('+v+','+v+','+(v+6)+',.5)';g.fillRect(r()*w,r()*h,2,2)}}));
var menuTex=tex(canvasTex(256,512,function(g,w,h){g.fillStyle='#1d2a24';g.fillRect(0,0,w,h);g.strokeStyle='#8b6b3e';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#f3eee0';g.textAlign='center';g.font='800 46px Onest,Arial';g.fillText('МЕНЮ',w/2,76);g.font='500 26px Onest,Arial';['Бургер','Фри','Хот-дог','Кофе','Лимонад'].forEach(function(t,i){g.fillText(t,w/2,150+i*62);g.fillRect(40,170+i*62,w-80,2)});}));
function buildEnv(){var t=FT.T(),L=t.L,W=t.W,cx=L/2,cz=W/2,r=rnd(11),E=new MB(),G=new MB(),I4=I();env=E;envG=G;envQ=[];
 envQ.push({q:[[cx-150,0,cz-150],[cx+150,0,cz-150],[cx+150,0,cz+150],[cx-150,0,cz+150]],t:'asph',uv:[[0,0],[75,0],[75,75],[0,75]],n:[0,1,0]});
 envQ.push({q:[[-9,.004,-9],[L+9,.004,-9],[L+9,.004,W+8],[-9,.004,W+8]],t:'plaza',uv:[[0,0],[(L+18)/1.6,0],[(L+18)/1.6,(W+17)/1.6],[0,(W+17)/1.6]],n:[0,1,0]});
 E.box(I4,-9.2,0,W+8,L+18.4,.16,.5,hx('#cfd5dc'),[0,.8]);E.box(I4,-9.2,0,-9.5,L+18.4,.16,.5,hx('#cfd5dc'),[0,.8]);
 for(var x=-cx;x<L+cx+40;x+=3.2)E.box(I4,x-30,.01,W+15.5,1.6,.012,.14,hx('#e8e8e8'),[0,.9]);
 var pal=['#e8c9a0','#c9d6e8','#e3b8b0','#b9d3c2','#d9d0e8','#f0d8a8','#bcc7d6'];
 function bld(x,z,w,d,h,col,face){E.box(I4,x,0,z,w,h,d,hx(col),[0,.85]);E.box(I4,x-.12,h,z-.12,w+.24,.3,d+.24,hx('#5a626e'),[0,.8]);var cols=Math.max(2,Math.floor((face==='z'?w:d)/1.7)),rows=Math.max(2,Math.floor((h-1.2)/1.9));
  for(var i=0;i<cols;i++)for(var j=0;j<rows;j++){var wx=face==='z'?x+.6+i*((w-1.2)/cols):0,wz=face==='x'?z+.6+i*((d-1.2)/cols):0,wy=1.4+j*1.9;var lit=r()>.35;
   if(face==='z'){var zz=z>cz?z-.03:z+d;E.box(I4,wx,wy,zz,.85,1.15,.04,hx('#86a9c8'),[.5,.15]);if(lit)G.box(I4,wx,wy,zz+(z>cz?-.01:.04),.85,1.15,.012,[1,.82,.45],[0,1])}
   else{var xx=x>cx?x-.03:x+w;E.box(I4,xx,wy,wz,.04,1.15,.85,hx('#86a9c8'),[.5,.15]);if(lit)G.box(I4,xx+(x>cx?-.01:.04),wy,wz,.012,1.15,.85,[1,.82,.45],[0,1])}}}
 for(var i=-4;i<5;i++){var w=8+r()*5,h=9+r()*10;bld(cx+i*13-w/2,-26-r()*5,w,9,h,pal[Math.floor(r()*7)],'z')}
 for(i=-3;i<3;i++){w=8+r()*4;h=9+r()*9;bld(cx+i*14-w/2,W+34+r()*4,w,9,h,pal[Math.floor(r()*7)],'z')}
 for(i=-2;i<3;i++){h=9+r()*9;bld(-30-r()*4,cz+i*13,9,9,h,pal[Math.floor(r()*7)],'x')}
 for(i=-2;i<3;i++){h=9+r()*9;bld(L+22+r()*4,cz+i*13,9,9,h,pal[Math.floor(r()*7)],'x')}
 function treeAt(x,z,s){E.cyl(I4,x,0,z,.14*s,1.4*s,hx('#6b4a2f'),[0,.9],'y',7);E.sph(I4,x,1.9*s,z,.95*s,hx('#3f9a56'),[0,.8],8);E.sph(I4,x-.5*s,1.55*s,z+.2*s,.65*s,hx('#4aa862'),[0,.8],7);E.sph(I4,x+.5*s,1.6*s,z-.2*s,.6*s,hx('#379049'),[0,.8],7)}
 for(i=-3;i<5;i++){treeAt(i*6.5-4,W+12.2,1+r()*.4)}treeAt(-6.5,-4,1.2);treeAt(L+6.5,-3,1.1);treeAt(-7.5,W+3,1);treeAt(L+7.5,W+4,1.15);
 function lamp(x,z){E.cyl(I4,x,0,z,.07,4.6,hx('#3b424c'),[.5,.5],'y',8);E.box(I4,x-.1,4.55,z-.1,.9,.08,.2,hx('#3b424c'),[.5,.5]);E.sph(I4,x+.65,4.45,z,.14,hx('#fff3c9'),[0,.4],6);G.sph(I4,x+.65,4.45,z,.17,[1,.9,.55],[0,1],6);G.sph(I4,x+.65,4.45,z,.3,[1,.85,.45],[0,1],6)}
 [[-7,W+9],[L+7,W+9],[-7,-6.5],[L+7,-6.5],[cx,W+9.5]].forEach(function(p){lamp(p[0],p[1])});
 function bench(x,z){E.box(I4,x,.45,z,1.6,.08,.5,hx('#b57a3d'),[0,.8]);E.box(I4,x,.85,z+.45,1.6,.4,.06,hx('#b57a3d'),[0,.8]);[x+.1,x+1.4].forEach(function(xx){E.box(I4,xx,0,z+.05,.08,.45,.4,hx('#2f353d'),[.6,.5])})}
 bench(L+1.5,W+2.8);bench(-2.6,W+3.4);
 E.cyl(I4,-1.2,0,W+1.4,.3,.85,hx('#2f9e6e'),[.1,.7],'y',10);E.cyl(I4,-1.2,.85,W+1.4,.33,.06,hx('#1f6f4d'),[.1,.7],'y',10);
 [0,1,2].forEach(function(k){E.cyl(I4,L+.3+k*.45,0,W+.9,.1,.7,hx('#e0b020'),[.2,.6],'y',8)});
 var fw=S.ops.filter(function(o){return o.wall==='front'&&o.t==='win'})[0],sx=fw?fw.c:L/2,mx=sx+Math.min(1.6,(fw?fw.w:1.4)/2+.9),mz=W+1.8;
 envQ.push({q:[[mx-.38,.92,mz+.2],[mx+.38,.92,mz+.2],[mx+.3,0,mz+.55],[mx-.3,0,mz+.55]],t:'menu',uv:[[0,0],[1,0],[1,1],[0,1]],n:[0,.3,1]});envQ.push({q:[[mx-.38,.92,mz+.2],[mx+.38,.92,mz+.2],[mx+.3,0,mz-.15],[mx-.3,0,mz-.15]],t:'menu',uv:[[1,0],[0,0],[0,1],[1,1]],n:[0,.3,-1]});
 /* гирлянда */
 var pts=18;for(i=0;i<=pts;i++){var u=i/pts,gx=-7+(L+14)*u,gy=Y0+2.5+Math.sin(u*Math.PI)*-.35-.25*Math.sin(u*Math.PI*6)*.2+1.1,gz=W+5;G.sph(I4,gx,gy,gz,.045,[1,.9,.6],[0,1],5);G.sph(I4,gx,gy,gz,.1,[1,.8,.4],[0,1],5)}
 env.up();envG.up();envKey=S.tr}
/* --- персонажи --- */
var PAL=['#d6453d','#3b6ea5','#f2b705','#7a6ccf','#2e9e8a','#cc7a3b','#c27ba0','#5e9e5a'];
function person(B,x,z,face,col,t,pose,k,uni,skin,bag){var M0=mul(Tr(x,pose==='cook'||uni?Y0:0,z),Ry(face)),bob=Math.sin(t*2.2+k*1.7)*.012,sw=Math.sin(t*(pose==='walk'?5.5:pose==='cook'?4:1.4)+k),Cc=hx(col),Sk=hx(skin||['#e8b894','#c98f6b','#f0c8a8','#a8744f'][k%4]),Dk=hx('#2d3440'),W_=hx('#f6f7f9'),hair=hx(['#2a1d14','#6b4a2f','#c9a45a','#1b1b1f','#8a3b22'][k%5]);
 if(pose==='walk')M0=mul(M0,Tr(0,Math.abs(sw)*.025,0));var leg=pose==='walk'?sw*.5:0;
 [[-.07,leg],[.07,-leg]].forEach(function(l){var Ml=mul(mul(M0,Tr(l[0],.45,0)),Rx(l[1]));B.cyl(Ml,0,-.45,0,.055,.45,uni?hx('#e9ecef'):Dk,[0,.8],'y',7);B.box(Ml,-.045,-.47,-.02,.09,.04,.15,hx('#222'),[.1,.6])});
 B.cyl(M0,0,.4+bob,0,.17,.5,uni?W_:Cc,[0,.7],'y',10);B.sph(M0,0,.92+bob,0,.12,Sk,[0,.7],8);B.sph(M0,0,.945+bob,-.014,.128,hair,[0,.8],8);
 B.sph(M0,-.045,.925+bob,.108,.016,Dk,[0,.4],4);B.sph(M0,.045,.925+bob,.108,.016,Dk,[0,.4],4);B.box(M0,-.025,.885+bob,.113,.05,.008,.006,hx('#a8503c'),[0,.6]);
 if(uni){B.cyl(M0,0,1.03+bob,0,.1,.17,W_,[0,.8],'y',10);B.sph(M0,0,1.2+bob,0,.12,W_,[0,.8],7);B.box(M0,-.15,.38+bob,.15,.3,.5,.02,hx('#2a2f38'),[0,.8])}
 var arm=function(sx,a,len){var Ma=mul(mul(M0,Tr(sx,.85+bob,0)),Rx(a));B.cyl(Ma,0,-len,0,.045,len,uni?W_:Cc,[0,.7],'y',6);B.sph(Ma,0,-len,0,.05,Sk,[0,.7],5);return Ma};
 if(pose==='cook'){arm(-.2,-1.1+Math.sin(t*5+k)*.25,.4);arm(.2,-.9+Math.cos(t*4+k)*.3,.4)}else if(pose==='walk'){arm(-.2,sw*.7,.4);arm(.2,bag?-.2:-sw*.7,.4)}else{arm(-.2,.05,.4);var Mr=arm(.2,pose==='idle2'?-1.0:.05,.4)}
 if(bag){var Mb=mul(M0,Tr(.28,.4,.05));B.box(Mb,-.07,0,-.05,.14,.19,.1,hx('#c9955a'),[0,.8]);B.box(Mb,-.07,.19,-.02,.14,.03,.04,hx('#a97a45'),[0,.8])}}
function buildChars(t){var B=new MB(),T_=FT.T(),L=T_.L,W=T_.W,fw=S.ops.filter(function(o){return o.wall==='front'&&o.t==='win'})[0],wc=fw?fw.c:L/2,PD=24;
 for(var i=0;i<6;i++){var u=((t/PD)+i/6)%1,S0=[wc+5.5+(i%2)*.8,W+5.6],Q=[wc+.25+((i%3)-1)*.38,W+1.05+(i%2)*.12],E=[wc-6-(i%2)*.8,W+6],px,pz,face,pose,bag=0;
  if(u<.3){var k=u/.3;px=S0[0]+(Q[0]-S0[0])*k;pz=S0[1]+(Q[1]-S0[1])*k;face=Math.atan2(Q[0]-S0[0],Q[1]-S0[1]);pose='walk'}
  else if(u<.62){px=Q[0];pz=Q[1];face=Math.PI+Math.sin(t*.5+i)*.1;pose=u>.5?'idle2':'idle';bag=u>.55}
  else{var k2=(u-.62)/.38;px=Q[0]+(E[0]-Q[0])*k2;pz=Q[1]+(E[1]-Q[1])*k2;face=Math.atan2(E[0]-Q[0],E[1]-Q[1]);pose='walk';bag=1}
  person(B,px,pz,face,PAL[(i*3+1)%8],t,pose,i+1,0,null,bag)}
 person(B,L/2+((t*.55)%26)-13,W+7.4,Math.PI/2,PAL[5],t,'walk',7,0);person(B,L/2-((t*.45)%24)+12,W+8.2,-Math.PI/2,PAL[2],t,'walk',9,0);
 var heat=S.items.filter(function(o){return FT.cat(o.c).type==='heat'}),hx0=heat.length?heat.reduce(function(s,o){return s+o.x+FT.aw(o)/2},0)/heat.length:L*.3,hz=heat.length?heat[0].z+FT.ad(heat[0])/2:W-.5;
 var cz=Math.min(W-.95,Math.max(.95,hz-.75));person(B,hx0,cz,hz>cz?0:Math.PI,'#f6f7f9',t,'cook',3,1);
 person(B,Math.max(.6,Math.min(L-.6,wc)),Math.max(.95,Math.min(W-1.0,cz)),0,'#f6f7f9',t,'idle2',5,1,'#c98f6b');
 B.up();chars=B}
var cars=new MB(),clouds=new MB();
function car(B,x,z,dir,col,t){var M0=mul(Tr(x,0,z),Ry(dir>0?Math.PI/2:-Math.PI/2)),c=hx(col),dk=hx('#1a1d22'),gl_=hx('#2b3d52');B.box(M0,-.85,.3,-1.95,1.7,.55,3.9,c,[.5,.35]);B.box(M0,-.78,.82,-1.0,1.56,.52,2.1,c,[.5,.35]);B.box(M0,-.8,.86,-.95,1.6,.44,.02,gl_,[.6,.1]);B.box(M0,-.8,.86,1.05,1.6,.44,.02,gl_,[.6,.1]);B.box(M0,-.84,.9,-.9,.02,.36,1.9,gl_,[.6,.1]);B.box(M0,.82,.9,-.9,.02,.36,1.9,gl_,[.6,.1]);
 [[-.78,1.3],[.78,1.3],[-.78,-1.3],[.78,-1.3]].forEach(function(w){B.cyl(M0,w[0]-.1,.3,w[1],.3,.2,dk,[0,.9],'x',12)});B.box(M0,-.7,.5,1.94,.3,.12,.02,hx('#fff3c9'),[0,.4]);B.box(M0,.4,.5,1.94,.3,.12,.02,hx('#fff3c9'),[0,.4]);B.box(M0,-.7,.5,-1.96,.3,.1,.02,hx('#d6342c'),[0,.4]);B.box(M0,.4,.5,-1.96,.3,.1,.02,hx('#d6342c'),[0,.4])}
function buildCars(t){var B=new MB(),W=FT.T().W,L=FT.T().L,cx=L/2;car(B,cx+((t*2.6)%90)-45,W+14.4,1,'#c0392b',t);car(B,cx-((t*2.2+30)%90)+45,W+17,-1,'#2c6fbb',t);car(B,cx-6,W+11.4,1,'#d9a021',t);B.up();cars=B}
function buildClouds(t){var B=new MB(),I4=I(),cx=FT.T().L/2,n=night,c=[1-.74*n,1-.72*n,1-.55*n];for(var k=0;k<7;k++){var x=cx+((t*.9+k*43)%260)-130,z=-60+k*22,y=44+(k%3)*5,s=1+(k%3)*.3;[[0,0,0,7],[7,-1,2,5],[-7,-1,-2,5.5],[3,2,-3,5],[-2,1.5,4,4.5]].forEach(function(p){B.sph(I4,x+p[0]*s,y+p[1],z+p[2]*s,p[3]*s*.9,c,[0,1],6)})}B.up();clouds=B}
function buildSteam(t){var B=new MB(),r=[viewM[0],viewM[4],viewM[8]],u=[viewM[1],viewM[5],viewM[9]],I4=I(),src=[];S.items.forEach(function(o){var c=FT.cat(o.c);if(c.type==='heat'){src.push([o.x+FT.aw(o)/2,Y0+.85+c.h+.05,o.z+FT.ad(o)/2,o.c==='fd8'?1.3:.8])}});
 var hd=S.items.filter(function(o){return o.c==='hood'})[0];if(src.length&&hd)src.push([hd.x+FT.aw(hd)/2,Y0+FT.T().H+.3,hd.z+FT.ad(hd)/2,2]);
 src.forEach(function(s,k){for(var i=0;i<7;i++){var ph=((t*.35*s[3]*.7)+i/7+k*.13)%1,sz=.05+ph*.2*s[3]*.7,x=s[0]+Math.sin(t+i*2+k)*.08*ph,y=s[1]+ph*(s[3]>1.5?1.6:.7),z=s[2]+Math.cos(t*.8+i)*.06*ph,sh=1-ph*ph;if(sz*sh<.01)continue;var q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(c){return [x+(r[0]*c[0]+u[0]*c[1])*sz*sh,y+(r[1]*c[0]+u[1]*c[1])*sz*sh,z+(r[2]*c[0]+u[2]*c[1])*sz*sh]});B.quad(I4,q[0],q[1],q[2],q[3],[.95,.96,.98],[0,1],[[0,0],[1,0],[1,1],[0,1]],[0,1,0])}});B.up();steam=B}
/* --- отрисовка --- */
var dirty=true,sunLd=[-.45,.8,.45],QUAL=(window.matchMedia&&matchMedia('(pointer:coarse)').matches)?'std':'high',forceDpr=0,fAcc=0,fCnt=0,lastTs=0;setSM(QUAL==='std'?2048:3072);
function lerp3(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
function setLight(){var n=night,inn=fpv,day={sun:[1.08,.95,.8],at:[.7,.76,.88],ab:[.46,.42,.4],fog:[.74,.82,.92],rim:[.6,.7,.9],ld:[-.45,.8,.45]},nt={sun:[.2,.26,.46],at:[.16,.2,.36],ab:[.08,.09,.15],fog:[.07,.09,.16],rim:[.3,.4,.8],ld:[.3,.75,-.5]};
 var sn=lerp3(day.sun,nt.sun,n),at=lerp3(day.at,nt.at,n),ab=lerp3(day.ab,nt.ab,n),fg=lerp3(day.fog,nt.fog,n),rm=lerp3(day.rim,nt.rim,n);sunLd=norm(lerp3(day.ld,nt.ld,n));
 if(inn){sn=[.5,.48,.44];at=[.95,.95,1];ab=[.62,.62,.66]}
 gl.uniform3fv(U.uSun,sn);gl.uniform3fv(U.uAT,at);gl.uniform3fv(U.uAB,ab);gl.uniform3fv(U.uFog,fg);gl.uniform3fv(U.uRim,rm);gl.uniform3fv(U.uLd,sunLd);gl.uniform1f(U.uFD,inn?.008:.014);return fg}
function drawTex(tq){var B=new MB();B.quad(I(),tq.q[0],tq.q[1],tq.q[2],tq.q[3],[1,1,1],[0,1],tq.uv||[[0,0],[1,0],[1,1],[0,1]],tq.n);B.up();var tt={sign:signTex,floor:floorTex,plaza:plazaTex,asph:asphTex,menu:menuTex}[tq.t]||(S.decal&&S.decal.t);if(!tt)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tt);var rep=tq.t==='floor'||tq.t==='plaza'||tq.t==='asph';gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,rep?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,rep?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.uniform1f(U.uTex,1);gl.uniform1f(U.uUnlit,tq.unlit?1:0);B.draw();gl.uniform1f(U.uTex,0);gl.uniform1f(U.uUnlit,0)}
function lightMat(){var t=FT.T(),c=[t.L/2,0,t.W/2],R=16;return mul(ortho(-R,R,-R,R,1,90),look([c[0]+sunLd[0]*45,c[1]+sunLd[1]*45,c[2]+sunLd[2]*45],c,[0,1,0]))}
function frame(ts){var w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;var bd=devicePixelRatio||1,dpr=forceDpr||(QUAL==='std'?Math.min(2,bd):QUAL==='high'?Math.min(3,bd*1.5):Math.min(4,bd*2));dpr=Math.min(dpr,4096/Math.max(w,h));if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
 var tm=ts/1000;if(!T0)T0=tm;var t=tm-T0;if(lastTs){var dtm=ts-lastTs;if(dtm<400){fAcc+=dtm;fCnt++}if(fCnt>=80){var avg=fAcc/fCnt;fAcc=0;fCnt=0;if(avg>42&&QUAL!=='std'){var nq=QUAL==='ultra'?'high':'std';window.V3.quality(nq);var sel=document.getElementById('qSel');if(sel)sel.value=nq;if(window.FT&&FT.toast)FT.toast('Качество 3D снижено до «'+(nq==='std'?'стандарт':'высокое')+'» для плавности')}}}lastTs=ts;
 night+=(tNight-night)*.06;if(Math.abs(tNight-night)<.004)night=tNight;
 yaw+=(tYaw-yaw)*(fpv?1:.18);pit+=(tPit-pit)*(fpv?1:.18);zoom+=(tZoom-zoom)*.15;
 if(FT.consume3()||dirty){cutMode=cutOn;fpvMode=fpv;buildStatic();dirty=false}
 if(envKey!==S.tr||!env.buf)buildEnv();
 anim();buildDyn();camera(w,h);moveKeys();buildChars(t);buildCars(t);buildClouds(t);buildSteam(t);
 var fg=null;
 gl.useProgram(pr);fg=setLight();var useSh=shOK&&!fpv,LS=lightMat();
 if(useSh){gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,SMS,SMS);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(pr2);gl.uniformMatrix4fv(U2.uVP,false,new Float32Array(LS));env.draw();st.draw();dyn.draw();chars.draw();cars.draw();gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
 gl.useProgram(pr);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.uniformMatrix4fv(U.uVP,false,new Float32Array(vp));gl.uniformMatrix4fv(U.uLS,false,new Float32Array(LS));gl.uniform3fv(U.uEye,eye);gl.uniform1f(U.uAlpha,1);gl.uniform1f(U.uIn,(fpv||cutOn)?1:0);gl.uniform1i(U.uS,0);gl.uniform1i(U.uSh,1);gl.uniform1f(U.uSM,SMS);gl.uniform1f(U.uTex,0);gl.uniform1f(U.uUnlit,0);gl.uniform1f(U.uSOn,useSh?1:0);gl.uniform1f(U.uRep,1);gl.uniform1f(U.uSoft,QUAL==='std'?1.7:QUAL==='high'?2.3:3);gl.uniform4f(U.uBox,(fpv||cutOn)?FT.T().L:0,FT.T().W,Y0,FT.T().H);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shT);gl.activeTexture(gl.TEXTURE0);
 envQ.forEach(drawTex);env.draw();
 texQuads.filter(function(q){return q.t==='floor'}).forEach(drawTex);
 st.draw();dyn.draw();chars.draw();cars.draw();
 gl.uniform1f(U.uUnlit,1);gl.uniform1f(U.uAlpha,.11);gl.depthMask(false);aoMB.draw();gl.depthMask(true);gl.uniform1f(U.uAlpha,1);if(!fpv)clouds.draw();glow.draw();gl.uniform1f(U.uAlpha,night);if(night>.02)envG.draw();gl.uniform1f(U.uAlpha,1);gl.uniform1f(U.uUnlit,0);
 texQuads.filter(function(q){return q.t!=='floor'}).forEach(drawTex);
 gl.depthMask(false);gl.uniform1f(U.uAlpha,cutOn&&!fpv?.22:1);if(cutOn&&!fpv)tr.draw();gl.uniform1f(U.uAlpha,.34);dynT.draw();gl.uniform1f(U.uUnlit,1);gl.uniform1f(U.uAlpha,.32);steam.draw();gl.uniform1f(U.uUnlit,0);gl.depthMask(true);
 var sky=night>.5?'night':'day';if(cv.dataset.sky!==sky){cv.dataset.sky=sky}cv.parentNode.style.setProperty('--n',night.toFixed(2))}
var cutOn=false;
function anim(){S.items.concat(S.ops).forEach(function(o){if(o.tg===undefined)return;var n=o.open+(o.tg-o.open)*.16;if(Math.abs(o.tg-n)<.004)n=o.tg;o.open=n})}
var bobT=0;function moveKeys(){if(!fpv)return;var s=.05,f=[Math.sin(yaw),Math.cos(yaw)],r=[-Math.cos(yaw),Math.sin(yaw)],dx=0,dz=0;if(keys.w||keys.ArrowUp){dx+=f[0];dz+=f[1]}if(keys.s||keys.ArrowDown){dx-=f[0];dz-=f[1]}if(keys.d||keys.ArrowRight){dx-=r[0];dz-=r[1]}if(keys.a||keys.ArrowLeft){dx+=r[0];dz+=r[1]}if(!dx&&!dz){P[1]=Y0+1.62;return}walk(dx*s,dz*s);bobT+=.2;P[1]=Y0+1.62+Math.sin(bobT)*.018}
function walk(dx,dz){var t=FT.T(),nx=Math.max(.25,Math.min(t.L-.25,P[0]+dx)),nz=Math.max(.25,Math.min(t.W-.25,P[2]+dz));function blocked(x,z){return S.items.some(function(o){var c=FT.cat(o.c);if(c.type==='hood'||c.tab)return false;var r=FT.rc(o);return x>r.x0-.2&&x<r.x1+.2&&z>r.z0-.2&&z<r.z1+.2})}if(!blocked(nx,P[2]))P[0]=nx;if(!blocked(P[0],nz))P[2]=nz}
cv.addEventListener('pointerdown',function(e){drag={x:e.clientX,y:e.clientY,mv:0};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.mv+=Math.abs(dx)+Math.abs(dy);if(fpv){tYaw-=dx*.005;tPit=Math.max(-1.1,Math.min(1.1,tPit-dy*.005));yaw=tYaw;pit=tPit}else{tYaw-=dx*.007;tPit=Math.max(.02,Math.min(1.45,tPit+dy*.006))}drag.x=e.clientX;drag.y=e.clientY});
cv.addEventListener('pointerup',function(e){var d=drag;drag=null;if(!d)return;if(d.mv<6){var b=cv.getBoundingClientRect(),r=ray(e.clientX-b.left,e.clientY-b.top,b.width,b.height),best=null,bt=1e9;picks.forEach(function(p){var tq=hitQuad(r,p.q);if(tq>0&&tq<bt){bt=tq;best=p}});if(best){var o=S.items.concat(S.ops).filter(function(z){return z.id===best.id})[0];if(o){o.tg=o.tg?0:1;FT.select(o.id)}}}else{auto=false;cine=false;FT.autoBtn(false)}});
cv.addEventListener('wheel',function(e){e.preventDefault();tZoom=Math.max(.55,Math.min(3,tZoom*(e.deltaY<0?1.1:.9)))},{passive:false});
document.addEventListener('keydown',function(e){if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;keys[e.key.length===1?e.key.toLowerCase():e.key]=1});document.addEventListener('keyup',function(e){keys[e.key.length===1?e.key.toLowerCase():e.key]=0});
(function loop(ts){if(auto&&!drag&&!fpv){tYaw-=.003}if(cine&&!fpv){tYaw-=.006;tPit=.28+Math.sin(ts/3000)*.12;tZoom=1.1+Math.sin(ts/4500)*.25}frame(ts||0);requestAnimationFrame(loop)})(0);
window.V3={dirty:function(){dirty=true},decal:function(){if(S.decal)S.decal.t=null;dirty=true},
 mode:function(m){fpv=m==='fpv';cutOn=m==='cut';if(fpv){var t=FT.T();P=[t.L*.14,Y0+1.62,t.W*.42];tYaw=yaw=Math.PI/2;tPit=pit=-.03;auto=false;cine=false}else if(m==='top'){tPit=1.45;auto=false}else{tPit=.32}dirty=true},
 view:function(y,p){tYaw=yaw=y;tPit=pit=p;auto=false},auto:function(v){auto=v;if(v)cine=false},zoom:function(f){tZoom=Math.max(.55,Math.min(3,tZoom*f))},night:function(v){tNight=v?1:0;return tNight},nightNow:function(){return tNight},cine:function(v){cine=v;if(v)auto=false},
 walk:function(f,s){var a=[Math.sin(yaw),Math.cos(yaw)],r=[-Math.cos(yaw),Math.sin(yaw)];walk(a[0]*f*.25-r[0]*s*.25,a[1]*f*.25-r[1]*s*.25)},
 quality:function(q){QUAL=q;setSM(q==='std'?2048:q==='high'?3072:4096);dirty=true},shot:function(){var w=cv.clientWidth;forceDpr=Math.min(4,3200/Math.max(1,w));var save=curSM;setSM(4096);frame(performance.now());var d=cv.toDataURL('image/png');forceDpr=0;setSM(save);return d},reset:function(){tYaw=yaw=-.55;tPit=pit=.32;tZoom=zoom=1;dirty=true}};
})();
