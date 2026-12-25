// Botões líquidos. Ao tocar, o líquido nasce no ponto do dedo, cresce em bolhas que se
// fundem e enche o botão; ao soltar a escolha, ele escorre. Tudo sai de um único shader.
//
// Como as bolhas se fundem: cada forma é uma função de distância (negativa dentro, positiva
// fora). `une` mistura duas distâncias com uma curva em vez de pegar a menor, e é essa curva
// que cria a ponte de líquido entre uma bolha e outra.
//
// Sem WebGL, o CSS faz um preenchimento circular simples com as mesmas variáveis.
(function () {
  'use strict';

  var grupo = document.getElementById('liquidos');
  var mensagem = document.getElementById('toque-mensagem');
  if (!grupo || !mensagem) return;
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ENCHE = .85, ESCORRE = .7; // segundos

  var botoes = Array.prototype.map.call(grupo.querySelectorAll('.liquido'), function (el) {
    var h = parseInt(getComputedStyle(el).getPropertyValue('--cor').trim().slice(1), 16);
    return { el: el, cor: [(h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255],
      caixa: { x: 0, y: 0, l: 1, a: 1 }, ox: 0, oy: 0, enche: 0, topo: 0, toque: 99, cheio: false, sobre: false };
  });
  var escolhido = null;

  /* ---------- shader ---------- */
  var FRAG = [
    'precision highp float;',
    '#define N 4',
    'uniform vec2 uTela;uniform float uPx,uT;uniform vec4 uCaixa[N],uEstado[N];uniform vec3 uCor[N];uniform float uToque[N];',
    'float acaso(float n){return fract(sin(n*91.345)*47453.5453);}',
    'float une(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}',
    'float caixa(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}',
    // estado: origem x, origem y, raio do derrame, altura que já escorreu
    'float liquido(vec2 p,vec4 e,vec4 c,float s){',
    '  vec2 q=p-e.xy;float a=atan(q.y,q.x);',
    '  float d=length(q)-e.z*(1.+.05*sin(a*5.+uT*3.+s)+.035*sin(a*9.-uT*4.));',
    '  for(int j=0;j<9;j++){float f=float(j)+s*9.,h=acaso(f+1.),g=6.283*(float(j)+h*.8)/9.;',
    '    vec2 o=vec2(cos(g),sin(g)*.7)*e.z*(1.02+.42*acaso(f+5.));',
    '    d=une(d,length(q-o)-min(e.z*.5,8.+15.*acaso(f+9.)),22.);}',
    '  float onda=4.5*sin(p.x*.035+uT*5.+s)+3.*sin(p.x*.062-uT*3.7);',
    '  d=max(d,c.y-c.w-8.+e.w-p.y+onda*smoothstep(0.,14.,e.w));',
    '  return max(d,caixa(p-c.xy,c.zw,19.));}',
    'void main(){vec2 p=vec2(gl_FragCoord.x,uTela.y-gl_FragCoord.y)/uPx;vec4 sai=vec4(0.);',
    '  for(int i=0;i<N;i++){vec4 c=uCaixa[i],e=uEstado[i];float s=float(i)*2.7;',
    '    if(e.z>.5&&abs(p.x-c.x)<c.z+2.&&abs(p.y-c.y)<c.w+2.){float d=liquido(p,e,c,s);',
    '      if(d<1.){vec2 g=vec2(liquido(p+vec2(1.5,0.),e,c,s)-d,liquido(p+vec2(0.,1.5),e,c,s)-d)/1.5;',
    '        float alt=clamp(-d/13.,0.,1.);vec3 n=normalize(vec3(g*(1.-alt)*1.5,.35+alt));', // relevo: a borda faz volume
    '        vec3 l=normalize(vec3(-.45,-.8,.6));float dif=max(dot(n,l),0.),esp=pow(max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.),26.);',
    '        vec3 k=uCor[i]*(.78+.34*dif)+esp*.55*(1.-alt);',
    '        for(int b=0;b<8;b++){float f=float(b)+s*8.,r=1.8+4.5*acaso(f+2.),v=fract(uT*(.16+.2*acaso(f+3.))+acaso(f+4.));', // bolhas de ar subindo
    '          vec2 o=vec2(c.x+(acaso(f+6.)*2.-1.)*c.z*.92+sin(uT*2.+f)*3.,c.y+c.w-v*c.w*2.);float w=length(p-o);',
    '          float aro=smoothstep(1.4,0.,abs(w-r))+.25*smoothstep(r,r-1.5,w)+1.2*smoothstep(1.6,0.,length(p-o+vec2(r*.35)));k+=aro*.24*sin(v*3.14159)*smoothstep(0.,8.,-d);}',
    '        float m=smoothstep(.7,-.7,d);sai=mix(sai,vec4(k,1.),m);}}',
    '    float t=uToque[i];if(t<1.1)for(int j=0;j<9;j++){float f=float(j)+s*3.,g=-3.14159*(.08+.84*acaso(f+1.)),v=150.+210.*acaso(f+2.);', // respingos
    '      vec2 o=e.xy+vec2(cos(g),sin(g))*v*t+vec2(0.,520.*t*t);float w=length(p-o)-(3.+5.*acaso(f+3.))*(1.-t/1.1);',
    '      float m=smoothstep(.8,-.8,w);vec3 k=uCor[i]*1.02+.4*smoothstep(2.2,0.,length(p-o+1.6));sai=mix(sai,vec4(k,1.),m);}',
    '  }gl_FragColor=vec4(sai.rgb*sai.a,sai.a);}'
  ].join('\n');

  var tela = document.createElement('canvas'), gl = null, u = {}, px = 1;
  function montar() {
    gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return false;
    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (par) {
      var s = gl.createShader(par[0]); gl.shaderSource(s, par[1]); gl.compileShader(s); gl.attachShader(prog, s);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
    ['uTela', 'uPx', 'uT', 'uCaixa', 'uEstado', 'uCor', 'uToque'].forEach(function (n) { u[n] = gl.getUniformLocation(prog, n); });
    gl.uniform3fv(u.uCor, [].concat.apply([], botoes.map(function (b) { return b.cor; })));
    return true;
  }
  if (!calmo) {
    grupo.insertBefore(tela, grupo.firstChild);
    if (montar()) grupo.classList.add('com-liquido'); else { tela.remove(); gl = null; }
    tela.addEventListener('webglcontextlost', function () { grupo.classList.remove('com-liquido'); gl = null; });
  }

  function medir() {
    var o = tela.isConnected ? tela.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
    botoes.forEach(function (b) {
      var r = b.el.getBoundingClientRect();
      b.caixa = { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, l: r.width / 2, a: r.height / 2 };
    });
    if (!gl) return;
    px = Math.min(devicePixelRatio || 1, 2);
    tela.width = Math.round(o.width * px); tela.height = Math.round(o.height * px);
    gl.viewport(0, 0, tela.width, tela.height);
  }

  /* ---------- estado de cada botão ---------- */
  function encher(b, x, y) { // x e y: de 0 a 1 dentro do botão
    if (b.cheio) return;
    b.cheio = true;
    b.ox = x * b.caixa.l * 2; b.oy = y * b.caixa.a * 2;
    b.enche = calmo ? 1 : 0; b.topo = 0;
    ligar();
  }
  function esvaziar(b) {
    if (!b.cheio || b === escolhido || b.sobre) return;
    b.cheio = false;
    if (calmo) { b.enche = 0; pintar(b); return; }
    ligar();
  }
  function pintar(b) {
    var alcance = Math.hypot(Math.max(b.ox, b.caixa.l * 2 - b.ox), Math.max(b.oy, b.caixa.a * 2 - b.oy)) * 1.12;
    b.raio = b.enche * b.enche * (3 - 2 * b.enche) * alcance;
    var s = b.el.style;
    s.setProperty('--ox', b.ox + 'px'); s.setProperty('--oy', b.oy + 'px'); s.setProperty('--r', b.raio + 'px');
    s.setProperty('--topo', (b.topo * 100).toFixed(1) + '%');
    b.el.classList.toggle('escorre', b.topo > 0);
  }
  function escolher(b, x, y) {
    var antes = escolhido;
    escolhido = b;
    b.toque = 0;
    encher(b, x, y);
    ligar();
    if (antes === b) return;
    botoes.forEach(function (o) { o.el.setAttribute('aria-pressed', String(o === b)); });
    if (antes) esvaziar(antes);
    mensagem.textContent = b.el.dataset.mensagem;
    mensagem.classList.remove('nova'); void mensagem.offsetWidth; mensagem.classList.add('nova');
  }

  /* ---------- laço: só roda com a seção à vista ---------- */
  var quadro = 0, antes = 0, tempo = 0, naTela = false;
  function passo(agora) {
    var dt = Math.min(.05, Math.max(0, (agora - antes) / 1000)); antes = agora; tempo += dt;
    var vivo = false;
    botoes.forEach(function (b) {
      b.toque += dt;
      if (b.cheio) { b.enche = Math.min(1, b.enche + dt / ENCHE); b.topo = Math.max(0, b.topo - dt / ESCORRE); }
      else if (b.enche > 0) { b.topo += dt / ESCORRE; if (b.topo >= 1) { b.enche = 0; b.topo = 0; } }
      pintar(b);
      if (b.enche > 0 || b.toque < 1.2) vivo = true;
    });
    if (gl) {
      var cx = [], es = [], tq = [];
      botoes.forEach(function (b) {
        var c = b.caixa;
        cx.push(c.x, c.y, c.l, c.a); tq.push(b.toque);
        es.push(c.x - c.l + b.ox, c.y - c.a + b.oy, b.raio, b.topo * (c.a * 2 + 16));
      });
      gl.uniform2f(u.uTela, tela.width, tela.height); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uT, tempo);
      gl.uniform4fv(u.uCaixa, cx); gl.uniform4fv(u.uEstado, es); gl.uniform1fv(u.uToque, tq);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    quadro = vivo && naTela ? requestAnimationFrame(passo) : 0;
  }
  function ligar() {
    if (calmo) { botoes.forEach(pintar); return; }
    if (!quadro && naTela) { antes = performance.now(); quadro = requestAnimationFrame(passo); }
  }

  botoes.forEach(function (b) {
    function dentro(e) { var r = b.el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
    b.el.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; b.sobre = true; var p = dentro(e); encher(b, p[0], p[1]); });
    b.el.addEventListener('pointerleave', function () { b.sobre = false; esvaziar(b); });
    b.el.addEventListener('click', function (e) { var p = e.detail ? dentro(e) : [.5, .5]; escolher(b, p[0], p[1]); }); // detail 0: veio do teclado
  });

  new ResizeObserver(medir).observe(grupo);
  medir();
  var estreou = false;
  new IntersectionObserver(function (e) {
    naTela = e[0].isIntersecting;
    if (!naTela) return;
    medir(); ligar();
    if (!estreou && !escolhido) { estreou = true; setTimeout(function () { if (!escolhido) escolher(botoes[0], .2, .6); }, 500); } // mostra o efeito uma vez
  }, { threshold: .35 }).observe(grupo);
})();
