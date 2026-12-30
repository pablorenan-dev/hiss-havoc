// Interface em HTML por cima do jogo: título, calibração de brilho, HUD mínimo, inventário com prévia 3D,
// leitor de documentos, pausa, configurações, morte e fim.
import * as THREE from 'three';
import { ITEMS, itemModel } from '../game/items.js';
import { DOCS } from '../game/docs.js';
import { QUALITY } from '../engine/renderer.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

export class UI {
  constructor(G) {
    this.G = G;
    this.root = document.getElementById('ui');
    this.open = null; // painel que trava o jogo
    this.buildHUD();
    this.buildPreview();
  }

  layer(cls, interactive = false) {
    const l = h('div', 'layer ' + cls + (interactive ? ' interactive' : ''));
    this.root.appendChild(l);
    return l;
  }

  // ---------- HUD ----------
  buildHUD() {
    const hud = this.hud = this.layer('hud');
    this.promptEl = h('div', 'prompt', 'E');
    this.reticle = h('div', 'reticle');
    this.ammoEl = h('div', 'ammo');
    const cyl = h('div', 'cyl');
    this.chambers = [];
    for (let i = 0; i < 6; i++) {
      const c = h('i');
      const a = -Math.PI / 2 + i / 6 * Math.PI * 2;
      c.style.left = (27 + Math.cos(a) * 18 - 6.5) + 'px';
      c.style.top = (27 + Math.sin(a) * 18 - 6.5) + 'px';
      cyl.appendChild(c); this.chambers.push(c);
    }
    this.reserveEl = h('b', '', '0');
    this.ammoEl.append(cyl, this.reserveEl);
    this.pickupEl = h('div', 'pickup');
    this.areaEl = h('div', 'area');
    this.savedEl = h('div', 'saved', '<i></i>salvo');
    this.fpsEl = h('div', 'fps hidden');
    hud.append(this.promptEl, this.reticle, this.ammoEl, this.pickupEl, this.areaEl, this.savedEl, this.fpsEl);
  }

  setPrompt(on) { this.promptEl.classList.toggle('on', !!on); }

  setAim(aim, focus) {
    this.reticle.style.opacity = aim > 0.6 ? 1 : 0;
    this.reticle.style.setProperty('--r', (14 + (1 - focus) * 46) + 'px');
  }

  setAmmo(loaded, reserve, show) {
    this.chambers.forEach((c, i) => c.classList.toggle('full', i < loaded));
    this.reserveEl.textContent = reserve;
    this.ammoEl.style.opacity = show ? 1 : 0;
  }

  pickup(text) {
    this.pickupEl.textContent = text;
    this.pickupEl.style.opacity = 1;
    clearTimeout(this._pt);
    this._pt = setTimeout(() => { this.pickupEl.style.opacity = 0; }, 2600);
  }

  area(title, sub) {
    this.areaEl.innerHTML = `<div>${title}</div>${sub ? `<span>${sub}</span>` : ''}`;
    this.areaEl.style.opacity = 1;
    clearTimeout(this._at);
    this._at = setTimeout(() => { this.areaEl.style.opacity = 0; }, 4200);
  }

  saved() {
    this.savedEl.style.opacity = 1;
    clearTimeout(this._st);
    this._st = setTimeout(() => { this.savedEl.style.opacity = 0; }, 2600);
  }

  hudVisible(v) { this.hud.style.display = v ? '' : 'none'; }

  // ---------- título ----------
  title(hasSave, cb) {
    const l = this.layer('title', true);
    l.innerHTML = `<h1>Hiss Havoc</h1><h2>A Muda</h2>`;
    const menu = h('div', 'menu');
    const b = (t, f, dis) => { const x = h('button', '', t); x.disabled = !!dis; x.onclick = () => { this.G.audio.start(); f(); }; menu.appendChild(x); return x; };
    b('Continuar', () => cb('continue'), !hasSave);
    b('Novo jogo', () => cb('new'));
    b('Configurações', () => this.settings(() => {}));
    b('Créditos', () => this.credits());
    l.appendChild(menu);
    l.appendChild(h('div', 'version', 'demonstração · versão 2.0.0-slice'));
    this.titleEl = l;
    return l;
  }

  closeTitle() { if (this.titleEl) { this.titleEl.remove(); this.titleEl = null; } }

