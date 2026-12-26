// Shaders GLSL ES 3.0. Um para o cenário (luz assada), um para o que se mexe, um para a tela do PC e os de pós.
const CAB = `precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;`;

const LUZ = `
uniform vec3 uG[5]; uniform vec4 uGP[5]; uniform vec3 uCam; uniform float uTempo;
uniform vec4 uFl; uniform vec3 uFd; uniform mat4 uFm; uniform sampler2DShadow uSomb; uniform sampler2DArray uTex;
float espec(vec3 n, vec3 v, vec3 l, float r){ vec3 h=normalize(v+l); float a=r*r, a2=a*a; float nh=clamp(dot(n,h),0.,1.); float d=nh*nh*(a2-1.)+1.0001; float lh=max(dot(l,h),.12); return min(a2/(d*d*lh*lh*(r*4.+2.)), 24.); }
float feixe(vec3 p, out vec3 l, out float at){
  vec3 q=p-uFl.xyz; float d=length(q); vec3 dir=q/d; l=-dir; float c=dot(dir,uFd);
  float ang=acos(clamp(c,-1.,1.)); float anel=.86+.14*cos(ang*70.); float m=smoothstep(.36,.2,ang)*anel*.85+smoothstep(.13,.02,ang)*.9+smoothstep(.62,.3,ang)*.05;
  at=m*uFl.w/(d*d*.55+.35); if(at<.0015) return 0.;
  vec4 s=uFm*vec4(p,1.); vec3 t=s.xyz/s.w*.5+.5; if(s.w<=0.||t.x<0.||t.x>1.||t.y<0.||t.y>1.) return 1.;
  t.z-=.0009; float o=0.; const float e=1.3/1024.; o+=texture(uSomb,t+vec3(-e,-e,0.)); o+=texture(uSomb,t+vec3(e,-e,0.)); o+=texture(uSomb,t+vec3(-e,e,0.)); o+=texture(uSomb,t+vec3(e,e,0.)); return o*.25;
}`;

export const CENA_V = `${CAB}
in vec4 position; in vec3 normal; in vec2 uv; in vec4 aCor; in vec4 aMat; in vec4 aL0; in vec4 aL1; in vec4 aL2; in vec4 aL3;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uMx[5];
out vec3 vW, vN; out vec2 vUv; out vec4 vCor_; flat out vec3 vMat; out vec3 vL0, vL1, vL2, vL3, vL4;
void main(){ vec4 w=modelMatrix*vec4(position.xyz,1.); vW=w.xyz; vN=normal; vUv=uv/1024.; vCor_=aCor; vMat=vec3(floor(aMat.x*255.+.5),aMat.y,floor(aMat.z*255.+.5));
  vec3 q=vec3(aL0.w,aL1.w,aL2.w); vL0=aL0.xyz*aL0.xyz*uMx[0]; vL1=aL1.xyz*aL1.xyz*uMx[1]; vL2=aL2.xyz*aL2.xyz*uMx[2]; vL3=aL3.xyz*aL3.xyz*uMx[3]; vL4=q*q*uMx[4];
  gl_Position=projectionMatrix*viewMatrix*w; }`;

