// Draw the same artwork at both the calendar and list sizes.
const Artwork = (() => {
  const backgrounds = {
    notion: '#fff', google: '#fff', spotify: '#111113',
    figma: '#1e1e1f', dropbox: '#0061ff', netflix: '#101010'
  };
  const cache = new Map();
  const sources = new Map();

  function drawIcon(id) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 144;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    ctx.scale(4, 4);

    function fill(color, path) {
      ctx.fillStyle = color;
      ctx.fill(new Path2D(path));
    }
    function circle(color, x, y, radius) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.roundRect(0, 0, 36, 36, 10);
    ctx.fillStyle = backgrounds[id];
    ctx.fill();
    if (backgrounds[id] === '#fff') {
      ctx.lineWidth = 1.45;
      ctx.strokeStyle = '#e9e9ea';
      ctx.clip();
      ctx.stroke();
    }

    switch (id) {
      case 'spotify':
        circle('#1ed760', 18, 18, 13.4);
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#0b0b0e';
        for (const [width, path] of [
          [2.35, 'M9 14.3C14.3 12.6 21.7 12.8 27 15.8'],
          [2, 'M10.3 18.65C15.3 17 21 17.4 25.55 20'],
          [1.8, 'M11.6 22.65C16.5 21.4 20.4 21.55 24.1 23.85']
        ]) {
          ctx.lineWidth = width;
          ctx.stroke(new Path2D(path));
        }
        break;
      case 'notion':
        fill('#111', 'M5.1 7.05 24 5.4Q24.9 5.3 25.9 6L31 9.5Q31.8 10 31.8 11V27.8Q31.8 29.1 30.25 29.25L12.7 30.4Q11.1 30.5 10.2 29.65L5.15 25.75Q4.3 25.1 4.3 24V8.3Q4.3 7.15 5.1 7.05');
        fill('#fff', 'M7.65 8.4 24.38 7 28.55 9.8 11.8 11.05ZM11.75 12.65 30.2 11.36 30.2 27.6 11.75 28.8Z');
        fill('#111', 'M13.7 15.3 18.3 14.85 25 22.7V15.3L23.3 15.25V14.4L28.1 14V14.94L26.68 15.4V25.8L24.4 26.12 16.8 17.38V25.58L18.7 25.7V26.49L13.55 26.9V25.96L15.1 25.42V16.3L13.7 16.2Z');
        break;
      case 'google':
        ctx.strokeStyle = '#ea4335';
        ctx.lineWidth = 5.1;
        ctx.lineCap = 'round';
        ctx.stroke(new Path2D('M11.9 13.1 19.85 7.2'));
        fill('#4285f4', 'M17.3 17H22.4V28.65a2.55 2.55 0 0 1-5.1 0Z');
        fill('#34a853', 'M17.3 11H22.4V20.25H17.3Z');
        fill('#fbbc04', 'M17.3 15.65V7.1a2.55 2.55 0 0 1 5.1 0V15.65Z');
        break;
      case 'figma':
        fill('#f24e1e', 'M18 4.5V13.5H13.5a4.5 4.5 0 1 1 0-9Z');
        fill('#ff7262', 'M18 4.5H22.5a4.5 4.5 0 0 1 0 9H18Z');
        fill('#a259ff', 'M18 13.5V22.5H13.5a4.5 4.5 0 0 1 0-9Z');
        fill('#0acf83', 'M18 22.5V27a4.5 4.5 0 1 1-4.5-4.5Z');
        circle('#1abcfe', 22.5, 18, 4.5);
        break;
      case 'dropbox':
        fill('#fff', 'M4.5 11 11.25 6.6 18 11 11.25 15.4ZM18 11 24.75 6.6 31.5 11 24.75 15.4ZM4.5 19.8 11.25 15.4 18 19.8 11.25 24.2ZM18 19.8 24.75 15.4 31.5 19.8 24.75 24.2ZM11.25 25.6 18 21.2 24.75 25.6 18 30Z');
        break;
      case 'netflix':
        fill('#b20710', 'M10.9 6.3H16V29L10.9 29.7ZM20 6.3H25.1V29.7L20 29Z');
        ctx.shadowColor = '#0009';
        ctx.shadowBlur = 10;
        fill('#e50914', 'M10.9 6.3H16L25.1 29.7 19.9 29Z');
        break;
    }
    return canvas;
  }

  function icon(id) {
    if (!cache.has(id)) cache.set(id, drawIcon(id));
    return cache.get(id);
  }

  function copyIcon(id) {
    if (!sources.has(id)) sources.set(id, icon(id).toDataURL());
    const image = new Image();
    image.alt = '';
    image.draggable = false;
    image.src = sources.get(id);
    return image;
  }

  return { icon, copyIcon };
})();
