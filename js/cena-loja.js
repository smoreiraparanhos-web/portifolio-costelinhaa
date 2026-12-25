// Cena da loja de luz (WebGL). Centenas de fios saem da água, sobem pela estrutura e
// desenham a loja; milhares de pétalas formam o toldo e as plantas. A placa de vídeo
// calcula movimento e luz nos shaders; aqui se monta a geometria e se passa o tempo.
//
// criar(canvas, opcoes) devolve: progresso(0..1), pedido(), identidade(nome, ramo), ativa(bool)
import * as T from './vendor/three-0.170.min.js';

// cor do toldo por ramo; a segunda cor é sempre o creme
const TOLDOS = { 'Barbearia': '#c4862a', 'Bar e bebidas': '#e0a010', 'Lanchonete': '#e23a22', 'Pizzaria': '#d32d1c', 'Confeitaria': '#e4577c', 'Oficina': '#f0651a', 'Loja': '#6a45ff', 'Moda': '#c8564a', 'Obras e reparos': '#f0a812', 'Consultório': '#17a3a3', 'Entregas': '#2b6bff', 'Outro ramo': '#6a45ff' };

export function criar(tela, { calmo = false, aoTocar = () => {} } = {}) {
  const render = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' });
  render.toneMapping = T.ACESFilmicToneMapping; render.toneMappingExposure = 1.05;
  const pequeno = Math.min(innerWidth, innerHeight) < 600;
  const DENS = pequeno ? .62 : 1, AMOSTRAS = 64;

  let semente = 7;
  const rnd = () => { semente |= 0; semente = semente + 0x6D2B79F5 | 0; let t = Math.imul(semente ^ semente >>> 15, 1 | semente); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const entre = (a, b) => a + (b - a) * rnd();
  const V = (x, y, z) => new T.Vector3(x, y, z);

  /* ---------- fios: caminhos que sobem do chão e desenham a loja ---------- */
  const X = 2.2, H = 2.95, Z = 1; // meia largura, altura, meia profundidade
  const GRUPOS = [ // [quantos, espessura do feixe, caminho]
    [34, .055, () => [V(-X, 0, Z), V(-X, H, Z), V(entre(-1.2, .8), H, Z)]],
    [34, .055, () => [V(X, 0, Z), V(X, H, Z), V(entre(-.8, 1.2), H, Z)]],
    [18, .045, () => [V(-X, 0, -Z), V(-X, H, -Z), V(-X, H, entre(0, Z))]],
    [18, .045, () => [V(X, 0, -Z), V(X, H, -Z), V(X, H, entre(0, Z))]],
    [22, .032, () => [V(.82, 0, Z), V(.82, 2.05, Z), V(1.62, 2.05, Z), V(1.62, entre(0, .8), Z)]],
    [18, .032, () => [V(1.62, 0, Z), V(1.62, 2.05, Z), V(.82, 2.05, Z), V(.82, entre(.8, 1.4), Z)]],
    [30, .032, () => [V(-1.85, 0, Z), V(-1.85, 2.05, Z), V(.45, 2.05, Z), V(.45, entre(.6, 1), Z)]],
    [26, .032, () => [V(.45, 0, Z), V(.45, .6, Z), V(-1.85, .6, Z), V(-1.85, entre(1.2, 1.9), Z)]],
    [34, .012, () => { const x = entre(-1.8, .4); return [V(x, 0, Z), V(x, .58, Z)]; }],
    [40, .012, () => { const s = rnd() < .5 ? -1 : 1, z = entre(-.95, .95); return [V(s * X, 0, z), V(s * X, H, z)]; }],
    [26, .03, () => [V(-.7, 0, Z), V(-.7, 2.05, Z), V(-.7, H + .25, Z), V(entre(-1.6, 1.6), H + .25, Z)]], // apoio do letreiro
    [26, .04, () => [V(-2.95, 0, 1.45), V(-2.95, 1.0, 1.45), V(-2.95 + entre(-.3, .3), 1.45, 1.45 + entre(-.3, .3))]],
    [26, .04, () => [V(2.95, 0, 1.45), V(2.95, 1.0, 1.45), V(2.95 + entre(-.3, .3), 1.45, 1.45 + entre(-.3, .3))]]
  ];
  const pos = [], ant = [], prox = [], dado = [], idx = [];
  for (const [n, raio, caminho] of GRUPOS) for (let f = 0; f < Math.round(n * (pequeno ? .8 : 1.25)); f++) {
    const base = caminho(), pe = base[0], fase = rnd() * 6.283, dist = Math.sqrt(rnd()), sorte = rnd(), pts = [];
    // raiz: vem de longe pela água até o pé da estrutura
    const ang = Math.atan2(pe.z + .4, pe.x) + entre(-.75, .75), longe = entre(1.2, 3.6), ond = entre(1.5, 4);
    for (let i = 0; i < 9; i++) { const k = 1 - i / 9, a = ang + Math.sin(k * ond) * .35 * k; pts.push(V(pe.x + Math.cos(a) * longe * k * k, .012 + .1 * Math.pow(1 - k, 4), pe.z + Math.sin(a) * longe * k * k)); }
    for (let i = 0; i < base.length - 1; i++) { const a = base[i], b = base[i + 1], q = Math.max(2, Math.ceil(a.distanceTo(b) / .22)); for (let j = i ? 0 : 1; j < q; j++) pts.push(a.clone().lerp(b, j / q)); }
    pts.push(base[base.length - 1]);
    const am = new T.CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(AMOSTRAS - 1);
    am.forEach((p, i) => { const g = fase + i * .16, r = raio * dist; p.x += Math.cos(g) * r; p.z += Math.sin(g) * r; p.y += Math.sin(g * 1.3) * r * .6 * (p.y > .1 ? 1 : 0); });
    const b0 = pos.length / 3;
    am.forEach((p, i) => {
      const a = am[Math.max(0, i - 1)], b = am[Math.min(AMOSTRAS - 1, i + 1)];
      for (const lado of [-1, 1]) { pos.push(p.x, p.y, p.z); ant.push(a.x, a.y, a.z); prox.push(b.x, b.y, b.z); dado.push(i / (AMOSTRAS - 1), lado, sorte, dist); }
      if (i) { const j = b0 + i * 2; idx.push(j - 2, j - 1, j, j - 1, j + 1, j); }
    });
  }
  const gFios = new T.BufferGeometry(), atr = (g, n, v, k) => g.setAttribute(n, new T.Float32BufferAttribute(v, k));
  atr(gFios, 'position', pos, 3); atr(gFios, 'ant', ant, 3); atr(gFios, 'prox', prox, 3); atr(gFios, 'dado', dado, 4); gFios.setIndex(idx);

  /* ---------- pétalas: toldo listrado, vasos e floreira ---------- */
  const pp = [], pd = [], pt = []; // posição · sorteios e luz · tipo (0 creme, 1 cor do ramo, 2 folha)
  const petala = (x, y, z, luz, tipo) => { pp.push(x, y, z); pd.push(rnd(), rnd(), Math.max(0, Math.min(1.15, luz)), rnd()); pt.push(tipo); };
  const FAIXAS = 9, L = 2.42;
  for (let i = 0; i < 21000 * DENS; i++) {
    const x = entre(-L, L), u = (x + L) / (2 * L) * FAIXAS, faixa = Math.floor(u), k = rnd();
    const onda = Math.sqrt(Math.max(0, 1 - Math.pow((u - faixa - .5) * 2, 2))); // barra recortada em gomos
    if (k < .72) { const s = k / .72; petala(x, 2.78 - s * .55 + Math.sin(s * 3.14) * .05 + entre(-.02, .02), 1.02 + s * .98, .98 - s * .28 + entre(-.1, .1), faixa % 2 ? 0 : 1); }
    else { const s = (k - .72) / .28; petala(x, 2.23 - s * (.1 + .2 * onda), 2.0 + entre(-.015, .015), .72 - s * .34, faixa % 2 ? 0 : 1); }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4200 * DENS; i++) { // copas redondas
    const d = V(entre(-1, 1), entre(-1, 1), entre(-1, 1)).normalize(), r = .56 * Math.pow(rnd(), .22);
    petala(2.95 * s + d.x * r, 1.5 + d.y * r, 1.45 + d.z * r, .5 + d.y * .38 + (r / .56 - .8) * .5, rnd() < .16 ? 1 : 2);
  }
  for (let i = 0; i < 3600 * DENS; i++) { const m = Math.floor(entre(0, 7)), a = rnd() * 6.283, r = .24 * Math.sqrt(rnd()); // floreira
    petala(-1.7 + m * .335 + Math.cos(a) * r, .5 + Math.sin(a) * r * .6, 1.2 + entre(-.1, .12), .45 + Math.sin(a) * r * 2.2, rnd() < .3 ? 1 : 2); }
  const gPet = new T.BufferGeometry(); atr(gPet, 'position', pp, 3); atr(gPet, 'dado', pd, 4); atr(gPet, 'tipo', pt, 1);
  const cp = [], cd = [], ct = []; // as que voam
  for (let i = 0; i < 620 * DENS; i++) { cp.push(entre(-4.6, 4.6), entre(1.4, 4.6), entre(-1, 3.4)); cd.push(rnd(), rnd(), rnd(), rnd()); ct.push(rnd() < .55 ? 1 : 0); }
  const gVoo = new T.BufferGeometry(); atr(gVoo, 'position', cp, 3); atr(gVoo, 'dado', cd, 4); atr(gVoo, 'tipo', ct, 1);

  /* ---------- shaders ---------- */
  const c = h => ({ value: new T.Color(h) });
  const U = { uT: { value: 0 }, uCresce: { value: 0 }, uPulso: { value: 9 }, uCheio: { value: 0 }, uTom: c('#6a45ff'), uCreme: c('#fff0d8'), uFolha: c('#2f8f5b'), uFio: c('#ffd9a8'), uCeu: c('#3a2a86'), uPx: { value: 1 }, uTela: { value: new T.Vector2() } };
  const com = m => ({ ...U, uEspelho: { value: m } });
  const comum = `uniform float uT,uCresce,uPulso,uCheio,uPx,uEspelho;uniform vec3 uTom,uCreme,uFolha,uFio,uCeu;uniform vec2 uTela;
vec3 espelha(vec3 p){if(uEspelho>.5){float y=-p.y;p.x+=sin(y*8.+uT*1.5)*.02;p.z+=cos(y*6.+uT*1.1)*.02;p.y=y;}return p;}
float reflexo(float y){return uEspelho>.5?.4*exp(y*.5):1.;}
vec3 corTipo(float t){return t<.5?uCreme:t<1.5?uTom:uFolha;}`;
  const forma = `float forma(vec2 q,float g,float v){float c=cos(g),s=sin(g);q=mat2(c,-s,s,c)*q;q.x/=max(.3,abs(v));return .38*sqrt(max(0.,1.-q.y*q.y))*(1.-.3*q.y)-abs(q.x);}`;
  const simples = `varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;

  const mFios = m => new T.ShaderMaterial({ uniforms: com(m), transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: comum + `attribute vec3 ant,prox;attribute vec4 dado;varying vec4 vD;varying float vY,vFina;
void main(){vD=dado;vec3 p=espelha(position);vY=p.y;mat4 m=projectionMatrix*viewMatrix;vec4 a=m*vec4(espelha(ant),1.),b=m*vec4(espelha(prox),1.),c=m*vec4(p,1.);
 vec2 d=(b.xy/b.w-a.xy/a.w)*uTela;d=length(d)>1e-4?normalize(d):vec2(0,1);
 float l=.0105*projectionMatrix[1][1]*uTela.y*.5/c.w;vFina=min(1.,l/(.9*uPx));l=max(l,.9*uPx);
 c.xy+=vec2(-d.y,d.x)*dado.y*l*2./uTela*c.w;gl_Position=c;}`,
    fragmentShader: comum + `varying vec4 vD;varying float vY,vFina;
void main(){float t=vD.x,nasce=t-uCresce*1.25+vD.z*.2;if(nasce>0.)discard;
 float corre=fract(t*1.4-uT*(.1+.07*vD.z)-vD.z*7.),rastro=pow(corre,14.)*1.5+pow(corre,3.)*.14;
 float frente=exp(nasce*26.)*2.4*step(uCresce,.98);          // ponta acesa enquanto a loja sobe
 float x=t-uPulso*.55,pulso=exp(-x*x*110.)*2.4;               // o pedido chegando pelo fio
 vec3 c=mix(uFio,uTom*1.6+.15,.22*vD.z)*(.022+.05*vD.w+rastro*.2+frente*.75)+mix(uFio,vec3(1.),.4)*pulso*.5;
 gl_FragColor=vec4(c*(1.-vD.y*vD.y)*vFina*smoothstep(0.,.14,t)*reflexo(vY),1.);}` });

  const mPet = m => new T.ShaderMaterial({ uniforms: com(m),
    vertexShader: comum + `attribute vec4 dado;attribute float tipo;varying float vL,vG,vV,vY,vP;varying vec3 vC;
void main(){vec3 p=position;float solto=smoothstep(2.3,1.95,p.y)*step(tipo,1.5)*step(1.9,p.z);
 p.z+=solto*.05*sin(uT*1.6+p.x*2.2);p+=.012*vec3(sin(uT*2.+dado.x*40.),cos(uT*1.7+dado.y*40.),sin(uT*1.8+dado.w*40.));
 float ordem=.56+.3*(tipo>1.5?.55-dado.x*.4:abs(position.x)/2.42)+dado.y*.1,k=smoothstep(ordem,ordem+.1,uCresce); // pousa vindo do alto
 p+=(1.-k)*vec3(sin(dado.x*50.)*1.6,1.8+dado.y*1.6,cos(dado.w*50.)*1.4);
 p=espelha(p);vY=p.y;vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=mix(.05,.088,dado.w)*smoothstep(0.,.25,k)*projectionMatrix[1][1]*uTela.y/-mv.z;if(k<.01)gl_Position=vec4(2.,2.,2.,1.);
 vC=corTipo(tipo);vL=dado.z+(dado.x-.5)*.22+.06*sin(uT*.8+p.x*1.6);vG=dado.x*6.283+sin(uT+dado.y*9.)*.3;vV=.75+.3*sin(uT*1.1+dado.w*30.);
 float x=1.-uPulso*.55;vP=exp(-x*x*40.);}`,
    fragmentShader: comum + forma + `varying float vL,vG,vV,vY,vP;varying vec3 vC;
void main(){float f=forma((gl_PointCoord-.5)*2.,vG,vV);if(f<0.)discard;
 vec3 c=vC*mix(.03,.8,smoothstep(.1,1.05,vL))*(.8+.5*smoothstep(0.,.3,f));c+=mix(vC,vec3(1.),.3)*(pow(max(vL,0.),7.)*.16+vP*.45);
 c+=vec3(1.,.62,.25)*.22*uCheio*smoothstep(.6,.25,vL)*step(.2,vY);        // luz da vitrine por baixo do toldo
 gl_FragColor=vec4(c*reflexo(vY),1.);}` });

  const mVoo = new T.ShaderMaterial({ uniforms: com(0), transparent: true, depthWrite: false,
    vertexShader: comum + `attribute vec4 dado;attribute float tipo;varying float vG,vV,vA;varying vec3 vC;
void main(){float k=fract(uT*(.03+.025*dado.x)+dado.y);vec3 p=position;float b=k*p.y;p.y*=1.-k;p.x+=sin(b*2.+dado.x*20.)*.35+b*.25;p.z+=cos(b*1.7+dado.w*20.)*.3;
 vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;vA=smoothstep(0.,.08,k)*smoothstep(1.,.94,k)*smoothstep(.45,.8,uCresce);
 gl_PointSize=mix(.04,.08,dado.x)*projectionMatrix[1][1]*uTela.y/-mv.z;vG=b*4.+dado.x*6.;vV=cos(b*5.+dado.y*8.);vC=corTipo(tipo);}`,
    fragmentShader: comum + forma + `varying float vG,vV,vA;varying vec3 vC;void main(){if(vA<.01||forma((gl_PointCoord-.5)*2.,vG,vV)<0.)discard;gl_FragColor=vec4(vC*(.5+.6*abs(vV)),vA);}` });

  // vitrine: prateleiras com produtos; cada pedido acende mais um
  const mVitrine = (m, porta) => new T.ShaderMaterial({ uniforms: { ...com(m), uPedidos: P }, transparent: true, side: T.DoubleSide,
    vertexShader: comum + `varying vec2 vU;varying float vY;void main(){vU=uv;vec3 p=espelha((modelMatrix*vec4(position,1.)).xyz);vY=p.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: comum + `uniform float uPedidos;varying vec2 vU;varying float vY;
float caixa(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){float x=uPulso*.55-.55,chega=exp(-x*x*22.);float dentro=uCheio*(.8+.05*sin(uT*2.3))+chega*.5;
 vec3 q=vec3(1.,.55,.2),c=q*(.07+.4*exp(-length((vU-vec2(.5,.85))*vec2(1.3,1.))*2.2));
 ${porta ? `float m=caixa(vU-vec2(.5,.52),vec2(.38,.43),.04);c+=q*.25*smoothstep(.02,0.,m);c+=vec3(1.,.85,.6)*smoothstep(.035,.02,length((vU-vec2(.8,.48))*vec2(.4,1.)));`
    : `vec2 g=vU*vec2(6.,3.),i=floor(g),f=fract(g)-.5;float n=i.x+i.y*6.,s=fract(sin(n*12.9+3.)*437.5);
 vec2 b=vec2(.16+.16*s,.2+.16*fract(s*7.));float d=caixa(f-vec2(0.,b.y-.42),b,.04+.12*fract(s*3.));
 float aceso=step(mod(n*7.,18.),uPedidos-.5);vec3 cor=s<.34?uTom:s<.67?uCreme:uFolha*1.3;
 c=mix(c,cor*(.32+.95*aceso),smoothstep(.03,0.,d));c+=cor*aceso*exp(-max(d,0.)*9.)*.2;c*=1.-.75*smoothstep(.05,.02,abs(f.y+.45));`}
 gl_FragColor=vec4(c*dentro*reflexo(vY),smoothstep(0.,.3,uCheio)*(uEspelho>.5?.6:1.));}` });
  const P = { value: 3 };

  /* ---------- letreiro ---------- */
  const lona = document.createElement('canvas'); lona.width = 1024; lona.height = 224;
  const textura = new T.CanvasTexture(lona); textura.colorSpace = T.SRGBColorSpace; textura.minFilter = T.LinearFilter; textura.generateMipmaps = false;
  const mLetreiro = m => new T.ShaderMaterial({ uniforms: { ...com(m), uTex: { value: textura } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: comum + `varying vec2 vU;varying float vY;void main(){vU=uv;vec3 p=espelha((modelMatrix*vec4(position,1.)).xyz);vY=p.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: comum + `uniform sampler2D uTex;varying vec2 vU;varying float vY;
void main(){vec4 t=texture2D(uTex,vU);float liga=smoothstep(.86,.98,uCresce);liga*=mix(step(.35,fract(sin(floor(uT*14.))*91.7)),1.,smoothstep(.95,1.,uCresce)); // pisca ao ligar, como neon
 float x=1.-uPulso*.55;gl_FragColor=vec4(mix(uTom,vec3(1.),.62)*t.a*(1.5+exp(-x*x*30.)*1.1)*liga*reflexo(vY),1.);}` });
  let nomeAtual = '';
  function pintar(nome) {
    nomeAtual = nome; const g = lona.getContext('2d'); g.clearRect(0, 0, 1024, 224);
    let t = 168; do { g.font = `800 ${t}px Archivo, system-ui, sans-serif`; t -= 6; } while (g.measureText(nome).width > 960 && t > 40);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(nome, 512, 118); textura.needsUpdate = true;
  }

  /* ---------- cena ---------- */
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 120);
  const poe = (Tipo, g, m, ordem, p) => { const o = new Tipo(g, m); o.frustumCulled = false; o.renderOrder = ordem; if (p) o.position.set(...p); cena.add(o); return o; };
  poe(T.Mesh, new T.SphereGeometry(60, 32, 24), new T.ShaderMaterial({ uniforms: com(0), side: T.BackSide, depthWrite: false, vertexShader: simples,
    fragmentShader: comum + `varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){float y=normalize(vP).y;vec3 c=vec3(.0062,.0048,.0135)+uCeu*exp(-abs(y+.02)*(y>-.02?5.:12.))*.34;gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)*.003,1.);}` }), 0);
  const agua = new T.CircleGeometry(20, 96); agua.rotateX(-Math.PI / 2);
  poe(T.Mesh, agua, new T.ShaderMaterial({ uniforms: com(0), transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: simples,
    fragmentShader: comum + `varying vec3 vP;void main(){float r=length(vP.xz-vec2(0.,.6)),o=sin(r*6.-uT*1.1+sin(atan(vP.z,vP.x)*3.)*.5);
 float x=r-(5.6-uPulso*3.6),onda=exp(-x*x*16.)*step(uPulso,1.6)*.5;                       // ondas que correm para a loja
 vec3 c=uFio*(exp(-r*.7)*(.014+.01*o)*smoothstep(0.,.4,uCresce)+onda)+uCeu*.10*exp(-r*.28)*(.6+.4*o);
 c+=vec3(1.,.5,.18)*.34*uCheio*exp(-pow((vP.x+.4)*.55,2.)-max(vP.z-1.,0.)*.75)*step(1.,vP.z)*(.8+.2*o);gl_FragColor=vec4(c,1.);}` }), 3);
  const jan = new T.PlaneGeometry(2.3, 1.45), por = new T.PlaneGeometry(.8, 2.05), let_ = new T.PlaneGeometry(4.3, .94);
  for (const m of [1, 0]) {
    const o = m ? 1 : 4;
    poe(T.Mesh, jan, mVitrine(m, false), o, [-.7, 1.325, .96]); poe(T.Mesh, por, mVitrine(m, true), o, [1.22, 1.025, .96]);
    poe(T.Points, gPet, mPet(m), o); poe(T.Mesh, gFios, mFios(m), o + 1); poe(T.Mesh, let_, mLetreiro(m), o + 1, [0, 3.48, 1.05]);
  }
  poe(T.Points, gVoo, mVoo, 7);

  const composer = new T.EffectComposer(render); composer.addPass(new T.RenderPass(cena, camera));
  composer.addPass(new T.UnrealBloomPass(new T.Vector2(256, 256), .3, .55, .82)); composer.addPass(new T.OutputPass());

  let px = Math.min(devicePixelRatio, pequeno ? 1.75 : 1.5), dist = 12, emPe = false;
  function ajusta() {
    const w = tela.clientWidth, h = tela.clientHeight; if (!w || !h) return;
    camera.aspect = w / h; emPe = camera.aspect < .85; camera.updateProjectionMatrix();
    const m = Math.tan(camera.fov * Math.PI / 360); dist = Math.max((emPe ? 3.55 : 3.7) / m, (emPe ? 3.05 : 4.3) / (m * camera.aspect));
    render.setPixelRatio(px); render.setSize(w, h, false); composer.setPixelRatio(px); composer.setSize(w, h);
    U.uPx.value = px; U.uTela.value.set(w * px, h * px); desenhar(0);
  }

  /* ---------- toque: arrastar gira, tocar envia um pedido ---------- */
  let giro = 0, giroAlvo = 0, inicio = null;
  tela.addEventListener('pointerdown', e => { inicio = { x: e.clientX, y: e.clientY, g: giroAlvo }; });
  addEventListener('pointermove', e => { if (inicio) giroAlvo = Math.max(-.75, Math.min(.75, inicio.g - (e.clientX - inicio.x) / innerWidth * 1.8)); }, { passive: true });
  tela.addEventListener('pointerup', e => { if (inicio && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < 9) aoTocar(); });
  addEventListener('pointerup', () => { inicio = null; }); addEventListener('pointercancel', () => { inicio = null; });

  /* ---------- laço ---------- */
  let alvo = calmo ? 1 : 0, prog = alvo, ligada = false, quadro = 0, antes = 0, n = 0, soma = 0, ocioso = 0;
  const tomAlvo = new T.Color('#6a45ff');
  function desenhar(dt) {
    U.uT.value += dt; U.uPulso.value += dt; prog += (alvo - prog) * (dt ? 1 - Math.exp(-dt * 5) : calmo ? 1 : 0);
    U.uCresce.value = Math.min(1, prog / .72); U.uCheio.value = Math.max(0, Math.min(1, (prog - .5) / .2));
    U.uTom.value.lerp(tomAlvo, dt ? 1 - Math.exp(-dt * 4) : 1); giro += (giroAlvo - giro) * (dt ? 1 - Math.exp(-dt * 7) : 1);
    const s = prog * prog * (3 - 2 * prog), yaw = -.72 + s * .9 + giro + Math.sin(U.uT.value * .2) * .04, d = dist * (1.22 - .22 * s), alt = .32 - .2 * s; // a câmera contorna a loja com a rolagem
    camera.position.set(Math.sin(yaw) * d * Math.cos(alt), 1.5 + Math.sin(alt) * d, Math.cos(yaw) * d * Math.cos(alt)); camera.lookAt(0, emPe ? 1.75 : 2.35, .3);
    composer.render();
  }
  function passo(agora) {
    quadro = requestAnimationFrame(passo); const bruto = Math.max(0, (agora - antes) / 1000); antes = agora; const dt = Math.min(bruto, .06);
    ocioso += dt; if (prog > .9 && ocioso > 6) { ocioso = 0; U.uPulso.value = 0; }
    if (bruto < .5) { soma += bruto; if (++n === 50) { if (soma / 50 > .026 && px > .85) { px = Math.max(.85, px * .82); ajusta(); } n = soma = 0; } }
    desenhar(dt);
  }
  new ResizeObserver(ajusta).observe(tela);
  if (document.fonts) document.fonts.load('800 100px Archivo').then(() => { pintar(nomeAtual || 'Sua loja'); if (calmo) desenhar(0); }).catch(() => {});
  ajusta();

  return {
    progresso(p) { alvo = p; if (calmo) desenhar(0); },
    pedido() { ocioso = 0; P.value = Math.min(18, P.value + 1); U.uPulso.value = calmo ? 9 : 0; if (calmo) desenhar(0); },
    identidade(nome, ramo) { pintar(nome); tomAlvo.set(TOLDOS[ramo] || '#6a45ff'); if (calmo || !ligada) desenhar(0); },
    ativa(sim) { if (sim === ligada) return; ligada = sim; cancelAnimationFrame(quadro); if (sim && !calmo) { antes = performance.now(); quadro = requestAnimationFrame(passo); } else if (sim) desenhar(0); }
  };
}