export const CENA_F = `${CAB}
in vec3 vW, vN; in vec2 vUv; in vec4 vCor_; flat in vec3 vMat; in vec3 vL0, vL1, vL2, vL3, vL4; out vec4 cor;
${LUZ}
uniform float uE[5]; uniform float uRelevo;
void main(){
  vec4 vCor=clamp(vCor_,0.,1.); float camada=vMat.x; vec4 t=texture(uTex,vec3(vUv,camada)); vec3 alb=pow(vCor.rgb*t.rgb,vec3(2.2)); float rug=clamp(vCor.a*(1.18-.36*t.a),.05,1.), metal=vMat.y;
  vec3 v=uCam-vW; float dist=length(v); v/=dist; vec3 n=normalize(vN);
  float fb=uRelevo*smoothstep(7.,1.2,dist);
  if(fb>.01){ vec3 dx=dFdx(vW), dy=dFdy(vW); vec2 ux=dFdx(vUv), uy=dFdy(vUv); float hx=texture(uTex,vec3(vUv+ux,camada)).a-t.a, hy=texture(uTex,vec3(vUv+uy,camada)).a-t.a; vec3 r1=cross(dy,n), r2=cross(n,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2)*.0085*fb; vec3 nn=normalize(abs(det)*n-g); n=normalize(mix(n,nn,step(1e-12,abs(det)))); }
  float dif=dot(n,normalize(vN)); float mic=clamp(1.+(dif-1.)*2.2,.35,1.);
  vec3 L[5]; L[0]=max(vL0,0.)*uG[0]; L[1]=max(vL1,0.)*uG[1]; L[2]=max(vL2,0.)*uG[2]; L[3]=max(vL3,0.)*uG[3]; L[4]=max(vL4,0.)*uG[4];
  vec3 F0=mix(vec3(.045),alb,metal); float fr=pow(1.-clamp(dot(n,v),0.,.9999),5.); vec3 F=F0+(1.-F0)*fr*(1.-rug)*.6;
  vec3 E=vec3(0.), sp=vec3(0.);
  for(int i=0;i<5;i++){ vec3 l=normalize(uGP[i].xyz-vW); float nl=dot(n,l), ng=dot(normalize(vN),l); E+=L[i]*clamp(1.+(nl-ng)*1.5,.2,1.8); sp+=L[i]*espec(n,v,l,max(rug,.12))*smoothstep(-.1,.35,nl); }
  vec3 c=alb*E*(1.-metal*.75)*mic+sp*F*1.1;
  vec3 lf; float at; float so=uFl.w>0.?feixe(vW,lf,at):0.; if(so>0.){ float nl=max(dot(n,lf),0.); vec3 cf=vec3(1.,.93,.8)*at*so*nl; c+=cf*(alb*(1.-metal*.7)+espec(n,v,lf,max(rug,.16))*F); c+=alb*vec3(1.,.93,.8)*at*so*.03; }
  c+=alb*(uFl.w*.006);
  int e=int(vMat.z); if(e>0) c+=pow(vCor.rgb*mix(vec3(1.),t.rgb,.9),vec3(2.0))*uE[e-1];
  c=mix(c,vec3(.0016,.0014,.0026),1.-exp(-dist*.035)); cor=vec4(c,1.);
}`;

export const VIVO_V = `${CAB}
in vec4 position; in vec3 normal; in vec4 aCor; in vec4 aMat;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uTempo, uGl; uniform vec4 uEsc;
out vec3 vW, vN, vP, vNP; out vec4 vCor_; flat out vec3 vMat;
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
void main(){ vP=position.xyz*uEsc.w+uEsc.xyz; vNP=normal; vec4 w=modelMatrix*vec4(position.xyz,1.); vN=normalize(mat3(modelMatrix)*normal); vCor_=aCor; vMat=vec3(floor(aMat.x*255.+.5),aMat.y,floor(aMat.z*255.+.5));
  if(uGl>0.){ float q=floor(uTempo*11.), f=floor(w.y*15.+h1(q)*3.), a=h1(f*3.1+q*7.7); vec3 lado=normalize(cross(vec3(0.,1.,0.),w.xyz-cameraPositionX())); w.xyz+=lado*(a-.5)*step(.62,h1(f+q*1.3))*uGl*.34; w.y+=(h1(q*2.7)-.5)*uGl*.05; }
  vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`.replace('void main', 'uniform vec3 uCam; vec3 cameraPositionX(){ return uCam; }\nvoid main');

