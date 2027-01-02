// Shaders. One for the world (real surfaces, wear, grime, snow, rain, haze), one for characters (soft painted 2.5D
// shading that still receives the real light and shadow of the scene), one for their ink outline, glass and water.
import { T } from './util.js';

// smooth value noise; the random numbers come from a small 3D picture, which is many times cheaper than computing them
const cube = () => { const n = 64, d = new Uint8Array(n * n * n); let s = 12345; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; d[i] = s >>> 16 & 255 } const t = new T.Data3DTexture(d, n, n, n); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t };
const NOISE = `precision highp sampler3D;uniform sampler3D tV;float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(tV,(i+f+.5)*.015625).r;}`;
/** Grid of points at which the bounced light of a place is known (see probe.js). */
export const GRID = [5, 3, 5]; const [NX, NY, NZ] = GRID;
/** Shader side: coloured light arriving at w from the side n looks to. */
const BOUNCE = `uniform sampler3D tBo;uniform vec3 uBo,uBi;uniform float uBk;vec3 bounced(vec3 w,vec3 n){if(uBk<.001)return vec3(0.);vec3 u=clamp((w+n*.22-uBo)*uBi,0.,1.);vec2 p=vec2((u.x*${(NX - 1).toFixed(1)}+.5)/${NX.toFixed(1)},(u.y*${(NY - 1).toFixed(1)}+.5)/${NY.toFixed(1)});float z=u.z*${(NZ - 1).toFixed(1)}+.5;vec3 q=n*n;vec3 a=texture(tBo,vec3(p,(z+(n.x>0.?0.:${NZ.toFixed(1)}))/${(NZ * 6).toFixed(1)})).rgb,b=texture(tBo,vec3(p,(z+(n.y>0.?${(NZ * 2).toFixed(1)}:${(NZ * 3).toFixed(1)}))/${(NZ * 6).toFixed(1)})).rgb,c=texture(tBo,vec3(p,(z+(n.z>0.?${(NZ * 4).toFixed(1)}:${(NZ * 5).toFixed(1)}))/${(NZ * 6).toFixed(1)})).rgb;return (a*q.x+b*q.y+c*q.z)*uBk;}`;
const HAZE = `uniform vec4 uHz;uniform vec3 uHzA,uHzB,uSunD;
vec3 haze(vec3 c,vec3 w,float k){vec3 d=w-cameraPosition;float L=length(d);vec3 v=d/max(L,1e-4);float f=1.-exp(-pow(L*uHz.x,1.25));f*=uHz.y*k*(.35+.65*exp(-max(0.,w.y-uHz.w)*uHz.z));return mix(c,mix(uHzA,uHzB,pow(max(dot(v,uSunD),0.),5.)),clamp(f,0.,1.));}`;
export const U = {
  tV: { value: cube() }, tBo: { value: null }, uBo: { value: new T.Vector3() }, uBi: { value: new T.Vector3(1, 1, 1) }, uBk: { value: 0 },  tA: { value: null }, tN: { value: null }, tS: { value: null }, uMean: { value: [] }, uFine: { value: [] }, uLod: { value: 0 }, uFineK: { value: 1 }, uTint: { value: new T.Vector4(0, 0, 0, 0) }, uGlw: { value: 0 }, uTime: { value: 0 }, uSub: { value: 0 }, uSnow: { value: 0 }, uWet: { value: 0 }, uDust: { value: 0 }, uGrime: { value: .55 }, uTx: { value: 1.3 }, uNight: { value: 0 }, uHz: { value: new T.Vector4(.004, .8, .02, 0) }, uHzA: { value: new T.Color(.7, .8, .95) }, uHzB: { value: new T.Color(1, .85, .6) }, uSunD: { value: new T.Vector3(-.5, .6, .5) },
  uKey: { value: 2.6 }, uLit: { value: new T.Color(1.02, 1, .95) }, uShd: { value: new T.Color(.80, .77, .93) }, uRim: { value: new T.Color(.9, .95, 1) }, uRimK: { value: .5 }, uFace: { value: 1 }, uInkW: { value: 1 },
};
const share = sh => Object.assign(sh.uniforms, U);
// The sun stays where it is, so its shadows get soft edges when many pictures are averaged. The light of the sky comes from another side in
// every picture: each of its shadows is seen once, and its steps would show on the ground. It is blurred here (shadow.radius above 2).
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace('float texture2DCompare(', 'uniform float uSub;\n\tfloat texture2DCompare(').replace('shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );', `if(shadowRadius>2.){float a=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uSub*.61803399);shadow=0.;for(int i=0;i<6;i++){float r=sqrt((float(i)+.5)/6.)*shadowRadius;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*r/shadowMapSize,shadowCoord.z);a+=2.3999632;}shadow/=6.;}else shadow=texture2DCompare(shadowMap,shadowCoord.xy,shadowCoord.z);`);

