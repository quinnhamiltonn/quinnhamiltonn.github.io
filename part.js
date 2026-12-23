// Draws my initials being 3D printed, one layer at a time. Drag to turn them.
// There is no 3D library: each layer is a flat outline, tilted with a little
// trigonometry and stacked on the one below it.

const canvas = document.getElementById("part");
const caption = document.getElementById("part-caption");
const pen = canvas.getContext("2d");
const still = !document.documentElement.classList.contains("motion"); // set in theme.js

const LAYERS = 22;
const HEIGHT = 0.8;        // thickness of the part
const PRINT_SECONDS = 5.5;
const TILT = 0.75;         // camera angle above the print bed, in radians

// SHAPES: lists of [x, y] points
function oval(cx, cy, rx, ry) {
  const points = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const squash = (v) => Math.sign(v) * Math.abs(v) ** 0.78; // squarer than a circle
    points.push([cx + rx * squash(Math.cos(a)), cy + ry * squash(Math.sin(a))]);
  }
  return points;
}

const Q = [oval(-1.05, 0, 0.92, 0.74), oval(-1.05, 0, 0.54, 0.4)];
const TAIL = [[[-0.96, 0.2], [-0.56, 0.2], [0.02, 0.88], [-0.42, 0.88]]];
const H = [[
  [0.2, -0.74], [0.58, -0.74], [0.58, -0.18], [1.4, -0.18], [1.4, -0.74], [1.78, -0.74],
  [1.78, 0.74], [1.4, 0.74], [1.4, 0.16], [0.58, 0.16], [0.58, 0.74], [0.2, 0.74],
]];
const PIECES = [Q, TAIL, H];

// The route the print head takes around every outline in one layer
const route = PIECES.flat().flatMap((outline) =>
  [...outline, outline[0]].map(([x, y], i) => ({ x, y, lift: i === 0 }))
);
let routeLength = 0;
route.forEach((p, i) => {
  if (!p.lift) routeLength += Math.hypot(p.x - route[i - 1].x, p.y - route[i - 1].y);
  p.at = routeLength;
});

let width = 0, height = 0, scale = 1;
let turn = -0.35;          // current rotation
let push = 0;              // extra rotation from dragging
let printed = still ? LAYERS : 0;
let clock = 0, lastTime = 0, dragging = false, visible = false, frame = 0;

function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  scale = Math.min(width / 4.3, height / 2.75);
  draw();
}

// Turn a point in the 3D scene into a point on the screen
function place(x, y, z) {
  const angle = turn + push;
  const across = x * Math.cos(angle) - y * Math.sin(angle);
  const depth = x * Math.sin(angle) + y * Math.cos(angle);
  return [
    width / 2 + across * scale,
    height * 0.6 + (depth * Math.sin(TILT) - z * Math.cos(TILT)) * scale,
  ];
}

function trace(outlines, z) {
  pen.beginPath();
  for (const outline of outlines) {
    outline.forEach(([x, y], i) => pen[i ? "lineTo" : "moveTo"](...place(x, y, z)));
    pen.closePath();
  }
}

function draw() {
  const colors = getComputedStyle(canvas);
  const blue = colors.color, page = colors.backgroundColor, line = colors.borderTopColor;
  pen.clearRect(0, 0, width, height);
  pen.lineJoin = "round";

  // Print bed
  pen.strokeStyle = line;
  pen.lineWidth = 1;
  pen.beginPath();
  for (let x = -2; x <= 2.01; x += 0.5) { pen.moveTo(...place(x, -1.25, 0)); pen.lineTo(...place(x, 1.25, 0)); }
  for (let y = -1.25; y <= 1.26; y += 0.5) { pen.moveTo(...place(-2, y, 0)); pen.lineTo(...place(2, y, 0)); }
  pen.stroke();

  // Finished layers, bottom to top, so each one hides what is behind it
  const done = Math.floor(printed);
  const layerZ = (i) => ((i + 1) / LAYERS) * HEIGHT;
  for (let i = 0; i < done; i++) {
    const top = i === done - 1;
    pen.strokeStyle = blue;
    pen.lineWidth = 2;
    for (const piece of PIECES) { trace(piece, layerZ(i)); pen.stroke(); }
    pen.fillStyle = top ? blue : page;
    for (const piece of PIECES) { trace(piece, layerZ(i)); pen.fill("evenodd"); }
  }

  // The layer being printed now, and the print head
  if (done < LAYERS) {
    const z = layerZ(done);
    const reach = (printed - done) * routeLength;
    let tip = place(route[0].x, route[0].y, z);
    pen.strokeStyle = blue;
    pen.lineWidth = 2;
    pen.beginPath();
    for (const p of route) {
      if (p.at > reach) break;
      tip = place(p.x, p.y, z);
      pen[p.lift ? "moveTo" : "lineTo"](...tip);
    }
    pen.stroke();

    const [x, y] = tip;
    pen.fillStyle = blue;
    pen.beginPath();
    pen.moveTo(x, y); pen.lineTo(x + 8, y - 13); pen.lineTo(x + 8, y - 30);
    pen.lineTo(x - 8, y - 30); pen.lineTo(x - 8, y - 13); pen.closePath();
    pen.fill();
  }

  const words = done < LAYERS ? `Printing layer ${done + 1} of ${LAYERS}` : "Drag to turn";
  if (caption.textContent !== words) caption.textContent = words;
}

function tick(time) {
  const seconds = Math.min((time - (lastTime || time)) / 1000, 0.05);
  lastTime = time;
  clock += seconds;
  if (clock > 0.5) printed = Math.min(LAYERS, printed + (seconds * LAYERS) / PRINT_SECONDS);
  if (!dragging) {
    turn = -0.35 + Math.sin(clock * 0.45) * 0.4;  // sway, so the letters stay readable
    push *= 1 - Math.min(1, seconds * 1.2);       // drift back after a drag
  }
  draw();
  frame = requestAnimationFrame(tick);
}

function update() {
  cancelAnimationFrame(frame);
  lastTime = 0;
  if (still) draw();
  else if (visible) frame = requestAnimationFrame(tick);
}

canvas.addEventListener("pointerdown", (event) => {
  dragging = true;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  push -= event.movementX * 0.009;
  if (still) draw();
});
canvas.addEventListener("lostpointercapture", () => {
  dragging = false;
  push = Math.atan2(Math.sin(push), Math.cos(push)); // return the short way round
});

new ResizeObserver(resize).observe(canvas);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(canvas);
new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["data-theme"] });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);
