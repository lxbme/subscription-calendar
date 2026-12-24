// The large rounded price has its own vector numerals so each column can roll
// independently, while the currency sign, decimal point and equal digits stay put.
const Amount = (() => {
  const paths = {
    '¥': 'M1.4 7H5.7Q8.2 7 9.5 9.4L21 29.6 32.5 9.4Q33.8 7 36.3 7H40.6Q44.6 7 42.5 10.5L29.1 32H35.8Q38.9 32 38.9 35.2T35.8 38.4H25.7V44H35.8Q38.9 44 38.9 47.2T35.8 50.4H25.7V59Q25.7 62.25 22.45 62.25H19.55Q16.3 62.25 16.3 59V50.4H6.2Q3.1 50.4 3.1 47.2T6.2 44H16.3V38.4H6.2Q3.1 38.4 3.1 35.2T6.2 32H12.9L-.5 10.5Q-2.6 7 1.4 7Z',
    '.': 'M0 56.4a5.95 5.95 0 1 0 11.9 0a5.95 5.95 0 1 0-11.9 0',
    '5': 'M9 7H34.3Q37.8 7 37.8 10.3V12.3Q37.8 15.5 34.3 15.5H13.6L12.2 29.9C15.1 26.8 19.2 25.2 24 25.2C34.3 25.2 41 32.7 41 43.4C41 54.9 32.5 63.15 20.7 63.15C10.8 63.15 3.5 58.3 1.65 50.5Q.97 47.3 4.3 47.3H8.2Q10.3 47.3 11.5 49.5C13.2 53 16.6 54.7 20.65 54.7C27 54.7 31.4 50.2 31.4 43.6C31.4 37.2 27.1 32.9 20.7 32.9C17.2 32.9 14.3 34.25 12.3 36.3Q10.4 38.3 8.3 38.3H5.25Q1.7 38.3 2.1 34.6L5.45 10.5Q5.8 7 9 7Z',
    '8': 'M21 6C32.2 6 39.6 12.2 39.6 20.6C39.6 26.1 36.2 30.65 30.24 32.72V33C37.4 34.9 41.85 40 41.85 46.6C41.85 56.4 33.4 63.2 21 63.2S.2 56.4 .2 46.6C.2 40 4.7 34.8 11.8 33V32.7C6.2 30.8 2.45 26.3 2.45 20.6C2.45 12.2 9.88 6 21 6ZM21 13.9C15.6 13.9 11.9 17 11.9 21.8S15.7 29.7 21 29.7 30.2 26.5 30.2 21.8 26.4 13.9 21 13.9ZM21 36.85C14.55 36.85 10.1 40.55 10.1 45.9S14.45 55.1 21 55.1 31.95 51.35 31.95 45.9 27.55 36.85 21 36.85Z',
    '9': 'M20.1 6.05C33.7 6.05 42 16.4 42 33.5C42 52.2 33.4 63.15 19.55 63.15C10.35 63.15 3.5 58.3 1.45 50.8Q.7 47.4 4.15 47.4H7.9Q10.1 47.4 11.2 49.5C13.05 53.1 15.95 54.7 19.7 54.7C27.7 54.7 32.1 47.6 32.6 35.2H32.2C29.65 39.95 24.55 42.72 18.15 42.72C7.65 42.72 0 35.2 0 24.85C0 14 8.4 6.05 20.1 6.05ZM20.3 14.3C14.1 14.3 9.65 18.86 9.65 25S14.05 35.4 20.3 35.4 31 30.9 31 25 26.4 14.3 20.3 14.3Z',
    '7': 'M5.35 7H36.6Q40.3 7 40.3 10.5V14.2Q40.3 16.7 39 19L18 59.9Q16.85 62.25 14.5 62.25H9.9Q5.75 62.25 7.48 58.85L30.3 15.65H5.35Q1.9 15.65 1.9 12.2V10.5Q1.9 7 5.35 7Z',
    '3': 'M1.4 19.4C2.95 11.15 10.4 6.05 21.2 6.05C32.1 6.05 39.5 11.9 39.5 20.6C39.5 26.9 35.2 31.4 29.15 32.9V33.15C36.8 33.9 41.5 39 41.5 46.5C41.5 56.45 32.8 63.15 20.5 63.15C9.95 63.15 2.08 58.5 .4 50.3Q-.25 46.95 2.8 46.95H6.9Q9 46.95 10.15 49.2C11.82 53 15.35 54.9 20.7 54.9C27.1 54.9 31.4 51.6 31.4 46.3C31.4 40.85 27.1 37.75 19.9 37.75H17.7Q14.4 37.75 14.4 34.55V32.85Q14.4 29.75 17.7 29.75H19.6C25.75 29.75 29.8 26.5 29.8 21.7C29.8 17 26.4 14 20.8 14C16.1 14 12.83 16 11.05 20.05Q10 22.1 7.8 22.1H4.05Q.85 22.1 1.4 19.4Z'
  };
  const positions = [9, 57, 105, 153, 171.5, 220];
  const svg = document.querySelector('#amount');
  const caption = document.querySelector('#caption');

  function glyph(value, index) {
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('fill-rule', 'evenodd');
    path.setAttribute('d', paths[value === '6' ? '9' : value]);
    if (value === '6') path.setAttribute('transform', 'translate(42 69.2) rotate(180)');
    const group = document.createElementNS(svg.namespaceURI, 'g');
    group.append(path);
    svg.append(group);
    return y => group.setAttribute('transform', 'translate(' + positions[index] + ' ' + (12 + y) + ')');
  }

  function transition(from, to, direction) {
    svg.replaceChildren();
    const moving = [];
    for (let i = 0; i < to.total.length; i++) {
      const current = glyph(from.total[i], i);
      if (from.total[i] === to.total[i]) current(0);
      else moving.push([current, glyph(to.total[i], i)]);
    }

    return frame => {
      moving.forEach(([current, next], i) => {
        const t = Math.min(1, Math.max(0, (frame - i * 2.85) / 20.3));
        const shift = 43.5 * (1 - Math.cos(t * Math.PI));
        current(-direction * shift);
        next(direction * (87 - shift));
      });
      if (from.caption === to.caption) return;
      const phase = Math.min(1, Math.max(-1, (frame - 12) / 7));
      caption.textContent = phase < 0 ? from.caption : to.caption;
      caption.style.opacity = Math.sin(phase * Math.PI / 2) ** 2;
      caption.style.transform = 'translateY(' + direction * (Math.sign(phase) - phase) * 3 + 'px)';
    };
  }

  function show(model) {
    transition(model, model, 1);
    caption.textContent = model.caption;
    caption.style.cssText = '';
    document.querySelector('#spokenTotal').textContent = model.total + ' ' + model.caption;
  }
  return { show, transition };
})();