export const VIVO_F = `${CAB}
in vec3 vW, vN, vP, vNP; in vec4 vCor_; flat in vec3 vMat; out vec4 cor;
${LUZ}
uniform float uGl, uOlho, uUvE, uSome, uBrilho; uniform vec2 uGA[5];
float h2(vec2 p){ vec3 q=fract(p.xyx*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  if(uSome>0. && h2(floor(gl_FragCoord.xy*.5)+floor(uTempo*20.))<uSome) discard;
  vec4 vCor=clamp(vCor_,0.,1.); vec3 b=abs(vNP); b=pow(b,vec3(4.)); b/=b.x+b.y+b.z; vec3 q=vP*uUvE; float cam=vMat.x;
  vec4 t=texture(uTex,vec3(q.zy,cam))*b.x+texture(uTex,vec3(q.xz,cam))*b.y+texture(uTex,vec3(q.xy,cam))*b.z;
  vec3 alb=pow(vCor.rgb*mix(vec3(1.),t.rgb,.85),vec3(2.2)); float rug=clamp(vMat.y*(1.2-.4*t.a),.05,1.), ao=vCor.a; int e=int(vMat.z);
  vec3 v=uCam-vW; float dist=length(v); v/=dist; vec3 n=normalize(vN);
  vec3 dx=dFdx(vW), dy=dFdy(vW); float hx=dFdx(t.a), hy=dFdy(t.a); vec3 r1=cross(dy,n), r2=cross(n,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2)*.0028*smoothstep(4.,.6,dist); if(abs(det)>1e-12) n=normalize(abs(det)*n-g);
  vec3 F=vec3(.045)+pow(1.-clamp(dot(n,v),0.,.9999),5.)*(1.-rug)*.5; vec3 c=vec3(0.);
  for(int i=0;i<5;i++){ vec3 l=uGP[i].xyz-vW; float d2=dot(l,l); l/=sqrt(d2); float nl=dot(n,l); float at=uGA[i].x/(d2+.35); float w=max(nl*.8+.2,0.); vec3 r=uG[i]; c+=r*(at*w+uGA[i].y*(.7+.3*n.y))*alb*ao; c+=r*at*espec(n,v,l,max(rug,.1))*max(nl,0.)*F*ao; float bor=pow(1.-clamp(dot(n,v),0.,.9999),3.5); c+=r*(at*.35+uGA[i].y)*bor*.22*ao*(1.-rug*.5); }
  vec3 lf; float at; float so=uFl.w>0.?feixe(vW,lf,at):0.; if(so>0.){ float nl=max(dot(n,lf),0.); vec3 k=vec3(1.,.93,.8)*at*so; c+=k*nl*(alb+espec(n,v,lf,max(rug,.12))*F*1.4)*mix(ao,1.,.3); if(e==3) c+=k*alb*2.6; if(e==2) c+=k*alb*.8; if(e==1) c+=k*alb*1.5; }
  if(e==1) c+=pow(vCor.rgb,vec3(2.))*uOlho*3.2; else if(e==2) c+=alb*uOlho*.10; else if(e==3) c+=alb*.012; else if(e>=10){ float f=fract(uTempo*1.1-float(e-10)/8.); c+=vec3(1.)*(.12+2.4*pow(1.-f,2.5))*uOlho; }
  if(uGl>0.){ float l=h2(vec2(floor(gl_FragCoord.y*.33),floor(uTempo*14.))); c=mix(c,vec3(c.r*2.2,c.g*.4,c.b*2.6)+.01,step(.93-.1*uGl,l)); }
  c*=uBrilho; c=mix(c,vec3(.0016,.0014,.0026),1.-exp(-dist*.035)); cor=vec4(c,1.);
}`;

// Mancha de contato no chão, para ninguém parecer flutuar
export const MANCHA_V = `${CAB} in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`;
export const MANCHA_F = `${CAB} in vec2 q; out vec4 c; uniform float uF; void main(){ float d=dot(q,q)*4.; c=vec4(vec3(1.-smoothstep(1.,.05,d)*uF),1.); }`;

export const SOMBRA_V = `${CAB} in vec4 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position.xyz,1.); }`;
export const SOMBRA_F = `${CAB} out vec4 c; void main(){ c=vec4(1.); }`;

