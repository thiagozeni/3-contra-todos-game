/* Hotsite do 3 Contra Todos: idioma, estado do lançamento, a partida (a barra do Wand) e os vídeos.
   Sem dependência, sem rede externa, sem cookie. */
(() => {
  const q = new URLSearchParams(location.search), raiz = document.documentElement, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)'), largo = matchMedia('(min-width: 900px)'), estreito = matchMedia('(max-width: 699px)');
  raiz.classList.add('js');
  if (q.get('estado') === 'ja') raiz.dataset.estado = 'ja';
  if (q.get('estado') === 'breve') raiz.dataset.estado = 'breve';
  const ja = raiz.dataset.estado === 'ja';

  // ---------- idioma ----------
  const LINGUAS = ['pt', 'en', 'es'];
  const doNavegador = () => { for (const l of navigator.languages ?? [navigator.language]) { const c = l.slice(0, 2).toLowerCase(); if (LINGUAS.includes(c)) return c; } return 'pt'; };
  let lingua = LINGUAS.includes((q.get('lang') ?? '').slice(0, 2)) ? q.get('lang').slice(0, 2) : doNavegador();
  const tr = (k, v = {}) => window.TEXTOS[k][LINGUAS.indexOf(lingua)].replace(/\{(\w+)\}/g, (_, n) => v[n]);

  // ---------- o aparelho e as lojas (só importa com data-estado="ja") ----------
  const ua = navigator.userAgent, ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const aparelho = /iPhone|iPod/.test(ua) ? 'iphone' : ipad ? 'ipad' : /Android/.test(ua) ? 'android' : '';
  const loja = ja && aparelho ? raiz.dataset[aparelho === 'android' ? 'play' : 'appstore'] : '';
  if (loja) raiz.classList.add('com-loja');
  $$('.acao, .acao-topo').forEach((a) => { a.href = loja || raiz.dataset.jogo; });
  $$('.navegador').forEach((a) => { a.href = raiz.dataset.jogo; });
  $$('[data-loja]').forEach((a) => { a.href = raiz.dataset[a.dataset.loja]; });
  $('.preco').textContent = raiz.dataset.preco;

  // ---------- a partida: rolar vale até 60%, folgado vale 8%, chefe (três socos) vale 12% ----------
  const barra = $('#aquece'), num = $('#num'), rot = $('#rot'), mais = $('#mais'), voz = $('#voz'), fecho = $('#fecho');
  const folgados = $$('.luta'), chefes = $$('.chefe'), alvos = [...folgados, ...chefes], naTela = new Set();
  let bonus = 0, rolado = 0, louco = false, filmando = false;
  const de_pe = (lista) => lista.filter((l) => !l.classList.contains('foi')).length;
  const placares = () => $$('[data-conta]').forEach((p) => {
    const n = de_pe(p.dataset.conta === 'folgados' ? folgados : alvos);
    p.innerHTML = louco || !n ? tr('limpa') : n === 1 ? tr('falta1') : tr('faltam', { n });
  });
  const hud = $('#hud'), hero = $('.hero');
  const pinta = () => {
    hud.classList.toggle('chapado', hero.getBoundingClientRect().bottom <= hud.offsetHeight);
    const parado = !louco && (naTela.size > 0 || filmando);
    if (!parado) { const fim = fecho.offsetTop + fecho.offsetHeight - innerHeight; rolado = Math.max(rolado, Math.min(1, Math.max(0, scrollY / Math.max(1, fim))) * 60); }
    const v = louco ? 100 : Math.min(100, Math.round(rolado + bonus));
    barra.style.setProperty('--v', v / 100); num.textContent = v + '%'; barra.setAttribute('aria-valuenow', v);
    document.body.classList.toggle('interrompido', parado);
    if (v >= 100 && !louco) { louco = true; document.body.classList.add('louco'); document.body.classList.remove('interrompido'); voz.textContent = tr('louco'); placares(); }
    rot.textContent = tr(louco ? 'louco' : filmando ? 'pausa' : parado ? 'interrompido' : 'aquecimento');
    barra.setAttribute('aria-valuetext', `${v}%. ${rot.textContent}`);
  };
  let pedido = 0; const depois = () => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; pinta(); }); };
  addEventListener('scroll', depois, { passive: true }); addEventListener('resize', depois);

  // folgado de pé na tela interrompe o aquecimento, como no jogo (no chefe, vale o cartaz dele)
  const vigia = (e) => (e.classList.contains('chefe') ? e.querySelector('.arte') : e);
  const olho = new IntersectionObserver((es) => { for (const e of es) { if (e.isIntersecting && !e.target.closest('.foi')) naTela.add(e.target); else naTela.delete(e.target); } pinta(); }, { threshold: .55 });
  alvos.forEach((l) => olho.observe(vigia(l)));

  const reanima = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  const ganha = (n) => { bonus += n; mais.textContent = '+' + n; reanima(mais, 'sobe'); };
  const treme = (ms) => { if (navigator.vibrate && !calmo.matches && navigator.userActivation?.isActive) navigator.vibrate(ms); };
  const derruba = (l, pts) => {
    l.classList.add('foi'); naTela.delete(vigia(l)); ganha(pts); l.querySelector('.soco').setAttribute('aria-disabled', 'true'); pinta(); placares();
    const nome = l.querySelector('h3').textContent.replace(/\s+/g, ' ').trim();
    voz.textContent = tr('disse_foi', { nome, v: num.textContent.slice(0, -1) }) + (louco ? ' ' + tr('louco') : ''); colaGraus();
  };
  const bate = (l) => {
    if (l.classList.contains('foi')) return;
    if (l.classList.contains('luta')) { derruba(l, 8); treme(18); return; }
    const socos = (+l.dataset.socos || 0) + 1; l.dataset.socos = socos; reanima(l, 'levou'); treme(socos < 3 ? 18 : 40);
    l.querySelectorAll('.pips i').forEach((p, i) => p.classList.toggle('cheio', i < socos));
    if (socos >= 3) derruba(l, 12); else voz.textContent = tr('disse_soco', { n: socos, nome: l.querySelector('h3').textContent.replace(/\s+/g, ' ').trim() });
  };
  alvos.forEach((l) => l.querySelector('.soco').addEventListener('click', (ev) => {
    bate(l);
    // no teclado, o foco segue para o próximo folgado de pé (o botão do que caiu some da vista)
    if (ev.detail === 0 && l.classList.contains('foi')) { const lista = l.classList.contains('luta') ? folgados : chefes; lista.slice(lista.indexOf(l) + 1).concat(lista).find((o) => !o.classList.contains('foi'))?.querySelector('.soco').focus(); }
  }));

  // ---------- vídeos: carregam perto da tela, param fora dela e somem sem deixar rastro se o arquivo faltar ----------
  const trailer = $('#trailer'), tocar = $('.tocar');
  const caminho = (v) => (v.dataset.srcM && !largo.matches ? v.dataset.srcM : v.dataset.src);
  const carrega = (v) => {
    if (v.getAttribute('src') || v.dataset.falta) return !v.dataset.falta;
    // o cartaz filmado traz letreiro: só toca o do idioma, e só quando o pôster dele existe
    if (v.closest('.chefe') && !v.closest('.chefe').classList.contains('com-cartaz')) return false;
    v.src = caminho(v); return true;
  };
  $$('video').forEach((v) => {
    v.muted = true;
    v.addEventListener('error', () => { if (!v.getAttribute('src')) return; v.dataset.falta = '1'; v.removeAttribute('src'); v.classList.remove('rodando'); if (v.closest('#trailer')) trailer.classList.add('sem-filme'); });
    v.addEventListener('playing', () => v.classList.add('rodando'));
  });
  const passa = (v) => v.play()?.catch(() => {});
  const perto = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { const v = e.target; v.dataset.perto = '1'; /* o trailer não se mexe sozinho: procurar o arquivo vale mesmo com menos movimento */ if ((!calmo.matches || v.closest('#trailer')) && carrega(v) && v.closest('#trailer') && v.paused) { v.preload = 'metadata'; v.load(); } } }, { rootMargin: '300px 0px' });
  const visivel = new IntersectionObserver((es) => {
    for (const { target: v, isIntersecting } of es) {
      v.dataset.visivel = isIntersecting ? '1' : '';
      if (!isIntersecting) v.pause();
      // os heróis só se mexem no toque; o trailer, no botão; e quem pediu menos movimento fica com a foto
      else if (!calmo.matches && !v.closest('#trailer') && !v.closest('.heroi') && carrega(v)) passa(v);
    }
  }, { threshold: .15 });
  $$('video').forEach((v) => { perto.observe(v); visivel.observe(v); });

  const vt = trailer.querySelector('video');
  tocar.addEventListener('click', () => { if (!carrega(vt)) return; vt.muted = false; vt.loop = false; vt.controls = true; vt.removeAttribute('aria-hidden'); vt.tabIndex = 0; trailer.classList.add('tocando'); passa(vt); vt.focus({ preventScroll: true }); });
  vt.addEventListener('play', () => { filmando = true; pinta(); });
  for (const e of ['pause', 'ended', 'error']) vt.addEventListener(e, () => { filmando = false; pinta(); });

  $$('.heroi').forEach((h) => h.querySelector('.golpe').addEventListener('click', () => {
    reanima(h, 'bateu'); treme(18); voz.textContent = h.querySelector('.brado').textContent;
    const v = h.querySelector('video'); if (v && carrega(v)) { v.muted = false; v.loop = false; v.currentTime = 0; v.play()?.catch(() => { v.muted = true; passa(v); }); }
  }));

  // ---------- o que é filmado em cada idioma: cartaz dos chefes e trailer ----------
  const zera = (v, caminhoNovo) => { v.pause(); v.removeAttribute('src'); delete v.dataset.falta; v.load(); v.classList.remove('rodando'); v.dataset.src = caminhoNovo; };
  /** Troca a imagem e avisa se o arquivo existe. A imagem é preguiçosa: a resposta chega quando ela se aproxima da tela. */
  const tenta = (img, src, achou, faltou) => {
    img.onload = () => { if (img.getAttribute('src') === src) achou(); };
    img.onerror = () => { if (img.getAttribute('src') === src) faltou(); };
    img.setAttribute('src', src);
    if (img.complete && img.naturalWidth) achou();
  };
  // enquanto faltar o cartaz do idioma, fica a foto sem letreiro com o texto vivo por cima
  const cartazDoIdioma = (li) => {
    const k = li.dataset.k, img = li.querySelector('.filme img'), v = li.querySelector('video');
    const meu = `img/chefe-${k}-${lingua}.jpg`, limpo = `img/chefe-${k}.jpg`;
    zera(v, `video/chefe-${k}-${lingua}.mp4`);
    li.classList.toggle('com-cartaz', lingua === 'pt');
    v.poster = lingua === 'pt' ? meu : limpo;
    tenta(img, meu,
      () => { li.classList.add('com-cartaz'); v.poster = meu; if (v.dataset.visivel && !calmo.matches && carrega(v)) passa(v); },
      () => { li.classList.remove('com-cartaz'); v.poster = limpo; img.setAttribute('src', limpo); });
  };
  const trailerDoIdioma = () => {
    const poster = `img/trailer-${lingua}.jpg`;
    zera(vt, `video/trailer-${lingua}.mp4`);
    vt.controls = false; vt.tabIndex = -1; vt.setAttribute('aria-hidden', 'true'); vt.muted = true;
    trailer.classList.remove('tocando', 'sem-filme', 'com-poster'); filmando = false;
    tenta($('.capa-poster'), poster, () => { trailer.classList.add('com-poster'); vt.poster = poster; }, () => trailer.classList.remove('com-poster'));
    if (vt.dataset.perto && carrega(vt)) { vt.preload = 'metadata'; vt.load(); }
  };

  // ---------- Sem massagem: a faixa é o placar da visita. Cada folgado que foi pra casa vale um grau; o oitavo faz a coral ----------
  const cinto = $('.cinto'), tarjaF = $('.tarja-f'), dito = $('#dito'), massagem = $('#massagem'), CORAL = 8, NOMES = { werdum: 'Werdum', dida: 'Dida', thor: 'Thor' };
  let colados = 0, chegou = false, relogio = 0, festejou = false, panoAgora = 'werdum';
  const parte = (k, n) => tr(k).split('|')[n];
  /** n = folgados que já foram: 0 é a preta lisa, 1 a 6 são graus, 7 ainda é o sexto ("falta um"), 8 ou mais é a coral. */
  const escreveFaixa = (n) => {
    const coral = n >= CORAL, g = coral ? 7 : Math.min(6, n), antes = dito.textContent;
    dito.textContent = parte('ditos', g); if (antes !== dito.textContent) reanima(dito, 'muda');
    $('#grau').textContent = parte('graus', g);
    $('#falta').textContent = coral ? '' : n === 0 ? tr('faixa_lisa') : n === CORAL - 1 ? tr('faixa_falta1') : tr('faixa_faltam', { m: CORAL - n });
    cinto.classList.toggle('coral', coral); cinto.classList.toggle('falta-um', n === CORAL - 1);
  };
  const festa = () => {
    if (festejou) return;
    festejou = true; ganha(10); pinta(); voz.textContent = parte('ditos', 7); treme(40);
    if (calmo.matches) return;
    const cores = ['#ffc61a', '#e8321c', '#fff3d6', '#262b5c'], papel = document.createElement('div');
    papel.className = 'papelada'; papel.style.top = cinto.offsetTop + 'px';
    for (let i = 0; i < 26; i++) { const c = document.createElement('i'); c.style.cssText = `left:${8 + (i * 37) % 84}%;background:${cores[i % 4]};--dx:${((i * 53) % 160) - 80}px;--dy:${-60 - ((i * 71) % 120)}px;animation-delay:${(i % 5) * 30}ms`; papel.append(c); }
    massagem.querySelector('.ringue').append(papel);
  };
  const colaGraus = () => {
    if (!chegou || relogio) return;
    const n = alvos.length - de_pe(alvos);
    if (calmo.matches) colados = n; else if (colados < n) colados++;
    while (tarjaF.children.length < Math.min(6, colados)) { const u = document.createElement('u'); if (!calmo.matches) u.className = 'nova'; tarjaF.append(u); }
    escreveFaixa(colados); if (colados >= CORAL) festa();
    if (colados < n) relogio = setTimeout(() => { relogio = 0; colaGraus(); }, 120);
  };
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { chegou = true; o.disconnect(); colaGraus(); } }, { threshold: .3 }).observe(cinto);
  const altFaixa = () => { massagem.querySelector('.filme img').alt = tr('alt_faixa', { quem: NOMES[panoAgora] }); };
  const veste = (h) => {
    if (h === panoAgora) return;
    panoAgora = h; cinto.dataset.h = h; $$('[data-pano]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pano === h));
    const caixa = massagem.querySelector('.filme'), v = caixa.querySelector('video');
    caixa.querySelector('img').src = v.poster = `img/faixa-${h}.jpg`; zera(v, `video/faixa-${h}.mp4`); altFaixa(); treme(18);
    if (!calmo.matches) { reanima(caixa, 'troca'); if (v.dataset.visivel && carrega(v)) passa(v); }
  };
  $$('[data-pano]').forEach((b) => b.addEventListener('click', () => veste(b.dataset.pano)));

  // ---------- aplica o idioma na página ----------
  const aplica = () => {
    raiz.lang = lingua === 'pt' ? 'pt-BR' : lingua;
    $$('[data-t]').forEach((e) => { e.innerHTML = tr(e.dataset.t); });
    $$('[data-ta]').forEach((e) => e.dataset.ta.split('|').forEach((par) => { const [a, k] = par.split(':'); e.setAttribute(a, tr(k)); }));
    if (loja) $$('.acao span').forEach((s) => { s.textContent = tr('baixar_' + aparelho); });
    document.title = tr('titulo');
    const url = 'https://3contratodos.com/' + (lingua === 'pt' ? '' : `?lang=${lingua}`);
    $('link[rel=canonical]').href = url;
    for (const [s, k] of [['meta[name=description]', 'descricao'], ['meta[property="og:title"]', 'titulo'], ['meta[property="og:description"]', 'descricao'], ['meta[name="twitter:title"]', 'titulo'], ['meta[name="twitter:description"]', 'descricao']]) $(s).content = tr(k);
    chefes.forEach(cartazDoIdioma); trailerDoIdioma();
    $$('.linguas a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.lang === lingua));
    placares(); escreveFaixa(colados); altFaixa(); pinta();
  };
  $$('.linguas a').forEach((a) => a.addEventListener('click', (ev) => {
    ev.preventDefault(); lingua = a.dataset.lang; const u = new URL(location.href); u.searchParams.set('lang', lingua); history.replaceState(null, '', u); aplica();
  }));

  // o pôster do herói da capa muda com a largura
  const vh = $('.cena video'); if (largo.matches) vh.poster = vh.dataset.poster;

  aplica();
  // para conferir estados sem rolar: ?foram=3 já manda três pra casa
  const n = +q.get('foram') || 0; for (let i = 0; i < n && i < alvos.length; i++) do bate(alvos[i]); while (!alvos[i].classList.contains('foi'));
  (document.fonts?.ready ?? Promise.resolve()).then(() => { pinta(); raiz.dataset.pronto = '1'; });
})();
