export function playground() {
  const $ = (q) => document.querySelector(q),
    field = $("#field"),
    colors = ["#41ddff", "#ff83be"];
  let points = [],
    epoch,
    model,
    history,
    interval,
    cls = 0;
  const sigmoid = (v) => 1 / (1 + Math.exp(-v));
  function random(seed) {
    return () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  }
  function classifier(hidden) {
    const rand = random(371);
    let w = Array.from({ length: hidden }, () =>
        Array.from({ length: 4 }, () => rand() * 3 - 1.5),
      ),
      b = 0,
      lx = 0,
      ly = 0;
    function predict(x, y) {
      let score = b + x * lx + y * ly;
      for (let k of w) score += k[3] * Math.tanh(k[0] * x + k[1] * y + k[2]);
      return sigmoid(score);
    }
    function train(data, lr) {
      let grad = w.map(() => [0, 0, 0, 0]),
        db = 0,
        dx = 0,
        dy = 0;
      for (let [x, y, c] of data) {
        const err = ((predict(x, y) - c) * lr) / data.length;
        db += err;
        if (!hidden) {
          dx += err * x;
          dy += err * y;
        }
        w.forEach(([u, v, a, z], i) => {
          let h = Math.tanh(u * x + v * y + a),
            d = err * z * (1 - h * h);
          grad[i][0] += d * x;
          grad[i][1] += d * y;
          grad[i][2] += d;
          grad[i][3] += err * h;
        });
      }
      b -= db;
      lx -= dx;
      ly -= dy;
      w.forEach((k, i) => k.forEach((_, j) => (k[j] -= grad[i][j])));
    }
    return { predict, train };
  }
  function knn(data) {
    return (x, y) => {
      let best = [Infinity, Infinity, Infinity],
        votes = [0, 0, 0];
      for (let [u, v, c] of data) {
        let d = (x - u) ** 2 + (y - v) ** 2;
        if (d >= best[2]) continue;
        let j = 2;
        while (j > 0 && d < best[j - 1]) {
          best[j] = best[j - 1];
          votes[j] = votes[j - 1];
          j--;
        }
        best[j] = d;
        votes[j] = c;
      }
      return (votes[0] + votes[1] + votes[2]) / 3;
    };
  }
  function metric(predict, data) {
    let good = 0,
      loss = 0;
    for (let [x, y, c] of data) {
      let p = predict(x, y);
      good += Number(p >= 0.5 === !!c);
      loss -= Math.log(Math.max(1e-10, c ? p : 1 - p));
    }
    return {
      acc: data.length ? ((100 * good) / data.length).toFixed(1) + "%" : "–",
      loss: loss / (data.length || 1),
    };
  }
  function plot(canvas, predict, data, test = []) {
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#101830";
    ctx.fillRect(0, 0, 480, 480);
    if (predict)
      for (let i = 0; i < 80; i++)
        for (let j = 0; j < 80; j++) {
          const p = predict((i + 0.5) / 40 - 1, (j + 0.5) / 40 - 1);
          ctx.globalAlpha = 0.09 + 0.32 * Math.abs(2 * p - 1);
          ctx.fillStyle = colors[+(p >= 0.5)];
          ctx.fillRect(i * 6, j * 6, 6, 6);
        }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff14";
    for (let i = 0; i < 480; i += 48) {
      ctx.fillRect(i, 0, 1, 480);
      ctx.fillRect(0, i, 480, 1);
    }
    for (let [x, y, c] of data.concat(test)) {
      ctx.fillStyle = colors[c];
      ctx.strokeStyle = "#101427";
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (c) ctx.arc(x * 240 + 240, y * 240 + 240, 6, 0, 7);
      else ctx.rect(x * 240 + 234, y * 240 + 234, 12, 12);
      ctx.fill();
      ctx.stroke();
    }
    for (let [x, y] of test) {
      ctx.beginPath();
      ctx.arc(x * 240 + 240, y * 240 + 240, 10, 0, 7);
      ctx.strokeStyle = "white";
      ctx.stroke();
    }
  }
  function draw() {
    let { acc, loss } = metric(model.predict, points);
    plot(field, epoch ? model.predict : null, points);
    $("#counts").textContent =
      `${points.length} titik · A (kotak) ${points.filter((x) => !x[2]).length} · B (bulat) ${points.filter((x) => x[2]).length}`;
    $("dl").innerHTML =
      `<dt>Epoch</dt><dd>${epoch}</dd><dt>Akurasi latih</dt><dd>${acc}</dd><dt>Loss</dt><dd>${points.length ? loss.toFixed(4) : "–"}</dd>`;
    const g = $("#loss").getContext("2d");
    g.clearRect(0, 0, 480, 220);
    g.strokeStyle = colors[0];
    g.lineWidth = 4;
    g.beginPath();
    let peak = Math.max(0.01, ...history);
    history.forEach((v, j) =>
      g.lineTo(
        (j * 476) / Math.max(10, history.length - 1) + 2,
        211 - (200 * v) / peak,
      ),
    );
    g.stroke();
  }
  function stop() {
    clearInterval(interval);
    interval = null;
    $("#train").textContent = epoch ? "Lanjut training" : "Mulai training";
  }
  function reset() {
    epoch = 0;
    stop();
    model = classifier(12);
    history = [metric(model.predict, points).loss];
    $("#message").textContent = "";
    draw();
  }
  function preset() {
    let rand = random(227),
      p = $("#pattern").selectedIndex;
    points = [];
    if (p < 3)
      for (let i = 0; i < 120; i++) {
        let x = rand() * 1.84 - 0.92,
          y = rand() * 1.84 - 0.92;
        points.push([
          x,
          y,
          +(p === 0
            ? x * x + y * y < 0.53
            : p === 1
              ? x * y > 0
              : y > x * 0.74 + 0.07),
        ]);
      }
    reset();
  }
  function custom() {
    $("#pattern").selectedIndex = 3;
    reset();
  }
  $("#pattern").onchange = preset;
  $("#empty").onclick = () => {
    points = [];
    custom();
  };
  $("#back").onclick = () => {
    points.pop();
    custom();
  };
  $("#rate").onchange = $("#restart").onclick = reset;
  for (let i = 0; i < 2; i++)
    $(["#blue", "#pink"][i]).onclick = () => {
      cls = i;
      $("#blue").setAttribute("aria-pressed", !i);
      $("#pink").setAttribute("aria-pressed", !!i);
    };
  field.onclick = (e) => {
    if (points.length >= 500) {
      $("#message").textContent = "Maksimal 500 titik.";
      return;
    }
    let r = field.getBoundingClientRect();
    points.push([
      (2 * (e.clientX - r.left)) / r.width - 1,
      (2 * (e.clientY - r.top)) / r.height - 1,
      cls,
    ]);
    custom();
  };
  function valid() {
    if (!points.some((p) => p[2]) || !points.some((p) => !p[2])) {
      $("#message").textContent = "Tambahkan titik kelas A dan B dulu.";
      return false;
    }
    if (epoch >= 1500) {
      stop();
      $("#message").textContent =
        "Selesai pada 1.500 epoch. Reset untuk mencoba lagi.";
      return false;
    }
    return true;
  }
  function step() {
    if (!valid()) return;
    model.train(points, +$("#rate").value);
    epoch++;
    history.push(metric(model.predict, points).loss);
    draw();
  }
  $("#step").onclick = () => {
    stop();
    step();
  };
  $("#train").onclick = () => {
    if (interval) return stop();
    if (valid()) {
      interval = setInterval(step, 55);
      $("#train").textContent = "Jeda training";
    }
  };
  function compare() {
    const rand = random(751),
      data = [],
      test = [];
    const target = $("#compare");
    target.innerHTML = "";
    for (let cls of [0, 1]) {
      let subset = points.filter((a) => a[2] === cls);
      if (subset.length < 5) {
        $("#method").textContent =
          "Buat minimal 5 titik per kelas di Playground untuk perbandingan.";
        return;
      }
      for (let j = subset.length - 1; j > 0; j--) {
        let k = Math.floor(rand() * (j + 1));
        [subset[j], subset[k]] = [subset[k], subset[j]];
      }
      test.push(...subset.splice(0, Math.round(subset.length / 5)));
      data.push(...subset);
    }
    const models = [classifier(0), classifier(12)];
    for (let m of models)
      for (let i = 0; i < 400; i++) m.train(data, +$("#rate").value);
    const fns = [...models.map((m) => m.predict), knn(data)];
    $("#method").textContent =
      `${data.length} titik latih dan ${test.length} titik uji (lingkaran putih), dibagi per kelas. Regresi dan MLP memakai 400 epoch dengan learning rate ${$("#rate").value}. KNN memakai tiga tetangga. Skor ini hanya berlaku untuk pembagian data ini.`;
    fns.forEach((fn, i) => {
      const el = document.createElement("article");
      el.innerHTML = `<h2>${["Regresi logistik", "MLP · 12 neuron", "KNN · k = 3"][i]}</h2><canvas class="plot" width="480" height="480"></canvas><h3>Akurasi uji · ${metric(fn, test).acc}</h3><p>Akurasi latih · ${metric(fn, data).acc}</p>`;
      target.append(el);
      plot(el.querySelector("canvas"), fn, data, test);
    });
  }
  preset();
  return {
    show(page) {
      if (page !== "playground") stop();
      if (page === "banding") compare();
    },
  };
}