// Tela do PC: junta as lives, a interface e os defeitos
export const TELA_V = `${CAB} in vec3 position; in vec2 uv; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`;
export const TELA_F = `${CAB} in vec2 vUv; out vec4 cor;
uniform sampler2D uInfo; uniform vec4 uRetInfo; uniform sampler2D uLives, uLive, uUi, uChat, uAlerta, uCheia; uniform float uTempo, uBug, uLigada, uPerto; uniform vec4 uAberta; uniform vec4 uGrade[4]; uniform vec4 uRetLive, uRetChat, uRetAl; uniform vec3 uCursor; uniform vec4 uTrava; uniform vec2 uCheiaMix; uniform vec4 uGanho; uniform float uAlOn; uniform vec2 uSos;
float h(vec2 p){ vec3 q=fract(p.xyx*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 sos(vec3 c, vec2 q){ vec2 b=min(q,1.-q)*vec2(1.78,1.); float m=smoothstep(.09,.0,min(b.x,b.y)), p=.5+.5*sin(uTempo*mix(6.,17.,uSos.y)); return mix(c,vec3(1.,.04,.09),m*(.35+.65*p)+.07*p); } // moldura vermelha: streamer em perigo
vec3 tom(vec3 c){ c=c/(c+vec3(.42))*1.42; return pow(clamp(c,0.,1.),vec3(1./2.2)); }
vec3 cam(sampler2D s, vec2 uv, vec2 q, float ganho, float trava, float id){
  if(trava>0.){ float r=floor(q.y*18.); q.x+=(h(vec2(r,floor(uTempo*9.)+id))-.5)*.16*trava*step(.55,h(vec2(r*3.,floor(uTempo*6.)))); q=mix(q,floor(q*vec2(48.,27.))/vec2(48.,27.),step(.7,h(vec2(floor(q.y*7.),floor(uTempo*5.))))*trava); q=clamp(q,.003,.997); }
  vec3 c=texture(s,q*uv).rgb*ganho; c=tom(c); float lum=dot(c,vec3(.3,.59,.11)); c+=(h(floor(q*vec2(320.,180.))+floor(uTempo*18.))-.5)*(.05+.035*(1.-lum)); c*=.94+.06*sin(q.y*540.); vec2 k=q-.5; c*=1.-dot(k,k)*1.15; return c; }
bool dentro(vec2 p, vec4 r, out vec2 q){ q=(p-r.xy)/r.zw; return q.x>=0.&&q.x<=1.&&q.y>=0.&&q.y<=1.; }
void main(){
  vec2 p=vec2(vUv.x,1.-vUv.y); vec2 o=p; float bug=uBug;
  if(bug>0.){ float l=floor(p.y*mix(14.,40.,h(vec2(floor(uTempo*13.),1.)))); float a=h(vec2(l,floor(uTempo*17.))); p.x+=(a-.5)*.22*bug*step(.68,a); p.y+=(h(vec2(floor(uTempo*8.),3.))-.5)*.05*bug*step(.8,bug); p=fract(p); }
  vec3 c; float ab=bug*.006+.0004; vec4 ui=texture(uUi,p); c=vec3(texture(uUi,p+vec2(ab,0.)).r,ui.g,texture(uUi,p-vec2(ab,0.)).b); vec2 q;
  if(ui.a<.99){ vec3 cu0=c; c=vec3(.02,.018,.03); if(uAberta.x>=0.){ if(dentro(p,uRetLive,q)){ int i=int(uAberta.x); c=cam(uLive,vec2(1.),vec2(q.x,1.-q.y),uGanho[i],uTrava[i],uAberta.x); if(uSos.x==uAberta.x) c=sos(c,q); } }
    else for(int i=0;i<4;i++) if(dentro(p,uGrade[i],q)){ vec2 b=vec2(float(i&1),float(1-(i>>1)))*.5; vec2 z=vec2(q.x,1.-q.y); if(uTrava[i]>0.){ float r=floor(z.y*18.); z.x=clamp(z.x+(h(vec2(r,floor(uTempo*9.)))-.5)*.16*uTrava[i]*step(.55,h(vec2(r*3.,floor(uTempo*6.)))),0.,1.); } z=clamp(z,.004,.996); vec3 k=tom(texture(uLives,b+z*.5).rgb*uGanho[i]); k+=(h(floor(z*vec2(260.,146.))+floor(uTempo*18.)+float(i))-.5)*.06; k*=.94+.06*sin(z.y*430.); vec2 e=z-.5; c=k*(1.-dot(e,e)*1.15); if(int(uSos.x)==i) c=sos(c,q); }
    c=mix(c,cu0,ui.a); }
  if(dentro(p,uRetChat,q)) c=texture(uChat,q).rgb;
  if(dentro(p,uRetInfo,q)) c=texture(uInfo,q).rgb;
  if(uAlOn>0.&&dentro(p,uRetAl,q)){ vec4 a=texture(uAlerta,q); c=mix(c,a.rgb,a.a*uAlOn); }
  if(uCheiaMix.x>0.) c=mix(c,texture(uCheia,p+vec2((h(vec2(floor(p.y*30.),floor(uTempo*20.)))-.5)*uCheiaMix.y,0.)).rgb,uCheiaMix.x);
  vec2 cu=(o-uCursor.xy)*vec2(1.7778,1.)*46.; if(uCursor.z>0.){ float d=max(max(-cu.x,cu.x-cu.y*.82),cu.y-1.55+cu.x*.55); vec2 rb=cu-vec2(.42,1.3); float cb=max(abs(dot(rb,vec2(.89,-.45)))-.13,abs(dot(rb,vec2(.45,.89)))-.5); d=min(d,cb); if(d<.12) c=vec3(.02); if(d<0.) c=vec3(.96); }
  if(bug>0.) c=mix(c,vec3(h(floor(p*vec2(220.,124.))+floor(uTempo*30.))),bug*.22*step(.8,h(vec2(floor(p.y*9.),floor(uTempo*11.)))));
  vec2 px=o*vec2(1280.,720.); float grade=mix(1.,.9+.1*smoothstep(.0,.5,abs(fract(px.y)-.5)*2.),uPerto*.5); vec3 lin=pow(max(c,0.),vec3(2.2))*grade; vec2 kk=o-.5; lin*=1.04-dot(kk,kk)*.28; cor=vec4(lin*1.15*uLigada+vec3(.0008,.0008,.0014),1.);
}`;

