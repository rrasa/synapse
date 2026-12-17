import { icons } from "./icons.js";
import { network } from "./network.js";
import { playground } from "./play.js";
const $ = (q) => document.querySelector(q);
const pad = $("#pad"),
  ctx = pad.getContext("2d", { willReadFrequently: true });
const digit = document.createElement("canvas");
digit.width = digit.height = 28;
const dc = digit.getContext("2d", { willReadFrequently: true });
let weights,
  strokes = [],
  active = false;
const graph = network();
const bar = $("#bars");
bar.innerHTML = Array.from(
  { length: 10 },
  (_, i) => `<div><b>${i}</b><em><i></i></em><span>0%</span></div>`,
).join("");
function infer() {
  const data = ctx.getImageData(0, 0, 336, 336).data;
  let x0 = 336,
    x1 = 0,
    y0 = 336,
    y1 = 0,
    sx = 0,
    sy = 0,
    total = 0;
  for (let k = 0; k < 336 * 336; k++) {
    const a = data[4 * k + 3];
    if (a < 20) continue;
    const x = k % 336,
      y = Math.floor(k / 336);
    x0 = Math.min(x, x0);
    y0 = Math.min(y, y0);
    x1 = Math.max(x, x1);
    y1 = Math.max(y, y1);
    sx += x * a;
    sy += y * a;
    total += a;
  }
  $("#hint").hidden = !!total;
  $("#undo").disabled = $("#clear").disabled = !total;
  if (!weights) return;
  if (!total) {
    output(null, []);
    return;
  }
  dc.clearRect(0, 0, 28, 28);
  const scale = 20 / Math.max(1, x1 - x0, y1 - y0);
  dc.imageSmoothingQuality = "high";
  dc.drawImage(
    pad,
    14 - (scale * sx) / total,
    14 - (scale * sy) / total,
    336 * scale,
    336 * scale,
  );
  let a = dc.getImageData(0, 0, 28, 28).data;
  const layers = [
    Float32Array.from({ length: 784 }, (_, i) => a[i * 4 + 3] / 255),
  ];
  const start = performance.now();
  let offset = 0;
  for (const size of [64, 32, 10]) {
    const input = layers.at(-1),
      next = new Float32Array(size);
    for (let i = 0; i < input.length; i++)
      for (let j = 0; j < size; j++) next[j] += input[i] * weights[offset++];
    for (let j = 0; j < size; j++) {
      next[j] += weights[offset++];
      if (size !== 10) next[j] = Math.max(0, next[j]);
    }
    layers.push(next);
  }
  let scores = layers[3],
    max = Math.max(...scores);
  let ex = scores.map((x) => Math.exp(x - max)),
    sum = ex.reduce((a, b) => a + b, 0);
  layers[3] = ex.map((v) => v / sum);
  output(performance.now() - start, layers);
}
const percent = (x) =>
  x > 0.999
    ? ">99,9%"
    : x > 0 && x < 0.001
      ? "<0,1%"
      : (100 * x).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + "%";
