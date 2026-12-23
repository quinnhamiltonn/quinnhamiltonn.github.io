// The name at the top is measured like a part on an engineering drawing.
// The number is the real width of the name on the visitor's screen, and dragging
// the handle stretches the letters. It works because Archivo is a "variable" font:
// one file that can be drawn at any width from 62% to 125%.

const NARROW = 62;
const WIDE = 125;

const nameText = document.getElementById("name");
const dimension = document.getElementById("dimension");
const handle = document.getElementById("handle");
const reading = document.getElementById("reading");

let stretch = WIDE;

function setStretch(value) {
  stretch = Math.min(WIDE, Math.max(NARROW, value));
  nameText.style.animation = "none";
  nameText.style.setProperty("--stretch", stretch + "%");
  handle.setAttribute("aria-valuenow", Math.round(stretch));
}

// How wide is the name at a given stretch?
function widthAt(value) {
  setStretch(value);
  return nameText.getBoundingClientRect().width;
}

handle.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  handle.focus({ preventScroll: true });
  handle.setPointerCapture(event.pointerId);

  const startX = event.clientX;
  const startWidth = nameText.getBoundingClientRect().width;
  const steps = [NARROW, 80, 100, WIDE].map((value) => ({ value, width: widthAt(value) }));

  // Turn a target width in pixels back into a stretch percentage.
  const stretchFor = (width) => {
    let i = 1;
    while (i < steps.length - 1 && width > steps[i].width) i++;
    const a = steps[i - 1], b = steps[i];
    return a.value + ((width - a.width) / (b.width - a.width)) * (b.value - a.value);
  };

  const move = (e) => setStretch(stretchFor(startWidth + e.clientX - startX));
  move(event);

  handle.addEventListener("pointermove", move);
  handle.addEventListener("lostpointercapture", () => handle.removeEventListener("pointermove", move), { once: true });
});

handle.addEventListener("keydown", (event) => {
  const next = {
    ArrowLeft: stretch - 3, ArrowDown: stretch - 3,
    ArrowRight: stretch + 3, ArrowUp: stretch + 3,
    Home: NARROW, End: WIDE,
  }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  setStretch(next);
});

// Keep the number correct whenever the name changes size for any reason.
new ResizeObserver(() => {
  reading.textContent = Math.round(nameText.getBoundingClientRect().width) + " px";
}).observe(nameText);

dimension.hidden = false;
