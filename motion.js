// Scroll effects. They only run when theme.js has turned motion on, and the page
// reads the same without them.

if (document.documentElement.classList.contains("motion")) {
  // Mark each section, and the before/after bars, the first time they are on screen.
  // styles.css does the actual animating.
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("seen");
      watcher.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -15% 0px" });
  document.querySelectorAll(".sheet, .compare").forEach((item) => watcher.observe(item));

  // The line beside Experience follows the scroll and lights up each date it reaches.
  const list = document.querySelector("#experience .rows");
  const jobs = [...list.children];
  let waiting = false;

  const follow = () => {
    waiting = false;
    const box = list.getBoundingClientRect();
    const reached = Math.min(box.height, Math.max(0, innerHeight * 0.6 - box.top));
    list.style.setProperty("--reached", reached + "px");
    for (const job of jobs) job.classList.toggle("reached", reached > job.offsetTop + 20);
  };
  const request = () => {
    if (!waiting) { waiting = true; requestAnimationFrame(follow); }
  };

  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  follow();
}
