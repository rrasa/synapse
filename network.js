import { icons } from "./icons.js";
export function network() {
  const $ = (q) => document.querySelector(q),
    canvas = $("#graph"),
    ctx = canvas.getContext("2d");
  const colors = ["#3aeaff", "#6e96ff", "#bd78ff", "#fa93cc"];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let pause = reduced.matches,
    visible = false,
    width = 0,
    height = 0,
    yaw = 0.33,
    tilt = -0.135,
    drag,
    last = 0,
    time = 0,
    dirty = true,
    frame = 0;
  let seed = 37;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const stars = Array.from({ length: 130 }, () => [rand(), rand(), rand()]);
  const layers = [
    [7, 14],
    [4, 16],
    [3, 11],
    [1, 10],
  ].map(([cols, rows], i) =>
    Array.from({ length: i === 2 ? 32 : rows * cols }, (_, j) => ({
      x: (i - 1.5) * 1.18,
      y: ((j % rows) / (rows - 1) - 0.5) * [2.31, 2.7, 2.2, 1.9][i],
      z:
        cols === 1
          ? 0
          : (Math.floor(j / rows) / (cols - 1) - 0.5) *
            [1.55, 1.42, 1.25, 0][i],
      a: 0,
      i,
      j,
    })),
  );
  const edges = [];
  layers.slice(0, 3).forEach((layer, i) =>
    layer.forEach((a, k) => {
      for (let j = 0; j < (i === 2 ? 5 : 4); j++) {
        const target = layers[i + 1],
          b = target[Math.floor(rand() * target.length)];
        edges.push({ a, b, t: rand(), pulse: rand() < 0.12 });
      }
    }),
  );
  const glow = colors.map((c) => {
    const el = document.createElement("canvas");
    el.width = el.height = 96;
    const p = el.getContext("2d"),
      g = p.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, "white");
    g.addColorStop(0.12, c);
    g.addColorStop(0.25, c + "80");
    g.addColorStop(0.55, c + "26");
    g.addColorStop(1, c + "00");
    p.fillStyle = g;
    p.fillRect(0, 0, 96, 96);
    return el;
  });
  $("#layers").innerHTML = ["Input", "Hidden 1", "Hidden 2", "Output"]
    .map(
      (name, i) =>
        `<div style="color:${colors[i]}">${name}<span>${[784, 64, 32, 10][i]} neuron</span></div>`,
    )
    .join("");
  function project(a, angle) {
    let x = a.x * Math.cos(angle) + a.z * Math.sin(angle),
      z = a.z * Math.cos(angle) - a.x * Math.sin(angle);
    let y = a.y * Math.cos(tilt) - z * Math.sin(tilt);
    a.depth = z * Math.cos(tilt) + a.y * Math.sin(tilt);
    let k = 10 / (10 - a.depth);
    a.u = width * (0.505 + x * 0.222 * k);
    a.v = height * (0.5 + y * 0.292 * k);
    a.k = k;
  }
  function render() {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const angle = yaw + (pause ? 0 : 0.06 * Math.sin(time * 0.65));
    ctx.fillStyle = "#89c7ff";
    for (let [x, y, s] of stars) {
      ctx.globalAlpha = 0.22 + 0.18 * Math.sin(s * 14 + time * 2);
      ctx.beginPath();
      ctx.arc(
        x * width,
        (y * height + time * s * 3) % height,
        s * 1.45 + 0.23,
        0,
        7,
      );
      ctx.fill();
    }
    const points = layers.flat();
    for (const p of points) project(p, angle);
    const gradients = colors.slice(0, 3).map((c, i) => {
      const g = ctx.createLinearGradient(
        width * (i * 0.25 + 0.12),
        0,
        width * (i * 0.25 + 0.37),
        0,
      );
      g.addColorStop(0, c);
      g.addColorStop(1, colors[i + 1]);
      return g;
    });
    ctx.globalCompositeOperation = "lighter";
    for (let { a, b, t, pulse } of edges) {
      const alpha = Math.sqrt(a.a * b.a);
      ctx.strokeStyle = gradients[a.i];
      ctx.lineWidth = 0.64 + alpha * 0.65;
      ctx.globalAlpha =
        0.055 + alpha * 0.32 + (b.i === 3 && b.a > 0.5 ? 0.17 : 0);
      ctx.beginPath();
      ctx.moveTo(a.u, a.v);
      ctx.lineTo(b.u, b.v);
      ctx.stroke();
      if (pulse) {
        const f = (time * 0.4 + t) % 1;
        const x = a.u + (b.u - a.u) * f,
          y = a.v + (b.v - a.v) * f;
        ctx.globalAlpha = 0.55 + alpha * 0.45;
        ctx.drawImage(glow[a.i], x - 6, y - 6, 12, 12);
      }
    }
    const size = Math.max(0.68, Math.min(1.35, width / 540));
    for (const p of points.sort((a, b) => a.depth - b.depth)) {
      const r =
        (p.i === 0 ? 2.1 : p.i === 3 ? 4.5 : 3.45) *
        size *
        p.k *
        (0.88 + p.a * 0.52);
      ctx.globalAlpha = 0.44 + p.a * 0.55;
      ctx.drawImage(glow[p.i], p.u - 5 * r, p.v - 5 * r, 10 * r, 10 * r);
      ctx.fillStyle = colors[p.i];
      ctx.globalAlpha = 0.66 + p.a * 0.33;
      ctx.beginPath();
      ctx.arc(p.u, p.v, r, 0, 7);
      ctx.fill();
      if (p.i === 3) {
        ctx.font = "bold " + Math.max(11, 13 * size) + "px monospace";
        ctx.fillStyle = p.a > 0.5 ? "#fff" : "#dbbcde";
        ctx.fillText(String(p.j), p.u + 12, p.v + 4);
        if (p.a > 0.5) {
          ctx.strokeStyle = colors[3];
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(p.u, p.v, r + 5, 0, 7);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  function request() {
    dirty = true;
    if (!frame && visible && !document.hidden)
      frame = requestAnimationFrame(loop);
  }
  function loop(t) {
    frame = 0;
    if (!visible || document.hidden) return;
    if (dirty || t - last > 32) {
      if (!pause) time += Math.min(60, t - last) / 1000;
      last = t;
      render();
      dirty = false;
    }
    if (!pause) frame = requestAnimationFrame(loop);
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const d = Math.min(devicePixelRatio, 2);
    canvas.width = width * d;
    canvas.height = height * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (!visible) render();
    request();
  }
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    request();
  }).observe(canvas);
  document.addEventListener("visibilitychange", request);
  function rotate(x, y) {
    yaw += x;
    tilt = Math.max(-1, Math.min(1, tilt + y));
    request();
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      rotate((e.clientX - drag[0]) * 0.008, (e.clientY - drag[1]) * 0.007);
      drag = [e.clientX, e.clientY];
    }
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onkeydown = (e) => {
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      rotate(
        (e.key === "ArrowRight") * 0.1 - (e.key === "ArrowLeft") * 0.1,
        (e.key === "ArrowDown") * 0.1 - (e.key === "ArrowUp") * 0.1,
      );
    }
  };
  canvas.ondblclick = () => {
    yaw = 0.33;
    tilt = -0.135;
    request();
  };
  function control() {
    $("#pause").innerHTML =
      '<i data-lucide="' + (pause ? "play" : "pause") + '"></i>';
    $("#pause").setAttribute(
      "aria-label",
      pause ? "Putar animasi" : "Jeda animasi",
    );
    icons();
    request();
  }
  control();
  $("#pause").onclick = () => {
    pause = !pause;
    control();
  };
  reduced.onchange = () => {
    pause = reduced.matches;
    control();
  };
  function toggle() {
    const full = $(".network").classList.toggle("expanded");
    $("#full").innerHTML =
      '<i data-lucide="' + (full ? "minimize" : "maximize") + '"></i>';
    $("#full").title = full ? "Perkecil" : "Perbesar";
    $("#full").setAttribute("aria-label", $("#full").title);
    document.body.style.overflow = full ? "hidden" : "";
    icons();
    resize();
  }
  $("#full").onclick = toggle;
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $(".expanded")) toggle();
  });
  window.addEventListener("hashchange", () => {
    if ($(".expanded")) toggle();
  });
  return {
    resize,
    update(values) {
      layers.forEach((l, i) => {
        let v = values[i],
          max = v ? Math.max(0.01, ...v) : 1;
        for (let p of l) {
          p.a = 0;
          if (!v) continue;
          if (i === 0) {
            let x = Math.floor(p.j / 14) * 4,
              y = (p.j % 14) * 2;
            for (let dx = 0; dx < 4; dx++)
              for (let dy = 0; dy < 2; dy++)
                p.a = Math.max(p.a, v[x + dx + (y + dy) * 28]);
          } else p.a = i === 3 ? v[p.j] : Math.sqrt(v[p.j] / max);
        }
      });
      request();
    },
  };
}
