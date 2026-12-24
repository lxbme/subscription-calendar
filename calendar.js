const Calendar = (() => {
  const width = 381, height = 342, density = 3;
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const paper = document.querySelector('#paper').getContext('2d');

  // Keep two samples per display pixel when the screen is scaled down.
  function resize(scale) {
    const ratio = Math.min(density, 2 * scale * devicePixelRatio);
    paper.canvas.width = Math.round(434 * ratio);
    paper.canvas.height = Math.round(550 * ratio);
    paper.scale(paper.canvas.width / 434, paper.canvas.height / 550);
    paper.translate(26.5, 186);
    paper.imageSmoothingQuality = 'high';
  }

  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w * density;
    canvas.height = h * density;
    const ctx = canvas.getContext('2d');
    ctx.scale(density, density);
    return ctx;
  }

  function binding() {
    const ctx = surface(width, 28);
    for (let i = 0; i < 12; i++) {
      const x = 39.2 + i * 27.5;
      ctx.save();
      ctx.translate(x, 20);
      const socket = ctx.createRadialGradient(0, -1, 1, 0, 0, 5.8);
      socket.addColorStop(0, '#717171');
      socket.addColorStop(.67, '#8d8d8d');
      socket.addColorStop(.84, '#9e9e9e');
      socket.addColorStop(1, '#f4f4f4');
      ctx.fillStyle = socket;
      ctx.beginPath();
      ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.roundRect(-3.48, -17.9, 6.96, 20.15, 3.48);
      const steel = ctx.createLinearGradient(-3.48, 0, 3.48, 0);
      ['#777', '#dfdfdf', '#fff', '#e4e4e4', '#bdbdbd', '#969696', '#737373'].forEach(
        (color, index) => steel.addColorStop(index / 6, color));
      ctx.fillStyle = steel;
      ctx.shadowColor = '#0003';
      ctx.shadowOffsetX = 1.4 * density;
      ctx.shadowOffsetY = .8 * density;
      ctx.shadowBlur = 1.8 * density;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      const bevel = ctx.createLinearGradient(0, -18, 0, 2);
      bevel.addColorStop(0, '#ffff');
      bevel.addColorStop(.17, 'transparent');
      bevel.addColorStop(.8, 'transparent');
      bevel.addColorStop(1, '#0003');
      ctx.fillStyle = bevel;
      ctx.fill();
      ctx.lineWidth = .35;
      ctx.strokeStyle = '#0004';
      ctx.stroke();
      ctx.restore();
    }
    return ctx.canvas;
  }
  const rings = binding();

  function type(ctx, size, weight, color, spacing = 0) {
    ctx.font = weight + ' ' + size + 'px Inter, sans-serif';
    ctx.fillStyle = color;
    ctx.letterSpacing = spacing + 'px';
  }

  function sticker(ctx, item, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.save();
    ctx.translate(-1.85, -1.98);
    ctx.rotate(item.tilt * Math.PI / 180);
    ctx.shadowColor = 'rgb(0 0 0 / .15)';
    ctx.shadowOffsetY = 2.1 * density;
    ctx.shadowBlur = 4.6 * density;
    ctx.drawImage(Artwork.icon(item.id), -15.6, -15.6, 31.2, 31.2);
    ctx.restore();

    const wide = item.paid;
    const w = wide ? 25 : 17.5;
    const left = wide ? .5 : 5.25;
    ctx.shadowColor = '#0002';
    ctx.shadowBlur = 3.3 * density;
    ctx.shadowOffsetY = density;
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.roundRect(left, 5.5, w, 16.7, 7);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#00000010';
    ctx.lineWidth = .7;
    ctx.stroke();
    if (wide) {
      ctx.strokeStyle = '#00ad72';
      ctx.lineWidth = 1.25;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.stroke(new Path2D('M4.2 13.65 6.8 16.05 11.55 11.1'));
    }
    type(ctx, 11.3, 590, '#090909', -.32);
    ctx.fillText(item.day, wide ? 18 : 14, 17.75);
    ctx.restore();
  }

  // A printed sheet is drawn once. The page turn reuses its surface as a texture.
  function page(model) {
    const ctx = surface(width, height);
    ctx.beginPath();
    ctx.roundRect(.45, .45, width - .9, height - .9, 22);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = .9;
    ctx.strokeStyle = '#e7e7e7';
    ctx.stroke();

    type(ctx, 20, 580, '#090909', -.42);
    ctx.fillText(model.month, 22, 45.55);
    const yearX = 22 + ctx.measureText(model.month).width + 6.55;
    type(ctx, 20, 440, '#9b9b9f', -.43);
    ctx.fillText(model.year, yearX, 45.55);
    ctx.lineWidth = 2.15;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = '#858586';
    ctx.stroke(new Path2D('M309.4 32.2 303 38.7 309.4 45.2M348 32.2 354.4 38.7 348 45.2'));

    const column = i => width / 2 + (i - 3) * 49.7;
    ctx.textAlign = 'center';
    type(ctx, 12.9, 430, '#97979a', -.22);
    weekdays.forEach((day, index) => ctx.fillText(day, column(index), 77.7));

    const rows = Math.max(5, Math.ceil((model.first + model.count) / 7));
    const targets = [];
    for (let i = 0; i < rows * 7; i++) {
      const day = i + 1 - model.first;
      const x = column(i % 7);
      const y = 114.25 + Math.floor(i / 7) * (187.1 / (rows - 1));
      const item = model.items.find(bill => bill.day === day);
      if (item) {
        sticker(ctx, item, x, y, rows === 6 ? .88 : 1);
        targets.push({ item, x, y });
        continue;
      }
      const today = model.offset === 0 && day === model.today;
      const outside = day < 1 || day > model.count;
      const number = day < 1 ? model.previousCount + day : day > model.count ? day - model.count : day;
      if (today) {
        ctx.fillStyle = '#131313';
        ctx.beginPath();
        ctx.arc(x, y + .5, 16.15, 0, 2 * Math.PI);
        ctx.fill();
      }
      type(ctx, 16, 445, today ? '#fff' : outside ? '#c7c7c9' : '#0a0a0a', -.26);
      ctx.fillText(number, x, y + 5.78);
    }
    return { canvas: ctx.canvas, targets };
  }

  function draw(sheet, withRings = true) {
    paper.clearRect(-26.5, -186, 434, 550);
    paper.drawImage(sheet.canvas, 0, 0, width, height);
    if (withRings) drawRings();
  }
  function drawRings() {
    paper.drawImage(rings, 0, -10, width, 28);
  }

  return { width, height, paper, resize, drawRings, page, draw };
})();