  // ---------- calibração de brilho ----------
  calibrate(done) {
    const G = this.G;
    const l = this.layer('calib', true);
    const c = h('canvas'); c.width = c.height = 240;
    const x = c.getContext('2d');
    const draw = () => {
      x.fillStyle = '#000'; x.fillRect(0, 0, 240, 240);
      const g = G.settings.gamma;
      const v = (lvl) => Math.round(255 * Math.pow(lvl, 1 / g));
      x.fillStyle = `rgb(${v(0.035)},${v(0.035)},${v(0.035)})`;
      x.beginPath(); x.arc(120, 120, 80, 0, 6.28); x.fill();
      x.fillStyle = `rgb(${v(0.012)},${v(0.012)},${v(0.012)})`;
      x.beginPath(); x.ellipse(120, 120, 22, 60, 0, 0, 6.28); x.fill();
    };
    draw();
    const p = h('p', '', 'Ajuste o brilho até a fenda no meio do círculo mal aparecer.');
    const r = h('input'); r.type = 'range'; r.min = 0.7; r.max = 1.6; r.step = 0.01; r.value = G.settings.gamma;
    r.oninput = () => { G.settings.gamma = +r.value; draw(); };
    const menu = h('div', 'menu');
    const ok = h('button', '', 'Confirmar');
    ok.onclick = () => { G.settings.calibrated = true; G.settings.save(); l.remove(); done(); };
    menu.appendChild(ok);
    l.append(c, p, r, menu);
  }

  // ---------- controles (uma vez, e na pausa) ----------
  controlsHTML() {
    return `<div class="keys">
      <kbd>W A S D</kbd><span>andar</span><kbd>Shift</kbd><span>correr</span><kbd>C</kbd><span>agachar</span>
      <kbd>Q</kbd><span>virar pra trás</span><kbd>botão direito</kbd><span>mirar</span><kbd>botão esquerdo</kbd><span>atirar mirando · facão</span>
      <kbd>R</kbd><span>recarregar</span><kbd>F</kbd><span>lanterna</span><kbd>E</kbd><span>usar · pegar</span>
      <kbd>Tab</kbd><span>inventário</span><kbd>Esc</kbd><span>pausa</span></div>`;
  }

  controls(done) {
    const l = this.layer('panel', true);
    const card = h('div', 'card', `<h3>Controles</h3>${this.controlsHTML()}`);
    const menu = h('div', 'menu');
    const ok = h('button', '', 'Começar');
    ok.onclick = () => { l.remove(); done(); };
    menu.appendChild(ok);
    card.appendChild(menu);
    l.appendChild(card);
  }

  // ---------- pausa ----------
  pause(cb) {
    const l = this.layer('panel', true);
    const card = h('div', 'card', '<h3>Pausa</h3>');
    const menu = h('div', 'menu');
    menu.style.flexDirection = 'column';
    const b = (t, f) => { const x = h('button', '', t); x.onclick = f; menu.appendChild(x); };
    b('Continuar', () => { l.remove(); cb('resume'); });
    b('Configurações', () => this.settings(() => {}));
    b('Controles', () => {
      const k = this.layer('panel', true);
      const c2 = h('div', 'card', `<h3>Controles</h3>${this.controlsHTML()}`);
      const m2 = h('div', 'menu'); const bb = h('button', '', 'Voltar'); bb.onclick = () => k.remove(); m2.appendChild(bb); c2.appendChild(m2); k.appendChild(c2);
    });
    b('Voltar à última vela', () => { l.remove(); cb('reload'); });
    b('Sair para o título', () => { l.remove(); cb('title'); });
    card.appendChild(menu);
    l.appendChild(card);
    this.pauseEl = l;
    return l;
  }

