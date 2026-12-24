(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const app = $('.app');
  const calendar = $('#calendar');
  const bills = $('#bills');
  const sort = $('#sort');
  const options = $('#options');
  const overlay = $('.overlay');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = t => Math.max(0, Math.min(1, t));
  const ease = t => .5 - .5 * Math.cos(Math.PI * clamp(t));
  // Smoothstep with an adjustable mid-curve, keeping both endpoints at rest.
  function motion(progress, bias, skew, curve) {
    const t = clamp(progress);
    const x = 2 * t - 1;
    return clamp(t * t * (3 - 2 * t + (1 - t) ** 2 * (bias + skew * x + curve * x * x)));
  }
  const money = cents => '¥' + (cents / 100).toFixed(2);

  // The reference has a fixed "today" and six monthly billing dates.
  const today = new Date(2026, 11, 17);
  const subscriptions = [
    { id: 'notion', name: 'Notion', day: 2, cents: 1200, tilt: -8 },
    { id: 'google', name: 'Google One', day: 6, cents: 299, tilt: 7 },
    { id: 'spotify', name: 'Spotify', day: 18, cents: 1299, tilt: -7 },
    { id: 'figma', name: 'Figma', day: 21, cents: 1600, tilt: 7 },
    { id: 'dropbox', name: 'Dropbox', day: 24, cents: 1199, tilt: -6 },
    { id: 'netflix', name: 'Netflix', day: 28, cents: 1799, tilt: 6 }
  ];

  function getMonth(offset) {
    const date = day => new Date(today.getFullYear(), today.getMonth() + offset, day);
    const start = date(1);
    const month = start.toLocaleDateString('en-US', { month: 'long' });
    const items = subscriptions.map(item => {
      const due = date(item.day);
      const weekday = !offset && item.day === today.getDate() + 1
        ? 'Tomorrow' : due.toLocaleDateString('en-US', { weekday: 'long' });
      return { ...item, paid: due < today, date: due,
        label: weekday + ', ' + month.slice(0, 3) + ' ' + item.day };
    });
    const visible = items.filter(item => offset < 0 || !item.paid);
    return {
      offset, month, year: start.getFullYear(), first: (start.getDay() + 6) % 7,
      today: today.getDate(), count: new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate(),
      previousCount: date(0).getDate(), items, visible,
      caption: offset === 0 ? 'Remaining this month' : (offset < 0 ? 'Paid in ' : 'Due in ') + month,
      total: money(visible.reduce((sum, item) => sum + item.cents, 0))
    };
  }

  let model, surface, order = 'date';
  let animation, drag;
  let fit, height, zoom = 1;

  function resize() {
    height = app.offsetHeight;
    const margin = innerWidth <= 540 ? 0 : 32;
    fit = Math.min(innerWidth / (app.offsetWidth + margin), innerHeight / (height + 2 * margin));
    Calendar.resize(fit);
    if (surface) Calendar.draw(surface);
    camera(zoom);
  }

  function camera(magnification) {
    zoom = magnification;
    const scale = Math.max(1, Math.min(zoom, innerWidth / (410 * fit)));
    app.style.setProperty('--scale', fit * scale);
    app.style.setProperty('--y', fit * (-height / 2 + 42 * (scale - 1)) + 'px');
  }

  function updateFade() {
    const frame = bills.parentElement;
    const bottom = bills.scrollHeight - bills.clientHeight - bills.scrollTop;
    frame.style.setProperty('--top', clamp(bills.scrollTop / 10) * clamp(bottom / 8));
    frame.style.setProperty('--bottom', clamp(bottom / 10));
  }

  function renderList() {
    const compare = {
      date: (a, b) => a.day - b.day,
      price: (a, b) => b.cents - a.cents,
      name: (a, b) => a.name.localeCompare(b.name)
    };
    $('#listTitle').textContent = model.offset < 0 ? 'Paid' : 'Upcoming';
    bills.replaceChildren();
    for (const item of model.visible.slice().sort(compare[order])) {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.className = 'bill';
      button.innerHTML = '<span>' + item.name + '<small>' + item.label +
        '</small></span><span class="price">' + money(item.cents) + '</span>';
      button.prepend(Artwork.copyIcon(item.id));
      button.addEventListener('click', () => showDetail(item));
      row.append(button);
      bills.append(row);
    }
    bills.scrollTop = 0;
    updateFade();
  }

  function renderTargets() {
    const name = model.month + ' ' + model.year;
    $('#monthLabel').textContent = name;
    calendar.setAttribute('aria-label', 'Billing calendar, ' + name);
    $('#dates').replaceChildren();
    for (const { item, x, y } of surface.targets) {
      const target = document.createElement('button');
      target.style.left = x + 'px';
      target.style.top = y + 'px';
      target.setAttribute('aria-label', [item.name, item.label, item.paid ? 'Paid' : 'Due', money(item.cents)].join(', '));
      target.addEventListener('click', () => showDetail(item));
      $('#dates').append(target);
    }
  }

  function showMonth(next, sheet = Calendar.page(next)) {
    model = next;
    surface = sheet;
    Calendar.draw(surface);
    Amount.show(model);
    renderTargets();
    renderList();
  }

  function changeOrder(value) {
    order = value;
    for (const button of options.children) {
      const selected = button.dataset.sort === order;
      button.setAttribute('aria-pressed', selected);
      if (selected) sort.firstElementChild.textContent = button.textContent;
    }
    renderList();
  }

  function sortMenu(open) {
    options.hidden = !open;
    sort.setAttribute('aria-expanded', open);
  }

  function prepare(offset) {
    const next = getMonth(offset);
    const sheet = Calendar.page(next);
    const forward = next.offset > model.offset;
    const original = surface;
    const turn = frame => forward
      ? PageTurn.render(original, sheet, frame)
      : PageTurn.render(sheet, original, 46 - frame);
    return { next, sheet, turn, forward };
  }

  // The 5-second presentation and direct manipulation use the same page and
  // number animations. Only the presentation controls the camera and list.
  function play(change, { start = -2, demo = false, cancel = false } = {}) {
    const { next, sheet, turn, forward } = change;
    const started = performance.now();
    const end = demo ? 221 : 72;
    const roll = Amount.transition(model, next, forward ? 1 : -1);
    roll(0);
    const arrow = forward ? $('#next') : $('#previous');
    let landed = false;
    let rolled = false;
    const state = { demo, change, cancel };
    animation = state;

    function frame(now) {
      const elapsed = Math.max(0, (now - started) * .06);
      const t = cancel ? start * (1 - ease(elapsed / 10)) : start + elapsed;

      if (demo) {
        const push = motion((t + 53) / 34, -1.07, -1.3, -.58);
        const pull = motion((t - 72) / 43, -1.21, .86, -4.07);
        camera(1 + .503 * (push - pull));
        if (t > 130) {
          bills.scrollTop = (bills.scrollHeight - bills.clientHeight) * motion((t - 130) / 55, 3.64, 1.06, -.61);
        }
      }
      if (start < 0 && t > -10 && t < 6) {
        const press = clamp((t + 9) / 5) * clamp((3 - t) / 5);
        arrow.style.setProperty('--press', .1 * press);
      } else arrow.style.removeProperty('--press');
      if (!landed && (t >= 0 || cancel)) {
        turn(t);
        if (!cancel && t >= 46) {
          landed = true;
          surface = sheet;
          model = next;
          renderTargets();
          renderList();
        }
      }
      if (!cancel && !rolled && t >= 43.65) {
        roll(t - 43.65);
        if (t >= 71) {
          rolled = true;
          Amount.show(next);
        }
      }
      if (cancel ? elapsed >= 10 : t >= end) {
        animation = null;
        arrow.style.removeProperty('--press');
        if (cancel) showMonth(model, surface);
        return;
      }
      state.raf = requestAnimationFrame(frame);
    }
    frame(started);
  }

  function finish() {
    if (!animation) return;
    cancelAnimationFrame(animation.raf);
    const { next, sheet } = animation.change;
    const cancelled = animation.cancel;
    animation = null;
    $('#next').style.removeProperty('--press');
    camera(1);
    if (cancelled) Calendar.draw(surface);
    else if (next !== model) showMonth(next, sheet);
    else Amount.show(model);
  }

  function navigate(offset) {
    if (animation?.change.next === model) finish();
    if (animation || drag || !overlay.inert) return;
    sortMenu(false);
    if (reduceMotion.matches) showMonth(getMonth(offset));
    else play(prepare(offset));
  }

  function replay() {
    if (drag) return;
    finish();
    closeDetail();
    sortMenu(false);
    changeOrder('date');
    showMonth(getMonth(0));
    document.activeElement.blur();
    if (reduceMotion.matches) showMonth(getMonth(1));
    else play(prepare(1), { start: -79, demo: true });
  }

  let returnFocus;
  function showDetail(item) {
    if (animation || drag) return;
    returnFocus = document.activeElement;
    const detail = $('#detail');
    const when = item.date.toLocaleDateString('en-US', { dateStyle: 'full' });
    detail.innerHTML = '<h2 id="sheetTitle">' + item.name + '</h2><p>' +
      money(item.cents) + ' per month</p><p>' + (item.paid ? 'Paid ' : 'Due ') + when + '</p>';
    detail.prepend(Artwork.copyIcon(item.id));
    $('#screen').inert = true;
    overlay.inert = false;
    $('#close').focus({ preventScroll: true });
  }

  function closeDetail() {
    if (overlay.inert) return;
    overlay.inert = true;
    $('#screen').inert = false;
    returnFocus?.focus({ preventScroll: true });
  }

  function controls() {
    $('#next').onclick = () => navigate(model.offset + 1);
    $('#previous').onclick = () => navigate(model.offset - 1);
    $('#close').onclick = closeDetail;
    overlay.onclick = event => { if (event.target === overlay) closeDetail(); };
    sort.onclick = () => sortMenu(options.hidden);
    options.onclick = event => {
      const choice = event.target.closest('button');
      if (!choice) return;
      changeOrder(choice.dataset.sort);
      sortMenu(false);
      sort.focus({ preventScroll: true });
    };

    document.addEventListener('pointerdown', event => {
      if (animation?.demo) finish();
      if (!event.target.closest('#sort, #options')) sortMenu(false);
    });
    document.addEventListener('keydown', event => {
      if (!overlay.inert) {
        if (event.key === 'Escape') closeDetail();
        if (event.key === 'Tab') event.preventDefault();
        return;
      }
      if (event.key === 'Escape') {
        if (animation?.demo) finish();
        if (!options.hidden) sort.focus();
        sortMenu(false);
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowRight') navigate(model.offset + 1);
      if (event.key === 'ArrowLeft') navigate(model.offset - 1);
      if (event.code === 'Space' && event.target === document.body && !event.repeat) {
        event.preventDefault();
        replay();
      }
    });
    bills.addEventListener('scroll', updateFade, { passive: true });
    bills.addEventListener('wheel', () => { if (animation?.demo) finish(); }, { passive: true });
    window.addEventListener('resize', resize);
    window.addEventListener('hashchange', () => {
      if (location.hash === '#demo') replay();
    });
  }

  function gestures() {
    // Scrub the actual page turn. Short, slow pulls return to their start.
    calendar.onpointerdown = event => {
      if (animation || drag || !event.isPrimary || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
    };
    calendar.onpointermove = event => {
      if (event.pointerId !== drag?.id) return;
      const dx = (drag.x - event.clientX) / fit;
      const dy = (drag.y - event.clientY) / fit;
      if (!drag.change) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
        calendar.setPointerCapture(event.pointerId);
        drag.vertical = Math.abs(dy) > Math.abs(dx);
        drag.sign = Math.sign(drag.vertical ? dy : dx);
        drag.change = prepare(model.offset + drag.sign);
      }
      drag.distance = Math.max(0, (drag.vertical ? dy : dx) * drag.sign);
      drag.frame = clamp(drag.distance / 266) * 46;
      if (!reduceMotion.matches) drag.change.turn(drag.frame);
    };
    function release(event) {
      if (event.pointerId !== drag?.id) return;
      // Touch implicitly captures on the hit child. Its release bubbles up
      // when the calendar takes over the drag and is not the end of the swipe.
      if (event.type === 'lostpointercapture' && event.target !== calendar) return;
      const { change, distance, frame, time } = drag;
      drag = null;
      if (!change) return;
      const commit = event.type === 'pointerup' &&
        (distance > 86 || (distance > 26 && event.timeStamp - time < 290));
      if (reduceMotion.matches) {
        if (commit) showMonth(change.next, change.sheet);
      } else play(change, { start: frame, cancel: !commit });
    }
    calendar.onpointerup = calendar.onpointercancel = calendar.onlostpointercapture = release;

    // Native inertial scrolling on touch devices, with equivalent mouse drags.
    let scrolling;
    bills.onpointerdown = event => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || bills.scrollHeight <= bills.clientHeight) return;
      scrolling = { y: event.clientY, top: bills.scrollTop };
    };
    bills.onpointermove = event => {
      if (!scrolling || !(event.buttons & 1)) return;
      const distance = (scrolling.y - event.clientY) / fit;
      if (Math.abs(distance) > 4) {
        bills.setPointerCapture(event.pointerId);
        bills.scrollTop = scrolling.top + distance;
      }
    };
    window.addEventListener('pointerup', event => {
      if (event.pointerId === drag?.id) release(event);
      scrolling = null;
    });
  }

  async function init() {
    await document.fonts.load('450 16px Inter').catch(() => {});
    resize();
    showMonth(getMonth(0));
    controls();
    gestures();
    app.classList.add('ready');
    if (location.hash === '#demo' || new URLSearchParams(location.search).has('demo')) replay();
  }
  init();
})();