/** Surface shader for everything that is not a character. */
export function worldMat(o = {}) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, side: o.side ?? T.FrontSide }); m.envMapIntensity = 1; m.customProgramCacheKey = () => 'world' + JSON.stringify({ ...o, own: undefined });
  m.onBeforeCompile = sh => {
    share(sh); m.userData.sh = sh; if (o.own) Object.assign(sh.uniforms, o.own);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aCol,aMat,aExt;varying vec4 vC,vM,vE;varying vec2 vU;varying vec3 vW,vWN;flat varying float vL;uniform float uTime;${o.sway ? 'attribute float aSway;' : ''}${NOISE}`).replace('#include <begin_vertex>', `#include <begin_vertex>
vC=aCol;vM=aMat;vE=aExt;vU=uv;vL=aMat.x*255.;
#ifdef USE_INSTANCING_COLOR
vC.rgb*=instanceColor.rgb;
#endif
vec4 w4=vec4(transformed,1.);
#ifdef USE_INSTANCING
w4=instanceMatrix*w4;
#endif
w4=modelMatrix*w4;vW=w4.xyz;vec3 n4=objectNormal;
#ifdef USE_INSTANCING
n4=mat3(instanceMatrix)*n4;
#endif
vWN=normalize(mat3(modelMatrix)*n4);
${o.sway ? `{float a=aSway*(.6+.4*sin(vW.x*.35+uTime*1.3));vec3 q=vec3(sin(uTime*1.7+vW.x*.9+vW.z*.7),sin(uTime*2.3+vW.x*1.7)*.4,cos(uTime*1.4+vW.z*.8))*a*.05;transformed+=q;}` : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray;uniform sampler2DArray tA,tN;uniform sampler2D tS;uniform vec3 uMean[64];uniform vec4 uFine[64];uniform float uLod,uFineK,uGlw;uniform vec4 uTint;uniform float uSnow,uWet,uDust,uGrime,uNight,uTx;varying vec4 vC,vM,vE;varying vec2 vU;varying vec3 vW,vWN;flat varying float vL;vec4 gN;float gAO,gMe,gRo;vec3 gGl;${NOISE}${HAZE}${BOUNCE}
mat3 tf(vec3 p,vec3 n,vec2 u){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(u),d=dFdy(u);vec3 A=cross(b,n),B=cross(n,a);vec3 t=A*c.x+B*d.x,q=A*c.y+B*d.y;float k=max(dot(t,t),dot(q,q));float s=k==0.?0.:inversesqrt(k);return mat3(t*s,q*s,n);}`)
      .replace('#include <map_fragment>', `int L=int(vL+.5);int fl=int(vE.z*255.+.5);vec3 base=pow(vC.rgb,vec3(2.2));gGl=vec3(0.);gMe=vM.z;vec3 wn=normalize(vWN)${o.sway ? '' : '*(gl_FrontFacing?1.:-1.)'};
vec2 dX=dFdx(vU),dY=dFdy(vU);float n1=vn(vW*5.3),n2=vn(vW*23.),n0=vn(vW*.42+7.);float up=wn.y;
if(L==255){vec4 s=texture2D(tS,vU,uLod);if((fl&4)!=0&&s.a<.5)discard;diffuseColor.rgb=s.rgb*base;gN=vec4(.5,.5,.7,1.);gGl=s.rgb*vC.a*8.;}
else{vec3 a=texture(tA,vec3(vU,float(L)),uLod).rgb;gN=texture(tN,vec3(vU,float(L)),uLod*.25);diffuseColor.rgb=base*pow(max(a/uMean[L],vec3(.004)),vec3(uTx));{vec4 F=uFine[L];float k=smoothstep(10.,2.2,length(vW-cameraPosition))*uFineK*step(.01,F.z);if(k>.02){float z=exp2(uLod)*F.y;vec3 c=vec3(vU*F.y+.37,F.x);vec3 a2=textureGrad(tA,c,dX*z,dY*z).rgb/uMean[int(F.x)];vec2 b2=textureGrad(tN,c,dX*F.y,dY*F.y).xy-.5;diffuseColor.rgb*=mix(1.,clamp(pow(dot(a2,vec3(.3333)),1.25),.4,1.9),F.z*k);gN.xy=clamp(gN.xy+b2*F.w*k,.02,.98);}}float gl=vC.a*8.;if((fl&8)!=0)gl=gl>.0?mix(gl,2.1+1.2*step(.45,vE.y),uNight)*step(.22,vE.y+.6*(1.-uNight)):0.;gGl=base*gl;if((fl&16)!=0)diffuseColor.rgb=mix(vec3(.030,.050,.075),base*.22,uNight);}
gRo=clamp(gN.b*vM.y*2.,.04,1.);
diffuseColor.rgb*=.88+.24*n0;
float we=vM.w,ed=vE.x;
if(we>.003){float c=smoothstep(.63,.75,n1*.38+n2*.62+ed*.36*we+(we-.5)*.20);vec3 un=(fl&1)!=0?mix(vec3(.16,.065,.03),vec3(.40,.38,.37),n2):(fl&2)!=0?diffuseColor.rgb*1.7+.03:diffuseColor.rgb*.8;c*=step(.02,we);diffuseColor.rgb=mix(diffuseColor.rgb,un,c*min(1.,we*1.6));gRo=mix(gRo,.65,c);gMe=mix(gMe,(fl&1)!=0?.35:0.,c);}
diffuseColor.rgb*=1.+.30*ed;
float vt=1.-abs(up);float st=vn(vec3(vW.x*6.,vW.y*.7,vW.z*6.)+3.);
diffuseColor.rgb*=mix(1.,.60,smoothstep(.52,.95,st)*vt*uGrime*(.35+we));
diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.55,.50),uGrime*.75*vt*exp(-max(vW.y,0.)*4.5)*(.5+.5*n1));
float du=uDust*smoothstep(.2,.8,up+(n1-.5)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.44,.26),du*.75);gRo=mix(gRo,.95,du);
float we2=uWet*(.35+.65*smoothstep(.2,.8,up));diffuseColor.rgb*=1.-.42*we2;float pu=smoothstep(.55,.63,vn(vec3(vW.x,0.,vW.z)*.75))*step(.9,up)*uWet*step(abs(vW.y),.06);gRo=mix(gRo*(1.-.55*we2),.03,pu);gN.xy=mix(gN.xy,vec2(.5),pu);
float sn=uSnow*smoothstep(.42,.62,up+(n1-.5)*.34+(n2-.5)*.10);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.69,.82)*(.90+.16*n2),sn);gRo=mix(gRo,.75,sn);gMe*=1.-max(sn,du);gN.xy=mix(gN.xy,vec2(.5)+(vec2(n1,n2)-.5)*.16,sn);if(uTint.a>.001){float q=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,uTint.rgb*(.45+1.1*sqrt(q)),uTint.a*.88);gGl+=uTint.rgb*uTint.a*uGlw*(.35+.65*n1);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMe;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + (o.sway ? '\nnormal=normalize(vNormal);' : '')).replace('#include <normal_fragment_maps>', `{vec2 q=(gN.xy*2.-1.)*${(o.bump ?? 1).toFixed(2)};vec3 mn=vec3(q,sqrt(max(.04,1.-dot(q,q))));normal=normalize(tf(-vViewPosition,normal,vU)*mn);}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGl;')
      .replace('#include <opaque_fragment>', `{vec3 nw=inverseTransformDirection(normal,viewMatrix);outgoingLight+=bounced(vW,nw)*diffuseColor.rgb*(1.-metalnessFactor);}outgoingLight=haze(outgoingLight,vW,1.);gl_FragColor=vec4(outgoingLight,0.);`).replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '')
  }; return m
}

/** Painted characters with volume: warm side, lavender side, soft ball shading, rim light, real shadows falling on them. */
export function toonMat(o = {}) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .6, side: o.side ?? T.FrontSide }); m.envMapIntensity = 0; m.shadowSide = T.DoubleSide; m.customProgramCacheKey = () => 'toon' + JSON.stringify({ ...o, own: undefined, map: !!o.map, bump: !!o.bump });
  m.onBeforeCompile = sh => {
    share(sh); m.userData.sh = sh; if (o.own) Object.assign(sh.uniforms, o.own); sh.uniforms.tM = { value: o.map || null }; sh.uniforms.tB = { value: o.bump || null };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aCol,aMat,aExt;varying vec4 vC,vM,vE;varying vec2 vU;varying vec3 vW;`).replace('#include <project_vertex>', `#include <project_vertex>
vC=aCol;vM=aMat;vE=aExt;vU=uv;vW=(modelMatrix*vec4(transformed,1.)).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
${o.coat ? 'uniform vec3 uCoat;' : ''}uniform sampler2D tM,tB;uniform float uLod;uniform vec4 uTint;uniform float uKey,uRimK,uFace,uNight;uniform vec3 uLit,uShd,uRim;varying vec4 vC,vM,vE;varying vec2 vU;varying vec3 vW;vec3 gA;float gGloss;${NOISE}${HAZE}${BOUNCE}`)
      .replace('#include <map_fragment>', `gA=pow(vC.rgb,vec3(2.2));gGloss=1.-vM.y;${o.coat ? '{float s=vE.x*2.-1.,w=clamp(fwidth(s),.01,.5);gA=mix(gA,pow(uCoat,vec3(2.2)),smoothstep(-w,w,s)*smoothstep(.15,.75,vE.z));}' : ''}${o.map ? 'vec4 mt=texture2D(tM,vU,uLod*.6);gA*=pow(mt.rgb,vec3(1.));' : ''}gA=mix(gA,uTint.rgb*(.25+.75*dot(gA,vec3(.3,.59,.11))),uTint.a);diffuseColor.rgb=vec3(1.);
${o.hide ? `{float w1=abs(vn(vec3(vU*vec2(10.,26.),1.3))*2.-1.),w2=abs(vn(vec3(vU*vec2(31.,13.),7.))*2.-1.),w3=vn(vec3(vU*70.,2.));gA*=mix(.74,1.04,smoothstep(.0,.16,w1))*mix(.86,1.03,smoothstep(.0,.20,w2))*(.95+.1*w3);}` : ''}${o.strand ? `if(vE.z*255.<31.5){float n=vn(vec3(vU.y*9.,vU.x*3.,vE.y*40.)),s=sin(vU.y*${(6.2831 * 4).toFixed(2)}+n*4.)*.5+.5;gA*=mix(1.,.50,smoothstep(.80,.97,s))*mix(.90,1.08,n)*mix(.72,1.06,smoothstep(0.,.35,vU.x));gA+=gA*.85*smoothstep(.15,0.,abs(vU.x-.42-.06*n))*(.45+.55*smoothstep(.6,.2,s));}else gA*=mix(.92,1.06,vE.y);` : ''}`)
      .replace('#include <normal_fragment_maps>', o.bump ? `{vec2 e=vec2(1./1024.,0.);float h=texture2D(tB,vU).r;vec3 p=-vViewPosition;vec3 a=dFdx(p),b=dFdy(p);float ha=texture2D(tB,vU+dFdx(vU)).r-h,hb=texture2D(tB,vU+dFdy(vU)).r-h;vec3 R1=cross(b,normal),R2=cross(normal,a);float D=dot(a,R1);vec3 g=sign(D)*(ha*R1+hb*R2)*${(o.bumpK ?? .05).toFixed(3)};normal=normalize(abs(D)*normal-g);}` : '')
      .replace('#include <opaque_fragment>', `vec3 irr=reflectedLight.directDiffuse*3.14159;float lum=dot(irr,vec3(.35,.45,.20));float k=smoothstep(.10,.62,lum/uKey);
vec3 N=normalize(normal);float form=dot(N,normalize(vec3(-.42,.52,.74)));float ball=smoothstep(-.35,.85,form);
vec3 tint=irr/max(lum,1e-3);tint=mix(vec3(1.),clamp(tint,.55,1.5),.30*(1.-uNight*.5));
vec3 bn=bounced(vW,inverseTransformDirection(N,viewMatrix));float bl=dot(bn,vec3(.35,.45,.20));vec3 hue=mix(vec3(1.),clamp(bn/max(bl,1e-3),.4,1.7),smoothstep(0.,.12,bl)*.55);
vec3 c=gA*mix(uShd*hue*(.90+.55*min(bl,.5)),uLit*tint,k*.72+.28*ball)*mix(.76,.985,ball);c+=gA*bn*.16*(1.-.6*k);
float fr=1.-clamp(N.z,0.,1.);c+=uRim*uRimK*smoothstep(.55,.95,fr)*smoothstep(-.1,.7,N.x*.75+N.y*.35)*(.35+.65*k)*(.25+gA);
vec3 hv=normalize(vec3(-.35,.62,.70));c+=vec3(1.,.98,.94)*pow(max(dot(N,hv),0.),mix(8.,60.,gGloss))*gGloss*.75;
c+=gA*vC.a*8.;
c=haze(c,vW,.55);gl_FragColor=vec4(c*uFace,1.);`).replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '')
  }; return m
}
/** Ink outline: the same shape, slightly blown up, seen from inside. Thicker toward the lower right like a pen nib. */
export function inkMat(w = .022, col = '#21161a') {
  const m = new T.MeshBasicMaterial({ color: col, side: T.BackSide }); const own = { uO: { value: w } }; m.userData.w = own.uO; m.customProgramCacheKey = () => 'ink';
  m.onBeforeCompile = sh => { share(sh); Object.assign(sh.uniforms, own); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSm;uniform float uO,uInkW;').replace('#include <begin_vertex>', `vec3 transformed=position;{vec3 nv=normalize(normalMatrix*aSm);float k=1.+.34*dot(nv.xy,vec2(.55,-.83));transformed+=aSm*uO*uInkW*k;}`); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor=vec4(diffuseColor.rgb,1.);').replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '') }; return m
}
/** Window glass: dark tint, sky reflection that grows toward the edge, a few streaks. */
export function glassMat(o = {}) {
  const m = new T.MeshStandardMaterial({ color: o.col || '#9fc3d6', roughness: .06, metalness: 0, transparent: true, depthWrite: false, side: T.DoubleSide }); m.envMapIntensity = 1.5; m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneMinusSrcAlphaFactor; m.customProgramCacheKey = () => 'glass' + (o.op ?? .2);
  m.onBeforeCompile = sh => { share(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${NOISE}${HAZE}`).replace('#include <opaque_fragment>', `float fr=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.);float s=smoothstep(.55,.62,vn(vec3(dot(vW,vec3(1.3,1.,.4))*2.2,0.,0.)))*.10;float a=clamp(${(o.op ?? .2).toFixed(2)}+.55*fr,0.,.9);vec3 c=reflectedLight.directSpecular+reflectedLight.indirectSpecular+diffuseColor.rgb*(.10+s);c=haze(c,vW,1.);gl_FragColor=vec4(c,a*.6+s);`).replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '') }; return m
}
/** Sea, river, puddle: moving waves, foam where it is told, glitter toward the sun. */
export function waterMat(o = {}) {
  const m = new T.MeshStandardMaterial({ color: o.col || '#0f5b86', roughness: .12, metalness: 0 }); m.envMapIntensity = 1.3; m.customProgramCacheKey = () => 'water' + JSON.stringify(o);
  m.onBeforeCompile = sh => {
    share(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uTime;${NOISE}\nfloat wv(vec2 p,float t){return ${(o.h ?? .10).toFixed(3)}*(sin(p.x*.7+t*1.1)+sin(p.y*.9-t*1.3+p.x*.3)+.6*sin(p.x*1.7+p.y*1.1+t*1.9));}`).replace('#include <begin_vertex>', `vec3 transformed=position;vec3 w0=(modelMatrix*vec4(position,1.)).xyz;transformed.y+=wv(w0.xz,uTime);vW=w0;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uTime;${NOISE}${HAZE}\nfloat hw(vec2 p,float t){float s=0.,a=1.;mat2 R=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){s+=a*(1.-abs(vn(vec3(p+t*.35*float(i%2==0?1:-1),t*.25))*2.-1.));p=R*p*1.95;a*=.52;t*=1.25;}return s;}float gF;`)
      .replace('#include <normal_fragment_maps>', `{float d=length(vW-cameraPosition);float e=.03+.002*d;vec2 p=vW.xz*${(o.f ?? .55).toFixed(2)};float a=hw(p,uTime),b=hw(p+vec2(e,0.),uTime),c=hw(p+vec2(0.,e),uTime);float k=${(o.chop ?? .32).toFixed(2)}/(1.+d*.02);vec3 wn=normalize(vec3(-(b-a)/e*k,1.,-(c-a)/e*k));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);gF=smoothstep(1.52,1.78,a)*${(o.foam ?? .55).toFixed(2)};diffuseColor.rgb*=.55+.55*a*.6;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.55,.62),.22*smoothstep(.9,1.7,a));}`)
      .replace('#include <opaque_fragment>', `outgoingLight=mix(outgoingLight,vec3(.95,.98,1.)*(.35+.65*clamp(dot(reflectedLight.directDiffuse,vec3(.9)),0.,1.)),gF);outgoingLight=haze(outgoingLight,vW,1.);gl_FragColor=vec4(outgoingLight,0.);`).replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '')
  }; return m
}
/** Smoke, steam, dust, splash: soft balls that catch the sun on one side. */
export function puffMat() {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquationAlpha: T.ReverseSubtractEquation, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 iPos,iCol,iInf;varying vec2 q;varying vec4 c,nf;varying vec3 vW,R,Uv;void main(){q=position.xy*2.;c=iCol;nf=iInf;R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);Uv=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float a=iInf.x;vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*iPos.w*2.;vW=iPos.xyz+R*p.x*iInf.z+Uv*p.y;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader: `uniform float uTime,uNight;uniform vec3 uLit,uShd;varying vec2 q;varying vec4 c,nf;varying vec3 vW,R,Uv;${NOISE}${HAZE}void main(){float r=length(q);if(r>1.)discard;float n=vn(vec3(q*1.7+nf.y*17.,nf.y*9.))*.6+vn(vec3(q*4.3,nf.y*23.))*.4;float d=smoothstep(1.,.30,r+(n-.5)*.75);vec3 N=normalize(vec3(q,sqrt(max(0.,1.-r*r))));vec3 wn=normalize(R*N.x+Uv*N.y+normalize(cameraPosition-vW)*N.z);float l=dot(wn,uSunD)*.5+.5;l=smoothstep(.15,.95,l+(n-.5)*.5);vec3 k=c.rgb*mix(uShd*.72,uLit*1.08,l)*mix(1.,.42,uNight);k+=c.rgb*nf.w;float a=c.a*d;k=haze(k,vW,1.);gl_FragColor=vec4(k*a,a);}` }); return m
}
/** Plain bright or coloured things without light: call-outs, sparks, stars. */
export const flatMat = (o = {}) => new T.MeshBasicMaterial({ toneMapped: false, ...o });