function output(time, layers) {
  const p = layers[3] || Array(10).fill(0),
    best = time === null ? -1 : p.indexOf(Math.max(...p));
  $("#ms").textContent =
    time === null
      ? "–"
      : time < 0.1
        ? "< 0,1 ms"
        : time.toFixed(1).replace(".", ",") + " ms";
  $("#answer").textContent = best < 0 ? "–" : best;
  $("#confidence").textContent = best < 0 ? "–" : percent(p[best]);
  Array.from(bar.children).forEach((el, i) => {
    el.classList.toggle("winner", i === best);
    el.querySelector("i").style.width = 100 * p[i] + "%";
    el.querySelector("span").textContent = percent(p[i]);
  });
  graph.update(layers);
}
function paint() {
  ctx.clearRect(0, 0, 336, 336);
  ctx.strokeStyle = "white";
  ctx.lineWidth = 29;
  ctx.lineCap = ctx.lineJoin = "round";
  for (let pts of strokes) {
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.1, pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]);
    ctx.stroke();
  }
  infer();
}
function pos(e) {
  let r = pad.getBoundingClientRect();
  return [
    ((e.clientX - r.left) * 336) / r.width,
    ((e.clientY - r.top) * 336) / r.height,
  ];
}
let example = true;
pad.onpointerdown = (e) => {
  if (!e.isPrimary) return;
  if (example) strokes = [];
  example = false;
  active = true;
  pad.setPointerCapture(e.pointerId);
  strokes.push([pos(e)]);
  paint();
};
pad.onpointermove = (e) => {
  if (active && e.isPrimary) {
    strokes.at(-1).push(pos(e));
    paint();
  }
};
pad.onlostpointercapture = () => (active = false);
$("#undo").onclick = () => {
  strokes.pop();
  paint();
};
$("#clear").onclick = () => {
  strokes = [];
  paint();
};
const examples = [
  [
    [
      [178, 52],
      [137, 59],
      [103, 97],
      [86, 164],
      [88, 236],
      [116, 274],
      [165, 281],
      [207, 253],
      [236, 185],
      [247, 114],
      [226, 68],
      [178, 52],
    ],
  ],
  [
    [
      [122, 110],
      [184, 57],
      [163, 284],
    ],
  ],
  [
    [
      [87, 115],
      [116, 74],
      [168, 54],
      [211, 62],
      [235, 94],
      [226, 135],
      [185, 186],
      [90, 272],
      [245, 272],
    ],
  ],
  [
    [
      [104, 75],
      [168, 55],
      [219, 66],
      [231, 99],
      [201, 136],
      [152, 160],
      [206, 162],
      [233, 190],
      [226, 239],
      [181, 276],
      [126, 277],
      [86, 245],
    ],
  ],
  [
    [
      [127, 50],
      [80, 185],
      [250, 178],
    ],
    [
      [210, 60],
      [183, 280],
    ],
  ],
  [
    [
      [237, 66],
      [119, 63],
      [99, 157],
      [167, 142],
      [217, 157],
      [239, 203],
      [218, 249],
      [168, 274],
      [105, 264],
      [89, 243],
    ],
  ],
  [
    [
      [214, 52],
      [162, 77],
      [118, 139],
      [91, 213],
      [105, 256],
      [151, 279],
      [203, 263],
      [227, 221],
      [208, 172],
      [166, 155],
      [107, 182],
    ],
  ],
  [
    [
      [86, 71],
      [131, 62],
      [189, 65],
      [250, 63],
      [204, 128],
      [170, 180],
      [143, 235],
      [126, 281],
    ],
  ],
  [
    [
      [169, 160],
      [118, 126],
      [108, 88],
      [133, 60],
      [180, 49],
      [218, 64],
      [230, 98],
      [204, 134],
      [126, 184],
      [98, 229],
      [118, 267],
      [165, 280],
      [216, 262],
      [237, 220],
      [211, 184],
      [169, 160],
    ],
  ],
  [
    [
      [224, 111],
      [201, 64],
      [161, 56],
      [117, 78],
      [96, 125],
      [107, 162],
      [151, 174],
      [201, 151],
      [229, 96],
      [211, 168],
      [181, 233],
      [143, 283],
    ],
  ],
];
let index = 7;
function sample() {
  example = true;
  strokes = examples[index];
  paint();
}
$("#sample").onclick = () => {
  index = (index + 1 + Math.floor(Math.random() * 9)) % 10;
  sample();
};
sample();
Promise.all([
  fetch("mnist.bin").then((r) => r.arrayBuffer()),
  fetch("metrics.json").then((r) => r.json()),
])
  .then(([w, m]) => {
    weights = new Float32Array(w);
    if (weights.length !== 52650) throw new Error("Bobot tidak lengkap");
    $("#status").textContent = "Model siap";
    $("#status").className = "ready";
    $("#acc").textContent = percent(m.accuracy) + " · 1.000 gambar";
    infer();
  })
  .catch((e) => {
    $("#status").textContent = "Gagal memuat model";
    console.error(e);
  });
const play = playground();
function route() {
  const id = ["playground", "banding"].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "angka";
  document.querySelectorAll("section").forEach((x) => (x.hidden = x.id !== id));
  document
    .querySelectorAll("nav a")
    .forEach((a) => a.classList.toggle("active", a.hash === "#" + id));
  play.show(id);
  graph.resize();
  window.scrollTo(0, 0);
}
window.onhashchange = route;
$("#guide").onclick = () => $("dialog").showModal();
$("#close").onclick = () => $("dialog").close();
route();
icons();