  // ---------- configurações ----------
  settings(done) {
    const G = this.G, S = G.settings;
    const l = this.layer('panel', true);
    const card = h('div', 'card', '<h3>Configurações</h3>');
    const row = (label, el) => { const r = h('div', 'row'); r.append(h('span', '', label), el); card.appendChild(r); };
    const range = (key, min, max, step, apply) => {
      const r = h('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = S[key];
      r.oninput = () => { S[key] = +r.value; if (apply) apply(); S.save(); };
      return r;
    };
    const sel = h('select');
    for (const [k, t] of [['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']]) { const o = h('option', '', t); o.value = k; if (S.quality === k) o.selected = true; sel.appendChild(o); }
    sel.onchange = () => { S.quality = sel.value; S.save(); G.applyQuality && G.applyQuality(); };
    row('Qualidade', sel);
    row('Escala da resolução', range('renderScale', 0.5, 1, 0.05, () => G.R.resize()));
    row('Brilho', range('gamma', 0.7, 1.6, 0.01));
    row('Campo de visão', range('fov', 60, 90, 1));
    row('Sensibilidade do mouse', range('sensitivity', 0.2, 3, 0.05));
    const inv = h('input'); inv.type = 'checkbox'; inv.checked = S.invertY; inv.onchange = () => { S.invertY = inv.checked; S.save(); };
    row('Inverter eixo vertical', inv);
    row('Volume geral', range('volMaster', 0, 1, 0.01, () => G.audio.applyVolumes()));
    row('Efeitos', range('volSfx', 0, 1, 0.01, () => G.audio.applyVolumes()));
    row('Ambiente', range('volAmb', 0, 1, 0.01, () => G.audio.applyVolumes()));
    row('Música', range('volMusic', 0, 1, 0.01, () => G.audio.applyVolumes()));
    const grain = h('input'); grain.type = 'checkbox'; grain.checked = S.grain; grain.onchange = () => { S.grain = grain.checked; S.save(); };
    row('Grão de filme', grain);
    const fps = h('input'); fps.type = 'checkbox'; fps.checked = S.showFps; fps.onchange = () => { S.showFps = fps.checked; S.save(); this.fpsEl.classList.toggle('hidden', !S.showFps); };
    row('Mostrar quadros por segundo', fps);
    const menu = h('div', 'menu');
    const back = h('button', '', 'Voltar');
    back.onclick = () => { l.remove(); done(); };
    menu.appendChild(back);
    card.appendChild(menu);
    l.appendChild(card);
  }

  credits() {
    const l = this.layer('panel', true);
    const card = h('div', 'card', `<h3>Créditos</h3>
      <p>Hiss Havoc: A Muda é uma demonstração feita por Lobo (pablorenan-dev), com o Claude escrevendo código, texturas e som procedural.</p>
      <p>Motor de desenho: three.js (MIT). Fonte: IM Fell English, de Igino Marini (SIL Open Font License).</p>
      <p>Sons gravados: efeitos CC0 e CC-BY do OpenGameArt e do Freesound, os mesmos do Hiss Havoc original; a lista completa com autores está em assets/audio/CREDITOS.txt. Chuva, vento, trovão, sinos, cordas e zumbidos são sintetizados no próprio jogo.</p>
      <p>Texturas, modelos, criaturas e mapa: gerados por código neste repositório.</p>`);
    const menu = h('div', 'menu'); const back = h('button', '', 'Voltar'); back.onclick = () => l.remove(); menu.appendChild(back);
    card.appendChild(menu); l.appendChild(card);
  }

  // ---------- documento ----------
  readDoc(id, done) {
    const d = DOCS[id];
    const l = this.layer('doc', true);
    const p = h('div', 'paper');
    p.innerHTML = `<h5>${d.title}</h5>`;
    p.appendChild(document.createTextNode(d.text));
    l.appendChild(p);
    this.G.audio.play('paper', { vol: 0.6, bus: 'ui', verb: false });
    const close = () => { this.closeDoc = null; l.remove(); removeEventListener('keydown', key); l.onclick = null; this.G.audio.play('paper', { vol: 0.4, bus: 'ui', verb: false }); done && done(); };
    this.closeDoc = close;
    const key = (e) => { if (['Escape', 'KeyE', 'Tab', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); close(); } };
    setTimeout(() => { addEventListener('keydown', key); l.onclick = close; }, 250);
  }

  // ---------- inventário ----------
  buildPreview() {
    const c = this.previewCanvas = h('canvas');
    c.width = 560; c.height = 420;
    this.pr = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true });
    this.pr.outputColorSpace = THREE.SRGBColorSpace;
    this.pr.toneMapping = THREE.ACESFilmicToneMapping;
    this.ps = new THREE.Scene();
    this.pc = new THREE.PerspectiveCamera(30, 4 / 3, 0.01, 10);
    const k = new THREE.DirectionalLight('#ffeedd', 3); k.position.set(1, 2, 2);
    const r = new THREE.DirectionalLight('#6688aa', 1.5); r.position.set(-2, 0.5, -1);
    this.ps.add(k, r, new THREE.AmbientLight('#403830', 1.2));
    this.icons = {};
  }

  icon(id) {
    if (this.icons[id]) return this.icons[id];
    const m = itemModel(id, this.G.mats);
    this.frame(m);
    this.ps.add(m);
    this.pr.setSize(176, 176, false);
    this.pc.aspect = 1; this.pc.updateProjectionMatrix();
    m.rotation.set(0.5, 0.7, 0);
    this.pr.render(this.ps, this.pc);
    this.icons[id] = this.previewCanvas.toDataURL();
    this.ps.remove(m);
    return this.icons[id];
  }

  frame(m) {
    const box = new THREE.Box3().setFromObject(m);
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()).length();
    m.position.sub(c);
    this.pc.position.set(0, s * 0.35, s * 1.9);
    this.pc.lookAt(0, 0, 0);
  }

  inventory(done) {
    const G = this.G, inv = G.inventory;
    const l = this.layer('inv', true);
    const left = h('div'), right = h('div', 'detail');
    l.append(left, right);
    let tab = 'itens', sel = 0, model = null, spin = 0;
    const pulse = h('canvas', 'pulse'); pulse.width = 370; pulse.height = 54;
    const render = () => {
      left.innerHTML = ''; right.innerHTML = '';
      const tabs = h('div', 'tabs');
      for (const [k, t] of [['itens', 'Itens'], ['docs', 'Documentos']]) {
        const b = h('button', tab === k ? 'sel' : '', t);
        b.onclick = () => { tab = k; sel = 0; render(); };
        tabs.appendChild(b);
      }
      left.appendChild(tabs);
      if (tab === 'itens') {
        const list = inv.list();
        const grid = h('div', 'grid');
        for (let i = 0; i < inv.slots; i++) {
          const it = list[i];
          const s = h('div', 'slot' + (i === sel && it ? ' sel' : ''));
          if (it) {
            const img = h('img'); img.src = this.icon(it.id); s.appendChild(img);
            if (it.def.stack) s.appendChild(h('b', '', it.n));
            s.onclick = () => { sel = i; render(); };
          }
          grid.appendChild(s);
        }
        left.appendChild(grid);
        left.appendChild(pulse);
        const it = list[sel];
        if (model) { this.ps.remove(model); model = null; }
        if (it) {
          model = itemModel(it.id, G.mats);
          this.frame(model);
          this.ps.add(model);
          right.appendChild(this.previewCanvas);
          right.appendChild(h('h4', '', it.def.name + (it.def.stack ? `  ×${it.n}` : '')));
          right.appendChild(h('p', '', it.def.desc));
          const acts = h('div', 'actions');
          if (it.def.use === 'heal') {
            const u = h('button', '', 'Usar');
            u.onclick = () => { if (G.game.useItem(it.id)) render(); };
            acts.appendChild(u);
          }
          right.appendChild(acts);
        }
      } else {
        const dl = h('div', 'doclist');
        inv.docs.forEach((id, i) => {
          const b = h('button', '', DOCS[id].title);
          b.onclick = () => { this.readDoc(id, () => {}); };
          dl.appendChild(b);
        });
        if (!inv.docs.length) dl.appendChild(h('span', '', '—'));
        left.appendChild(dl);
        if (model) { this.ps.remove(model); model = null; }
      }
    };
    render();
    this.pr.setSize(560, 420, false);
    this.pc.aspect = 4 / 3; this.pc.updateProjectionMatrix();
    let alive = true;
    let t = 0;
    const loop = () => {
      if (!alive) return;
      requestAnimationFrame(loop);
      t += 1 / 60;
      if (model) { spin += 0.008; model.rotation.set(0.35 + Math.sin(t * 0.7) * 0.15, spin, 0); this.pr.setSize(560, 420, false); this.pc.aspect = 4 / 3; this.pc.updateProjectionMatrix(); this.pr.render(this.ps, this.pc); }
      this.drawPulse(pulse, t);
    };
    loop();
    G.audio.play('cloth', { vol: 0.5, bus: 'ui', verb: false });
    const close = () => { alive = false; if (model) this.ps.remove(model); l.remove(); removeEventListener('keydown', key); G.audio.play('cloth', { vol: 0.4, bus: 'ui', verb: false }); done(); };
    const key = (e) => {
      if (document.querySelector('.doc')) return;
      if (['Tab', 'Escape', 'KeyI'].includes(e.code)) { e.preventDefault(); close(); }
      const n = inv.list().length;
      if (tab === 'itens' && n) {
        if (e.code === 'ArrowRight' || e.code === 'KeyD') { sel = (sel + 1) % n; render(); }
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') { sel = (sel + n - 1) % n; render(); }
        if (e.code === 'ArrowDown' || e.code === 'KeyS') { sel = Math.min(n - 1, sel + 4); render(); }
        if (e.code === 'ArrowUp' || e.code === 'KeyW') { sel = Math.max(0, sel - 4); render(); }
        if (e.code === 'KeyE' || e.code === 'Enter') { const it = inv.list()[sel]; if (it && it.def.use) { G.game.useItem(it.id); render(); } }
      }
    };
    setTimeout(() => addEventListener('keydown', key), 120);
  }

  // linha do batimento: a cor e o ritmo dizem como o jogador está, sem número
  drawPulse(c, t) {
    const x = c.getContext('2d'), G = this.G, hp = G.player.hp / G.player.maxHp;
    const col = hp > 0.6 ? '#6f9a5a' : hp > 0.3 ? '#c49a3a' : '#b0301f';
    const rate = hp > 0.6 ? 1.0 : hp > 0.3 ? 1.5 : 2.2;
    x.clearRect(0, 0, c.width, c.height);
    x.strokeStyle = col; x.lineWidth = 2; x.shadowColor = col; x.shadowBlur = 6;
    x.beginPath();
    for (let i = 0; i < c.width; i++) {
      const ph = ((i / c.width) * 2.4 - t * rate * 0.8) % 1;
      const p = ph < 0 ? ph + 1 : ph;
      let y = 27;
      if (p > 0.1 && p < 0.14) y -= (p - 0.1) * 250;
      else if (p >= 0.14 && p < 0.18) y += (p - 0.16) * 400 - 8;
      else if (p >= 0.18 && p < 0.22) y += 8 - (p - 0.18) * 200;
      else if (p > 0.32 && p < 0.42) y -= Math.sin((p - 0.32) / 0.1 * Math.PI) * 5;
      const fade = Math.min(1, (c.width - i) / 40);
      x.globalAlpha = fade;
      if (i === 0) x.moveTo(i, y); else x.lineTo(i, y);
    }
    x.stroke();
    x.globalAlpha = 1;
  }

  // ---------- morte ----------
  death(cb) {
    const l = this.layer('death', true);
    l.innerHTML = '<h1>Você morreu</h1>';
    const menu = h('div', 'menu');
    const b = (t, f) => { const x = h('button', '', t); x.onclick = () => { l.remove(); f(); }; menu.appendChild(x); };
    b('Voltar à última vela', () => cb('retry'));
    b('Sair para o título', () => cb('title'));
    l.appendChild(menu);
    requestAnimationFrame(() => requestAnimationFrame(() => { l.style.opacity = 1; }));
  }

  // ---------- fim ----------
  ending(stats, cb) {
    const l = this.layer('ending', true);
    const mm = Math.floor(stats.time / 60), ss = Math.floor(stats.time % 60);
    l.innerHTML = `<h1>Hiss Havoc</h1><h2>A Muda</h2><div class="end">Fim da demonstração</div>
      <div class="stats"><span>Tempo</span><b>${mm}:${String(ss).padStart(2, '0')}</b>
      <span>Tiros</span><b>${stats.shots}</b><span>Na cabeça</span><b>${stats.heads}</b>
      <span>Mudados mortos</span><b>${stats.kills}</b><span>Mortes</span><b>${stats.deaths}</b></div>`;
    const menu = h('div', 'menu');
    const x = h('button', '', 'Sair para o título'); x.onclick = () => { l.remove(); cb('title'); };
    menu.appendChild(x);
    l.appendChild(menu);
    requestAnimationFrame(() => requestAnimationFrame(() => { l.style.opacity = 1; }));
  }

  clickToPlay(cb) {
    const l = this.layer('click', true);
    l.textContent = 'clique para continuar';
    l.onclick = () => { l.remove(); cb(); };
    return l;
  }
}