export const CHEIO_V = `${CAB} in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export const BRILHO_F = `${CAB} in vec2 vUv; out vec4 c; uniform sampler2D uT; uniform vec2 uPx, uEs; uniform float uCorte; void main(){ vec2 u=vUv*uEs; vec2 m=uEs-uPx; vec3 a=texture(uT,min(u+uPx*vec2(-1.,-1.),m)).rgb+texture(uT,min(u+uPx*vec2(1.,-1.),m)).rgb+texture(uT,min(u+uPx*vec2(-1.,1.),m)).rgb+texture(uT,min(u+uPx,m)).rgb; a=clamp(a*.25,0.,12.); if(uCorte>0.){ float l=max(a.r,max(a.g,a.b)); a*=smoothstep(uCorte*.5,uCorte*1.8,l); } c=vec4(a,1.); }`;
export const SOBE_F = `${CAB} in vec2 vUv; out vec4 c; uniform sampler2D uT, uB; uniform vec2 uPx; uniform float uK; void main(){ vec3 a=vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ float w=(i==0?2.:1.)*(j==0?2.:1.); a+=texture(uT,vUv+uPx*vec2(i,j)*1.2).rgb*w; } c=vec4(texture(uB,vUv).rgb+a/16.*uK,1.); }`;

export const FINAL_F = `${CAB} in vec2 vUv; out vec4 cor;
uniform sampler2D uT, uBr; uniform vec2 uEs, uRes; uniform float uTempo, uOlhos, uAb, uVin, uExp, uTremor, uEstatica, uCongela, uVerm, uGrao; uniform vec3 uTinta;
float h(vec2 p){ vec3 q=fract(p.xyx*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 u=vUv, k=u-.5;
  if(uCongela>0.){ float l=floor(u.y*26.), a=h(vec2(l,floor(uTempo*10.))); u.x+=(a-.5)*.05*uCongela*step(.8,a); }
  if(uEstatica>0.){ float l=h(vec2(floor(u.y*90.),floor(uTempo*24.))); u.x+=(l-.5)*.06*uEstatica; }
  u=clamp(u,.001,.999); float r2=dot(k,k); vec2 ab=k*r2*uAb; vec2 m=uEs-1.5/uRes;
  vec3 c=vec3(texture(uT,min((u+ab)*uEs,m)).r,texture(uT,min(u*uEs,m)).g,texture(uT,min((u-ab)*uEs,m)).b);
  c+=texture(uBr,u).rgb*.16; c*=uExp; c=mix(c,c*uTinta,.8);
  float vin=1.-smoothstep(.1,.85,r2*2.*uVin); c*=mix(.12,1.,vin); c=aces(c*1.05); c=pow(c,vec3(1./2.2));
  float g=h(gl_FragCoord.xy*.71+fract(uTempo)*vec2(91.7,37.3)); float lu=dot(c,vec3(.3,.6,.1)); c+=(g-.5)*uGrao*(1.1-lu*.7);
  if(uVerm>0.) c=mix(c,vec3(c.r*1.1+.05,c.g*.45,c.b*.45),uVerm*smoothstep(.05,.55,r2));
  if(uEstatica>0.){ float e=h(floor(gl_FragCoord.xy/2.)+mod(floor(uTempo*30.),97.)*vec2(37.,59.)); c=mix(c,vec3(e*.5),uEstatica*.8); }
  if(uOlhos>0.){ float a=uOlhos*.62, cu=k.x*k.x*.55; float ab2=.5-a; float y=abs(k.y+.02)+cu; float lid=smoothstep(ab2+.07,ab2-.07,y-.035); vec3 pal=vec3(.0035,.0015,.002)+vec3(.012,.004,.006)*h(floor(gl_FragCoord.xy/3.)+floor(uTempo*9.))*.35; c=mix(pal,c*mix(1.,.55,uOlhos),lid*step(uOlhos,.985)); }
  cor=vec4(c,1.);
}`;

export const POEIRA_V = `${CAB} in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform float uTempo, uEscala; uniform vec4 uFl; uniform vec3 uFd; out float vA; void main(){ vec3 p=position; p+=vec3(sin(uTempo*.11+p.y*9.),sin(uTempo*.07+p.x*7.)*.7,cos(uTempo*.09+p.z*8.))*.16; vec3 q=p-uFl.xyz; float d=length(q); float c=dot(q/d,uFd); vA=.05+(uFl.w>0.?smoothstep(.93,.99,c)*.9/(d*d*.4+.4):0.); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(uEscala*.0032/max(-v.z,.2),1.,5.); }`;
export const POEIRA_F = `${CAB} in float vA; out vec4 c; uniform vec3 uCor; void main(){ vec2 q=gl_PointCoord-.5; float a=smoothstep(.25,0.,dot(q,q))*vA; c=vec4(uCor*a,1.); }`;
export const FEIXE_V = `${CAB} in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`;
export const FEIXE_F = `${CAB} in vec3 vP; out vec4 c; uniform float uI, uTempo; void main(){ float d=-vP.z; float r=length(vP.xy)/(d*.27+.02); float a=pow(max(0.,1.-r),1.6)*exp(-d*.7)*smoothstep(0.,.35,d); c=vec4(vec3(1.,.93,.8)*a*uI,1.); }`;
