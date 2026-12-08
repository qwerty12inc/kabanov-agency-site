/* Кейсы, где вместо главной картинки идёт «лента» баннеров: три колонки бесконечно едут вверх.
   Лента кладётся поверх картинки (она остаётся в HTML — для поисковиков и как заставка).
   Геометрия взята из макета 1200×1500: left/width колонок, зазор и стартовый сдвиг — в его пикселях.
   wide — раскладка для широкого экрана (блок там 16:9): те же колонки повторяются repeat раз в ряд,
   повтор сдвинут на полкруга, чтобы одинаковые баннеры не стояли рядом; margin и gapX — поля и зазор между колонками.
   narrow — то же для телефона. bg: 'page' — без своего фона, виден фон страницы (картинка блока прячется); fade — сколько процентов высоты сверху и снизу
   уходит в прозрачность.
   phoneRatio — пропорции блока на телефоне (до 810px); на широком экране блок остаётся как у картинки.
   sets — несколько наборов плиток с переключателем над лентой (label — подпись кнопки, dir и tiles — свои).
   Плитки лежат в dir как <колонка><номер>.webp; tiles — их размеры [ширина, высота] по порядку. */
(() => {
  const GRIDS = {
    'yango-banners': {
      dir: '/assets/images/yango-grid.06472308/', phoneRatio: '1200 / 1500', wide: { repeat: 2, margin: 0, gapX: 34 }, narrow: { repeat: 1, margin: 0, gapX: 34 }, frame: 1200, bg: 'page', fade: 14, period: 32, radius: 21.9,
      cols: [
        { id: 'l', left: 66.78, width: 353.655, gap: 33.487, start: 123,
          tiles: [[424, 218], [424, 523], [424, 222], [424, 529], [424, 223], [424, 529], [424, 225], [424, 528], [424, 221], [424, 529], [424, 239], [424, 531]] },
        { id: 'c', left: 454.62, width: 291.468, gap: 35.458, start: 138,
          tiles: Array.from({ length: 12 }, () => [350, 350]) },
        { id: 'r', left: 779.17, width: 353.655, gap: 33.487, start: 123,
          tiles: [[424, 528], [424, 225], [424, 528], [424, 226], [424, 528], [424, 225], [424, 528], [424, 225], [424, 528], [424, 225], [424, 528], [424, 225]] },
      ],
    },
    // Тот же макет, что у Yango, но два набора баннеров — переключатель языка над лентой.
    'listee': {
      phoneRatio: '1200 / 1500', wide: { repeat: 2, margin: 0, gapX: 34 }, narrow: { repeat: 1, margin: 0, gapX: 34 }, frame: 1200, bg: 'page', fade: 14, period: 32, radius: 21.9,
      cols: [
        { id: 'l', left: 66.78, width: 353.655, gap: 33.487, start: 123 },
        { id: 'c', left: 454.62, width: 291.468, gap: 35.458, start: 138 },
        { id: 'r', left: 779.17, width: 353.655, gap: 33.487, start: 123 },
      ],
      sets: [
        { label: 'RU', dir: '/assets/images/listee-grid-ru.dd50ced2/',
          tiles: { l: [[424, 218], [424, 522], [424, 221], [424, 529], [424, 223], [424, 529], [424, 224], [424, 528], [424, 221], [424, 529], [424, 222], [424, 530]], c: [[349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349]], r: [[424, 527], [424, 224], [424, 527], [424, 224], [424, 527], [424, 224], [424, 527], [424, 224], [424, 527], [424, 224], [424, 527], [424, 224]] } },
        { label: 'UZ', dir: '/assets/images/listee-grid-uz.2d6ad777/',
          tiles: { l: [[424, 218], [424, 522], [424, 221], [424, 529], [424, 223], [424, 529], [424, 224], [424, 528], [424, 221], [424, 529], [424, 222], [424, 530]], c: [[349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349], [349, 349]], r: [[424, 527], [424, 224], [424, 527], [424, 224], [424, 527], [424, 224], [424, 527], [424, 224], [424, 527], [424, 224], [424, 527], [424, 224]] } },
      ],
    },
  };
  const CSS = `
[data-case-grid]{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;container-type:inline-size}
[data-case-grid] .cg-in{position:absolute;inset:0;overflow:hidden}
[data-case-grid] .cg-sw{position:absolute;top:0;left:0;right:0;display:flex;justify-content:center;gap:8px;pointer-events:auto}
[data-case-grid] .cg-sw button{font:inherit;font-size:16px;line-height:1;padding:10px 20px;border-radius:999px;border:1px solid rgba(43,49,51,.25);background:transparent;color:#2b3133;cursor:pointer;transition:background .2s,color .2s}
[data-case-grid] .cg-sw button[aria-pressed="true"]{background:#2b3133;border-color:#2b3133;color:#fff}
[data-case-grid] .cg-col{position:absolute;top:0}
[data-case-grid] .cg-track{display:flex;flex-direction:column;will-change:transform;animation:cg-up linear infinite}
[data-case-grid] img{display:block;width:100%;height:auto;border-radius:12px;opacity:0;transition:opacity .3s;transform:translateZ(0);backface-visibility:hidden;will-change:transform}
@keyframes cg-up{to{transform:translate3d(0,-50%,0)}}
@media (prefers-reduced-motion:reduce){[data-case-grid] .cg-track{animation-play-state:paused}}`;
  const pct = (a, b) => (a / b * 100).toFixed(4) + '%';
  const layout = (g, wide) => {
    const w = wide ? g.wide : g.narrow;
    if (!w) return { frame: g.frame, cols: g.cols.map((c) => ({ ...c, shift: 0 })) };
    const cols = []; let x = w.margin;
    for (let r = 0; r < w.repeat; r++) for (const c of g.cols) {
      cols.push({ ...c, left: x, shift: r / w.repeat }); x += c.width + w.gapX;
    }
    return { frame: x - w.gapX + w.margin, cols };
  };
  const build = (key, g, wide, box) => {
    const outer = document.createElement('div');
    outer.dataset.caseGrid = key;
    if (g.bg !== 'page') outer.style.background = g.bg;
    const root = document.createElement('div'); root.className = 'cg-in'; root.setAttribute('aria-hidden', 'true');
    if (g.fade) {
      const m = `linear-gradient(to bottom,transparent 0,#000 ${g.fade}%,#000 ${100 - g.fade}%,transparent 100%)`;
      root.style.webkitMaskImage = m; root.style.maskImage = m;
    }
    outer.appendChild(root);
    if (!g.sets) { fill(root, g, wide); return outer; }
    const sw = document.createElement('div'); sw.className = 'cg-sw';
    root.style.top = '58px';
    const show = (i) => {
      chosen[key.split(':')[0]] = i;
      [...sw.children].forEach((b, j) => b.setAttribute('aria-pressed', j === i ? 'true' : 'false'));
      root.replaceChildren();
      fill(root, withSet(g, g.sets[i]), wide);
    };
    g.sets.forEach((st, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = st.label;
      b.addEventListener('click', () => {
        if (b.getAttribute('aria-pressed') === 'true') return;
        chosen[key.split(':')[0]] = i;
        [...sw.children].forEach((x, j) => x.setAttribute('aria-pressed', j === i ? 'true' : 'false'));
        swap(root, st);
      });
      sw.appendChild(b);
    });
    outer.appendChild(sw);
    show(chosen[key.split(':')[0]] || 0);
    return outer;
  };
  // Смена набора без остановки ленты: плитки в кадре меняются по очереди, волной сверху слева,
  // каждая — когда её новая картинка уже загружена; те, что за кадром, меняются сразу.
  let swapNo = 0;
  const swap = (root, st) => {
    const no = ++swapNo, box = root.getBoundingClientRect();
    const url = (im) => st.dir + im.dataset.tile + '.webp';
    const seen = [], rest = [];
    root.querySelectorAll('img').forEach((im) => {
      const r = im.getBoundingClientRect();
      (r.bottom > box.top && r.top < box.bottom ? seen : rest).push([im, r.top - box.top + (r.left - box.left) * 0.35]);
    });
    seen.sort((a, b) => a[1] - b[1]).forEach(([im], k) => setTimeout(() => {
      if (no !== swapNo) return;
      const pre = new Image();
      const go = () => {
        if (no !== swapNo) return;
        im.style.transition = 'opacity .14s'; im.style.opacity = '0';
        setTimeout(() => {
          if (no !== swapNo) return;
          delete im.dataset.src; im.src = pre.src;
          (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => { im.style.opacity = '1'; });
        }, 140);
      };
      pre.onload = go; pre.onerror = go; pre.src = url(im);
    }, k * 45));
    setTimeout(() => {
      if (no !== swapNo) return;
      rest.forEach(([im]) => { if (im.dataset.src) im.dataset.src = url(im); else im.src = url(im); });
    }, seen.length * 45 + 300);
  };
  const chosen = {};                                    // какой набор выбран — чтобы не сбрасывался при перестройке
  const withSet = (g, st) => ({ ...g, dir: st.dir, cols: g.cols.map((c) => ({ ...c, tiles: st.tiles[c.id] })) });
  const fill = (root, g, wide) => {
    const lay = layout(g, wide);
    g = { ...g, frame: lay.frame };
    for (const c of lay.cols) {
      const col = document.createElement('div'); col.className = 'cg-col';
      col.style.left = pct(c.left, g.frame); col.style.width = pct(c.width, g.frame);
      const track = document.createElement('div'); track.className = 'cg-track';
      // высота одного набора в пикселях макета — от неё считаем, с какого места начать
      const len = c.tiles.reduce((s, [w, h]) => s + c.width * h / w + c.gap, 0);
      track.style.animationDuration = g.period + 's';
      track.style.animationDelay = (-(((len - c.start) / len + c.shift) % 1) * g.period).toFixed(3) + 's';
      for (let rep = 0; rep < 2; rep++) c.tiles.forEach(([w, h], i) => {
        const img = document.createElement('img');
        img.alt = ''; img.decoding = 'sync'; img.loading = 'eager'; img.width = w; img.height = h;
        img.dataset.tile = c.id + String(i + 1).padStart(2, '0');
        img.dataset.src = g.dir + img.dataset.tile + '.webp';
        img.addEventListener('load', () => { img.style.opacity = '1'; }, { once: true });
        img.style.marginBottom = pct(c.gap, c.width);          // проценты у margin считаются от ширины колонки
        img.style.borderRadius = (g.radius / g.frame * 100).toFixed(3) + 'cqw';
        track.appendChild(img);
      });
      col.appendChild(track); root.appendChild(col);
    }
    // Сначала грузим плитки, которые сейчас в кадре, остальные — следом: так лента появляется быстрее.
    requestAnimationFrame(() => {
      const box = root.getBoundingClientRect();
      const imgs = [...root.querySelectorAll('img')];
      const load = (im) => { if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } };
      const first = imgs.filter((im) => { const r = im.getBoundingClientRect(); return r.bottom > box.top - 200 && r.top < box.bottom + 300; });
      first.forEach((im) => { im.fetchPriority = 'high'; load(im); });
      let left = first.length; const rest = () => imgs.forEach(load);
      const done = () => { if (--left <= 0) rest(); };
      first.forEach((im) => (im.complete ? done() : (im.addEventListener('load', done, { once: true }), im.addEventListener('error', done, { once: true }))));
      if (!first.length) rest();
      setTimeout(rest, 2500);
    });
  };
  const clear = (box) => {
    const old = box.querySelector('[data-case-grid]');
    if (!old) return;
    old.remove(); shape(box, '');
    if ('cgBg' in box.dataset) { box.style.background = box.dataset.cgBg; delete box.dataset.cgBg; }
    box.querySelectorAll('[data-cg-hid]').forEach((ch) => { ch.style.visibility = ''; delete ch.dataset.cgHid; });
  };
  // Пропорции блока задаёт сам сайт (строчным стилем), поэтому свои ставим поверх и возвращаем как было.
  const shape = (box, ratio) => {
    if ((box.dataset.cgRatio || '') === ratio) return;
    if (!('cgRatio' in box.dataset)) { box.dataset.cgWas = box.style.aspectRatio + '|' + box.style.height; }
    if (ratio) { box.dataset.cgRatio = ratio; box.style.aspectRatio = ratio; box.style.height = 'auto'; }
    else {
      const [ar, h] = (box.dataset.cgWas || '|').split('|');
      box.style.aspectRatio = ar; box.style.height = h; delete box.dataset.cgRatio; delete box.dataset.cgWas;
    }
  };
  const phone = matchMedia('(max-width: 809.98px)');
  const tick = () => {
    const m = location.pathname.match(/\/projects\/([^/]+)\/?$/);
    const g = m && GRIDS[m[1]];
    document.querySelectorAll('[data-framer-name="Project Image"]').forEach((box) => {
      const cur = box.querySelector('[data-case-grid]');
      if (!g) return clear(box);                        // другой кейс в том же блоке (переход без перезагрузки)
      const ratio = phone.matches && g.phoneRatio || '';
      const key = m[1] + (phone.matches ? ':phone' : ':wide');
      if (cur && cur.dataset.caseGrid === key) return shape(box, ratio);
      clear(box);
      if (!box.offsetParent) return;
      shape(box, ratio);
      if (!document.getElementById('case-grid-css')) {
        const st = document.createElement('style'); st.id = 'case-grid-css'; st.textContent = CSS; document.head.appendChild(st);
      }
      if (g.bg === 'page') {                           // прячем картинку и подложку блока — остаётся фон страницы
        box.dataset.cgBg = box.style.background; box.style.background = 'transparent';
        [...box.children].forEach((ch) => { ch.dataset.cgHid = '1'; ch.style.visibility = 'hidden'; });
      }
      box.appendChild(build(key, g, !phone.matches, box));
    });
  };
  tick(); setInterval(tick, 500);
})();
