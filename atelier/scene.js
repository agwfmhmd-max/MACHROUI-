// Orthographic workshop. Coordinates are in model units, Z is height.
// No remote textures or GPU context. Redraw only on an event or a short transition.
(() => {
  'use strict';
  const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
  const colors = {
    steel: '#7291a4',
    navy: '#173451',
    white: '#e6f3f5',
    jade: '#0ba88c',
    water: '#1985b7',
    ice: '#64e0f9',
    gold: '#ffb643',
    red: '#f45552',
    sand: '#dbb278',
    plant: '#54be72',
    grape: '#9264cc',
  };
  const { steel, navy, white, jade, water, ice, gold, red, sand, plant, grape } = colors;
  function shade(hex, ratio) {
    return (
      '#' +
      hex
        .slice(1)
        .match(/../g)
        .map((v) =>
          Math.round(parseInt(v, 16) * ratio)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  }
  function draw(canvas, code, sim, angle, progress) {
    const ctx = canvas.getContext('2d'),
      rad = (angle * Math.PI) / 180,
      c = Math.cos(rad),
      s = Math.sin(rad);
    const v = sim.values,
      stage = sim.stage;
    const demand = v.quantity || 0,
      fill = demand ? Math.min(demand, v.capacity) / demand : 0;
    const amount = Math.round(Math.min(demand, v.capacity) * (1 - (v.loss || 0) / 100));
    const factor =
      v.quantity != null ? fill * (1 - v.loss / 100) : v.index != null ? v.index / 100 : v.connected;
    const alarm = sim.blocked || demand > v.capacity || (amount === 0 && v.quantity != null);
    const status = alarm ? red : stage >= 2 ? jade : gold;
    const phase = Math.min(1, progress / 3),
      fx = Math.sin(phase * Math.PI);
    const gradient = ctx.createLinearGradient(0, 0, 0, 530);
    gradient.addColorStop(0, '#0d2035');
    gradient.addColorStop(1, '#20485d');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 960, 540);
    const point = (x, y, z) => [480 + 56 * (x * c - y * s), 341 + 23 * (y * c + x * s) - 44 * z];
    function polygon(points, fill, edge = '#091f3438') {
      ctx.beginPath();
      points.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...point(...p)));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    function box(x, y, z, w, d, h, color) {
      const X = x + w,
        Y = y + d,
        Z = z + h;
      const side = s >= 0 ? X : x;
      polygon(
        [
          [side, y, z],
          [side, Y, z],
          [side, Y, Z],
          [side, y, Z],
        ],
        shade(color, 0.62),
      );
      polygon(
        [
          [x, Y, z],
          [X, Y, z],
          [X, Y, Z],
          [x, Y, Z],
        ],
        shade(color, 0.84),
      );
      polygon(
        [
          [x, y, Z],
          [X, y, Z],
          [X, Y, Z],
          [x, Y, Z],
        ],
        color,
      );
    }
    function disk(x, y, z, r, h, col) {
      const pts = Array.from({ length: 24 }, (_, i) => [
        x + Math.cos((i * Math.PI) / 12) * r,
        y + Math.sin((i * Math.PI) / 12) * r,
        z + h,
      ]);
      for (let i = 0; i < 24; i++) {
        const a = pts[i],
          b = pts[(i + 1) % 24],
          light = Math.sin(((i + 0.5) * Math.PI) / 12 + rad);
        if (light >= 0)
          polygon([a, b, [b[0], b[1], z], [a[0], a[1], z]], shade(col, 0.55 + light * 0.39), 'transparent');
      }
      polygon(pts, col);
    }
    function wheel(x, y, z, r) {
      for (const [ratio, col] of [
        [1, navy],
        [0.57, steel],
        [0.25, white],
      ]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(...point(x, y, z), r * 53 * ratio * c, r * 52 * ratio, -rad / 2, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    function crate(x, y, z, col = sand, w = 1.1) {
      box(x, y, z, w, 0.88, 0.82, col);
      box(x + w * 0.38, y, z + 0.82, w * 0.22, 0.88, 0.014, white);
      box(x + w * 0.38, y + 0.88, z + 0.38, w * 0.22, 0.01, 0.45, white);
    }
    function pv(x, y, z, w, d) {
      box(x, y, z, w, d, 0.13, white);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++)
          box(
            x + 0.03 + (w * i) / 5,
            y + 0.03 + (d * j) / 3,
            z + 0.14,
            w / 5 - 0.06,
            d / 3 - 0.06,
            0.03,
            (i + j) % 2 ? water : '#335cb4',
          );
    }
    function panel(x, y, z, w) {
      box(x, y, z, w, 0.06, 1, navy);
      box(x + 0.1, y + 0.07, z + 0.22, w - 0.2, 0.03, 0.22, steel);
      if (factor) box(x + 0.1, y + 0.11, z + 0.22, (w - 0.2) * factor, 0.03, 0.22, status);
      for (let i = 0; i < 3; i++)
        box(x + 0.12 + i * 0.29, y + 0.09, z + 0.64, 0.15, 0.03, 0.13, i < stage ? jade : ice);
    }
    function bottle(x, y, z, col) {
      disk(x, y, z, 0.19, 0.64, col);
      disk(x, y, z + 0.64, 0.09, 0.17, white);
    }
    function truck(x, y, z) {
      box(x, y, z, 2.7, 1.35, 0.56, gold);
      box(x + 1.45, y + 0.02, z + 0.55, 1.05, 1.31, 0.53, ice);
      box(x + 1.4, y, z + 1.07, 1.15, 1.35, 0.08, white);
      wheel(x + 0.54, y + 1.36, z, 0.28);
      wheel(x + 2.1, y + 1.36, z, 0.28);
    }
    for (let i = -12; i <= 12; i++) {
      polygon(
        [
          [i, -15, -0.5],
          [i + 0.012, -15, -0.5],
          [i + 0.012, 15, -0.5],
          [i, 15, -0.5],
        ],
        '#42728566',
        'transparent',
      );
      polygon(
        [
          [-15, i, -0.5],
          [15, i, -0.5],
          [15, i + 0.012, -0.5],
          [-15, i + 0.012, -0.5],
        ],
        '#42728566',
        'transparent',
      );
    }
    box(-5, -3, -0.48, 10, 6, 0.45, navy);
    box(-5, -3, -0.06, 10, 6, 0.15, code === 'fishing' ? water : '#95b0be');
    box(-5, 3, -0.35, 10, 0.04, 0.08, ice);
    const level = progress >= 3 ? 1 : fx;
    if (code === 'solar') {
      const lit = stage >= 3;
      box(-4, -2.3, 0.11, 5.7, 3.9, 2.8, white);
      box(-4.2, -2.5, 2.91, 6.1, 4.3, 0.2, steel);
      pv(-3.9, -2.1, 3.14, 5.5, 3.45);
      box(-3.55, 1.64, 0.13, 1.4, 0.1, 2.15, navy);
      for (let i = 0; i < 2; i++) {
        box(-1.7 + i * 1.6, 1.64, 1, 1.39, 0.1, 1.36, navy);
        box(-1.6 + i * 1.6, 1.75, 1.1, 1.19, 0.05, 1.16, lit ? gold : steel);
      }
      box(2.52, 0.52, 0.12, 1.9, 0.4, 3.5, navy);
      box(2.64, 0.95, 0.5, 1.66, 0.03, 2.85, lit ? jade : white);
      panel(2.69, 1, 1.52, 1.53);
      disk(3.45 - phase * 3, 1.97, 2.66, 0.3, 0.26, status);
    } else if (code === 'parking') {
      for (let j = 0; j < 3; j++) {
        const z = 0.1 + j * 1.65;
        box(-4, -2.3, z, 4.3, 3.7, 0.17, white);
        if (j === 0 || (j === 1 && factor > 0.4)) truck(-3.65, -1.38, z + 0.45);
      }
      for (const x of [-4, 0.15, 3.9]) box(x, 1.23, 0.1, 0.18, 0.18, 4.98, navy);
      box(-4, -2.3, 5.05, 8.1, 3.7, 0.16, steel);
      const z = 0.16 + (alarm ? 0 : Math.min(progress / 2, 1) * 3.28);
      box(0.5, -1.95, z, 3.25, 2.7, 0.17, gold);
      truck(0.68 - Math.max(0, progress - 2) * (alarm ? 0 : 4.25), -1.28, z + 0.46);
      panel(1.45, 1.34, 2.3, 2.1);
    } else if (code === 'print') {
      box(-2.15, -1.65, 0.1, 4.25, 2.85, 4.27, white);
      box(-2, -1.4, 4.37, 3.95, 2.3, 0.26, jade);
      panel(-1.6, 1.21, 2.76, 3.14);
      box(-1.68, 1.22, 1.45, 3.4, 0.05, 0.5, navy);
      box(-1.42, 1.3, 1.6, 2.8, 0.28 + 1.36 * level, 0.06, white);
      for (let i = 0; i < 6 * level; i++)
        box(-1.25, 1.49 + i * 0.21, 1.67, i === 0 ? 1 : 2.1, 0.07, 0.02, i === 0 ? jade : steel);
      box(-1.7, 1.22, 0.34, 3.4, 0.1, 0.66, steel);
      box(-0.55, 1.33, 0.73, 1.1, 0.1, 0.09, navy);
    } else if (code === 'lockers') {
      box(-3.95, -1.6, 0.1, 7.9, 2.1, 4.33, navy);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++) {
          const x = -3.85 + i * 1.55,
            z = 0.22 + j * 1.38;
          if (i === 2 && j === 2) {
            panel(x, 0.52, z, 1.45);
            continue;
          }
          if (i === 3 && j === 1 && stage > 0 && stage < 3) {
            box(x, 0.57, z, 0.11, 1.3, 1.23, jade);
            crate(x + 0.15, 0.34 + fx * 0.86, z + 0.1);
            continue;
          }
          box(x, 0.53, z, 1.45, 0.12, 1.27, (i + j) % 3 ? white : water);
          box(x + 1.16, 0.68, z + 0.5, 0.15, 0.03, 0.22, i * 3 + j < factor * 15 ? jade : gold);
        }
    } else if (code === 'kitchen') {
      box(-4, -2.5, 0.1, 8, 0.2, 3.55, white);
      box(-3.5, -2, 3.4, 3, 1.65, 0.45, steel);
      box(-2.65, -2, 3.85, 1.3, 1, 1.1, navy);
      box(-3.8, -2, 0.1, 7.6, 2.3, 1.45, steel);
      box(-3.9, -2, 1.55, 7.8, 2.4, 0.15, white);
      for (let i = 0; i < 3; i++) {
        let x = -2.8 + i * 1.46;
        disk(x, -0.73, 1.71, 0.6, 0.1, navy);
        disk(x, -0.73, 1.83, 0.5, 0.62, i === 0 ? gold : steel);
        disk(x, -0.73, 2.46, 0.46, 0.04, i < factor * 3 ? jade : navy);
        if (stage && i < factor * 3)
          for (let j = 0; j < 3; j++)
            disk(x + j * 0.13, -0.73, 2.7 + j * 0.22 + fx * 0.24, 0.08, 0.09, white);
      }
      panel(1.2, 0.34, 0.28, 2.23);
      box(-2.3, 1.2, 0.1, 5.6, 1.2, 1.32, sand);
      for (let i = 0; i < 4; i++) {
        disk(-1.6 + i * 1.3, 1.8, 1.42, 0.47, 0.11, white);
        if (i < phase * 4) disk(-1.6 + i * 1.3, 1.8, 1.54, 0.29, 0.2, plant);
      }
    } else if (code === 'power' || code === 'carts') {
      const cart = code === 'carts',
        x = -3 + phase * 1.65;
      box(x, -1.42, 0.64, 4.6, 2.54, 1.7, cart ? jade : white);
      for (const pos of [0.65, 3.91]) wheel(x + pos, 1.14, 0.7, 0.61);
      panel(x + 1.1, 1.15, 1, 2.48);
      if (cart) {
        for (const p of [0.08, 4.42]) box(x + p, -0.08, 2.33, 0.11, 0.12, 1.64, steel);
        for (let i = 0; i < 7; i++) bottle(x + 0.45 + i * 0.58, 0.4, 2.35, i % 2 ? gold : ice);
        pv(x - 0.27, -1.88, 3.97, 5.08, 3.05);
      } else {
        pv(x - 0.25, -1.66, 2.35, 5.1, 3.06);
        box(3.47, 0.3, 0.1, 0.13, 0.12, 3, steel);
        disk(3.54, 0.36, 3.1, 0.46, 0.63, stage > 1 ? gold : navy);
      }
    } else if (code === 'roofs') {
      box(-3.4, -2.1, 0.1, 6.8, 4.2, 2.81, sand);
      for (const x of [-2.73, 1.66]) box(x, 2.12, 1, 1.14, 0.1, 1.35, water);
      box(-0.65, 2.12, 0.1, 1.3, 0.1, 2.13, navy);
      box(-3.6, -2.3, 2.92, 7.2, 4.6, 0.2, '#b75d41');
      let w = (0.1 + 0.9 * phase * factor) * 7.2;
      box(-3.6, -2.3, 3.13, w, 4.6, 0.05, white);
      box(w - 3.76, -2.23, 3.22, 0.32, 4.45, 0.28, jade);
      disk(-3, -2, 4.53, 0.53, 0.35, gold);
    } else if (code === 'fishing') {
      for (let i = 0; i < 6; i++) box(-4.9 + i * 1.55, -2.43, 0.1, 0.76, 0.13, 0.06, ice);
      for (let i = 0; i < 3; i++) {
        let x = -4 + i * 2.85,
          y = (i % 2 ? 1.05 : -1.29) + fx * 0.41;
        box(x, y, 0.21, 2.32, 1.01, 0.48, i === 0 ? gold : white);
        box(x + 0.35, y + 0.24, 0.69, 0.87, 0.62, 0.58, navy);
        box(x + 1.26, y + 0.47, 0.69, 0.065, 0.085, 1.8, steel);
        box(x + 1.31, y + 0.48, 2.16, 0.69, 0.09, 0.31, status);
      }
      for (let j = 0; j < 5; j++)
        box(3.95, 1.65, 0.12 + j * 0.61, 0.39, 0.42, 0.56, j * 20 < v.index ? ice : navy);
    } else if (code === 'takaful' || code === 'climate' || code === 'field') {
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++) {
          const x = -4.3 + i * 1.54,
            y = -2.56 + j * 1.28;
          box(x, y, 0.11, 1.4, 1.16, 0.12, i < factor * 5 ? plant : sand);
          if ((j + i) % 2 === 0) {
            disk(x + 0.61, y + 0.55, 0.21, 0.1, 0.56, '#916845');
            disk(x + 0.61, y + 0.55, 0.74, 0.36, 0.38 + factor * 0.65, i < factor * 5 ? jade : gold);
          }
        }
      box(3.35, 0, 0.1, 0.22, 0.22, 3.22, navy);
      panel(2.21, 0.24, 2.34, 2.52);
      if (code !== 'field') disk(-2, 2, 0.26, 0.67, 0.05 + Math.min(v.reserve / 500000, 1) * 1.2, gold);
    } else if (sim.model === 'subscription' && !['print', 'buying'].includes(code)) {
      // Subscriptions move from registration to activation, usage and billing.
      for (let i = 0; i < 3; i++) {
        const x = -4.48 + i * 3.14;
        const live = stage > i;
        box(x, -1.4, 0.11, 2.6, 0.44, 3.6, navy);
        box(x + 0.14, -0.95, 0.4, 2.32, 0.05, 3.05, white);
        box(x + 0.24, -0.85, 2.84, 2.12, 0.05, 0.49, live ? jade : steel);
        for (let j = 0; j < 3; j++)
          box(
            x + 0.32 + j * 0.65,
            -0.8,
            0.64,
            0.45,
            0.08,
            0.24 + (live ? factor : 0) * (0.6 + j * 0.6),
            live ? water : ice,
          );
        disk(x + 1.3, 1.2, 0.1, 0.61, 0.18, live ? jade : steel);
      }
      disk(-3.2 + 6.28 * phase, 1.22, 0.36 + fx * 0.68, 0.4, 0.15, gold);
    } else if (['care', 'book', 'bank', 'star'].includes(code) && sim.model === 'service') {
      const accent = { care: jade, book: water, bank: gold, star: grape }[code];
      box(-3.8, -2.35, 0.12, 7.6, 0.5, 3.85, navy);
      panel(-1.4, -1.78, 2.15, 3.96);
      box(-3.52, -1.76, 1.69, 1.82, 0.18, 1.82, white);
      if (code === 'care') {
        box(-2.83, -1.53, 1.94, 0.43, 0.12, 1.31, accent);
        box(-3.28, -1.52, 2.39, 1.33, 0.13, 0.43, accent);
      } else {
        for (let j = 0; j < 4; j++)
          box(-3.3 + j * 0.36, -1.5, 1.93, 0.26, 0.1, code === 'book' ? 1.3 : 0.36 + 0.3 * j, accent);
      }
      box(-3.58, -0.91, 0.16, 7.16, 1.04, 1.18, accent);
      box(-3.75, -1, 1.34, 7.5, 1.32, 0.14, white);
      for (let i = 0; i < 3; i++) {
        const x = -2.46 + 2.44 * i;
        disk(x, 1.51, 0.12, 0.77, 0.16, i < stage ? jade : steel);
        if (code === 'bank') {
          for (let j = 0; j < 2 + Math.floor(6 * phase); j++) disk(x, -0.31, 1.5 + j * 0.11, 0.34, 0.1, gold);
        } else if (code === 'book') {
          for (let j = 0; j < 3; j++)
            box(x - 0.45, -0.62, 1.49 + j * 0.16, 0.91, 0.68, 0.15, [ice, grape, gold][j]);
        } else box(x - 0.42, -0.63, 1.5, 0.8, 0.59, 0.1, i < stage ? jade : ice);
      }
      const x = -2.46 + 4.92 * phase;
      box(x - 0.47, 1.02, 0.3 + fx * 0.42, 0.94, 0.87, 0.13, white);
      disk(x, 1.46, 0.46 + fx * 0.42, 0.23, 0.07, status);
    } else if (code === 'mobile') {
      for (const x of [-3.36, 1.15]) {
        box(x, -0.36, 0.1, 2.36, 0.53, 4.56, navy);
        box(x + 0.13, 0.19, 0.53, 2.09, 0.05, 3.78, white);
        for (let i = 0; i < 7; i++)
          for (let j = 0; j < 7; j++)
            if ((i * i + 3 * j + i * j) % 7 < 3)
              box(x + 0.32 + i * 0.25, 0.25, 1.94 + j * 0.25, 0.23, 0.02, 0.22, navy);
        box(x + 0.32, 0.27, 0.86, 1.76, 0.03, 0.58, status);
      }
      disk(-1 + 2 * (sim.blocked ? 0 : Math.min(phase, 1)), 0.45, 2.4, 0.33, 0.35, status);
    } else if (code === 'buying' || code === 'route' || sim.model === 'delivery') {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++)
          crate(-4 + i * 1.35, -1.83, 0.1 + j * 0.84, i === 0 ? plant : i === 1 ? gold : sand);
      const x = -2 + phase * 3.95;
      truck(x, 1, 0.46);
      if (stage) crate(x + 0.18, 1.22, 1.04, jade);
    } else {
      const col = { cycle: jade, wool: white, carbon: '#354155', shells: sand, usage: gold }[code] || grape;
      if (code === 'carbon') {
        disk(-2.38, -1, 0.1, 1.18, 2.82, steel);
        disk(-2.38, -1, 2.92, 1, 0.24, navy);
        disk(-2.38, -1, 3.16, 0.41, 1.21, steel);
      } else if (code === 'cycle') {
        box(-3.6, -2, 0.1, 2.34, 2, 2.01, jade);
        for (let i = 0; i < 5; i++) bottle(-3.33 + i * 0.41, -1.2, 2.12, i % 2 ? ice : water);
      } else if (code === 'wool') {
        for (let i = 0; i < 4; i++) disk(-3 + i * 0.59, -1.26, 0.15, 0.66, 1.43, white);
      } else {
        box(-3.86, -2.01, 0.1, 2.1, 2.34, 2.5, col);
        panel(-3.65, 0.36, 1.18, 1.67);
      }
      box(-4, 0.61, 0.59, 8, 1.45, 0.42, navy);
      for (let i = 0; i < 10; i++) wheel(-3.61 + i * 0.79, 2.07, 0.78, 0.22);
      box(-0.47, 0.16, 0.1, 0.37, 0.36, 3.6, steel);
      box(-0.9, 0.15, 3.69, 1.9, 2.11, 0.36, col);
      box(-0.35, 0.96, 2.61 - fx * 0.98, 0.81, 0.77, 1 + fx * 0.98, steel);
      box(-0.63, 0.62, 2.34 - fx * 0.98, 1.4, 1.4, 0.28, col);
      for (let i = 0; i < 4; i++) {
        const x = -3.83 + ((i * 1.79 + phase * 3.52) % 7.15);
        if (code === 'carbon') disk(x + 0.42, 1.34, 1.03, 0.36, 0.31, col);
        else if (code === 'shells')
          for (let j = 0; j < 2; j++) box(x, 0.81 + j * 0.52, 1.04, 0.93, 0.47, 0.31, col);
        else box(x, 0.72, 1.04, 1.17, 1.16, code === 'wool' ? 0.17 : 0.42, col);
      }
    }
  }
  function mount(host, p, sim, ar) {
    if (!host) return;
    const t = (fr, a) => (ar ? a : fr);
    const canvas = host.querySelector('canvas'),
      slider = host.querySelector('[type=range]');
    const feedback = host.querySelector('[data-live]');
    const code = p.idea?.code || ResearchModel.identity(p).sector;
    let current = sim,
      frame;
    function update(next, animate = false) {
      cancelAnimationFrame(frame);
      current = next;
      const v = next.values,
        stage = next.stage;
      const value =
        'quantity' in v
          ? Math.round(Math.min(v.quantity, v.capacity) * (1 - v.loss / 100))
          : (v.index ?? v.ticket);
      const label =
        'quantity' in v
          ? t('Unités facturables', 'وحدات قابلة للفوترة')
          : 'index' in v
            ? t('Indice', 'المؤشر')
            : t('Montant MRU', 'المبلغ بالأوقية');
      host.querySelector('output').textContent =
        label +
        ' · ' +
        format.format(value) +
        '   /   ' +
        (next.blocked || stage >= 2 ? next.outcome : t('Étape', 'المرحلة') + ' ' + stage);
      if (feedback) {
        feedback.textContent = next.blocked ? next.outcome : next.ledger[Math.min(3, next.maxStage) - 1];
        feedback.classList.toggle('mr-risk', next.blocked || v.quantity > v.capacity);
      }
      const button = host.querySelector('[data-step]');
      button.disabled = stage >= next.maxStage;
      button.textContent =
        next.steps[stage] && !button.disabled
          ? next.steps[stage]
          : stage < next.steps.length
            ? next.outcome
            : t('Terminé', 'اكتمل');
      const start = performance.now();
      function paint(time) {
        if (!host.isConnected) return;
        const ratio =
          animate && stage && !matchMedia('(prefers-reduced-motion: reduce)').matches
            ? Math.min(1, Math.max(0, (time - start) / 460))
            : 1;
        draw(canvas, code, next, Number(slider.value), Math.max(0, stage - 1 + (1 - (1 - ratio) ** 3)));
        if (ratio < 1) frame = requestAnimationFrame(paint);
      }
      paint(start);
    }
    slider.addEventListener('input', () => update(current));
    host.querySelector('[data-step]').onclick = () => document.getElementById('simulation')?.requestSubmit();
    host.querySelector('[data-challenge]').onclick = () => {
      const f = document.getElementById('simulation'),
        v = current.values;
      const field = 'connected' in v ? 'connected' : 'index' in v ? 'index' : 'capacity';
      const control = f.elements[field];
      control.value =
        field === 'connected'
          ? 1 - v.connected
          : field === 'index'
            ? v.index > 0
              ? 0
              : 100
            : v.capacity >= v.quantity
              ? Math.floor(v.quantity * 0.55)
              : v.quantity;
      control.dispatchEvent(new Event('input', { bubbles: true }));
    };
    host.renderScene = update;
    update(sim, true);
  }
  function story(host, p, ar) {
    const solar = p.kind === 'solar',
      lang = ar ? 'ar' : 'fr',
      t = (fr, a) => (ar ? a : fr);
    const subject = ResearchModel.labelsFor(p, lang),
      topic = mrTopic(p);
    const code = ResearchModel.identity(p).sector;
    const canvas = host.querySelector('canvas'),
      play = host.querySelector('[data-play]'),
      bar = host.querySelector('input');
    const caption = host.querySelector('[data-caption]'),
      chapter = host.querySelector('[data-chapter-name]'),
      clock = host.querySelector('time');
    const sim = solar
      ? { values: { connected: 1 }, maxStage: 3, steps: [], ledger: [] }
      : ResearchModel.simulator(p, lang);
    const scenario = t('Exemple simulé', 'مثال محاكى');
    const labels = [
      t('Le problème', 'المشكلة'),
      t('La solution', 'الحل'),
      t('En pratique', 'كيف يعمل؟'),
      scenario,
    ];
    const sentences = [
      p.kind === 'custom' && !p.idea && p.problem ? p.problem : topic[ar ? 2 : 1],
      subject.offer,
      solar
        ? t(
            'Le client règle une échéance par téléphone. La confirmation débloque le contrôleur du kit.',
            'يسدّد العميل قسطًا بالهاتف. عند تأكيد الدفع يفعّل المتحكم النظام الشمسي.',
          )
        : p.kind === 'custom' && !p.idea
          ? sim.steps.join(' · ')
          : t('Critère à tester : ', 'معيار التجربة هو ') + topic[ar ? 6 : 5] + '.',
      solar
        ? t(
            'Le logement est éclairé. Sans confirmation, le contrat reste en attente.',
            'تعمل إنارة المنزل. تبقى عملية التفعيل معلّقة إذا لم تتأكد الدفعة.',
          )
        : [sim.outcome, sim.ledger[Math.min(3, sim.maxStage) - 1]].join(' · '),
    ];
    const duration = 24;
    let elapsed = 0,
      raf = 0,
      then = 0,
      previous = -1,
      playing = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function paint() {
      const idx = Math.min(3, Math.floor(elapsed / 6));
      if (previous !== idx) {
        chapter.textContent = '0' + (idx + 1) + ' / 04   ·   ' + labels[idx];
        caption.textContent = sentences[idx];
        previous = idx;
      }
      const progress = Math.min(3, Math.max(0, (elapsed - 3) / 5));
      const phase = reduced ? idx : progress;
      const stage = Math.min(Math.floor(phase), sim.maxStage);
      const tilt = reduced ? 20 : 17 + 14 * Math.sin(elapsed / 4);
      draw(canvas, code, { ...sim, stage }, tilt, Math.min(phase, sim.maxStage));
      clock.textContent = '0:' + String(Math.floor(elapsed)).padStart(2, '0') + ' / 0:24';
      bar.value = elapsed;
    }
    function stop() {
      playing = false;
      cancelAnimationFrame(raf);
      play.textContent = elapsed >= duration ? t('↻ Revoir', '↻ إعادة العرض') : t('▶ Lecture', '▶ تشغيل');
    }
    function tick(now) {
      if (!host.isConnected || document.hidden || !playing) return stop();
      if (now - then >= 41) {
        elapsed = Math.min(duration, elapsed + (now - then) / 1000);
        then = now;
        paint();
      }
      if (elapsed >= duration) return stop();
      raf = requestAnimationFrame(tick);
    }
    play.onclick = () => {
      if (playing) return stop();
      if (elapsed >= duration) elapsed = 0;
      playing = true;
      then = performance.now();
      play.textContent = t('Ⅱ Pause', 'Ⅱ إيقاف مؤقت');
      raf = requestAnimationFrame(tick);
    };
    bar.oninput = () => {
      elapsed = Number(bar.value);
      stop();
      paint();
    };
    host.querySelectorAll('[data-jump]').forEach(
      (b, i) =>
        (b.onclick = () => {
          elapsed = i * 6;
          stop();
          paint();
        }),
    );
    paint();
    stop();
  }
  window.MachrouiScene = { mount, story };
})();
