// Light/dark and animation settings. The site follows the visitor's device until
// they press a button. After that, their browser remembers the choice.

const page = document.documentElement;

function readSaved(name) {
  try { return localStorage.getItem(name); } catch { return null; }
}

function save(name, value) {
  try { localStorage.setItem(name, value); } catch { /* storage is blocked: still works for this visit */ }
}

const saved = readSaved("theme");
if (saved === "light" || saved === "dark") page.dataset.theme = saved;

// Some people set their device to show less motion. They get a still page and a
// button to play the animations if they want them.
const prefersStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
const motionOn = !prefersStill || readSaved("motion") === "on";
page.classList.toggle("motion", motionOn);

document.addEventListener("DOMContentLoaded", () => {
  const button = document.getElementById("theme-button");
  const device = matchMedia("(prefers-color-scheme: dark)");

  const current = () => page.dataset.theme || (device.matches ? "dark" : "light");
  const label = () => { button.textContent = current() === "dark" ? "Light" : "Dark"; };

  const flip = () => {
    page.dataset.theme = current() === "dark" ? "light" : "dark";
    save("theme", page.dataset.theme);
    label();
  };

  button.addEventListener("click", async () => {
    if (!motionOn || !document.startViewTransition) return flip();

    // Grow a circle of the new colors out from the button until it covers the screen.
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    try {
      await document.startViewTransition(flip).ready;
      page.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 600, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
      );
    } catch { /* the browser skipped the effect; the colors still changed */ }
  });

  device.addEventListener("change", label);
  label();
  button.hidden = false;

  const motionButton = document.getElementById("motion-button");
  motionButton.hidden = !prefersStill;
  motionButton.textContent = motionOn ? "Stop animations" : "Play animations";
  motionButton.addEventListener("click", () => {
    save("motion", motionOn ? "off" : "on");
    location.reload();
  });
});
