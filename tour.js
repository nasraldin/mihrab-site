// The underlying links open the corresponding local screenshots without JavaScript.
(() => {
  const tour = document.querySelector(".tour");
  const language = document.documentElement.lang;
  const picker = tour.querySelector("select");
  const cityName = tour.querySelector(".city-name");
  const cycle = tour.querySelector(".cycle");
  const devices = tour.querySelectorAll(".selectors input");
  const dialog = document.querySelector("dialog");
  const motion = document.querySelector(".motion input");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let playing = !reduced.matches;
  let timer;
  let inView = false;
  const current = () => tour.querySelector(".selectors :checked").value;
  const panels = new Map();

  function animate(element) {
    if (reduced.matches || motion.checked) return;
    element.getAnimations().forEach((animation) => animation.cancel());
    element.animate(
      [
        { opacity: 0.45, transform: "translateY(5px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 240, easing: "ease-out" },
    );
  }

  function schedule() {
    clearTimeout(timer);
    const running = playing;
    cycle.dataset.active = String(running);
    const label = running ? cycle.dataset.pause : cycle.dataset.play;
    cycle.setAttribute("aria-label", label);
    cycle.title = label;
    if (!running || !inView || document.hidden || dialog.open || picker.matches(":focus")) return;
    timer = setTimeout(() => {
      picker.selectedIndex = (picker.selectedIndex + 1) % picker.options.length;
      changeCity();
    }, 5500);
  }

  for (const panel of tour.querySelectorAll(".panel")) {
    const image = panel.querySelector(".example img");
    const frame = panel.querySelector(".example");
    const enlarge = panel.querySelector(".enlarge");
    const scenes = [];
    for (const link of panel.querySelectorAll("[data-scene]")) {
      const button = document.createElement("button");
      button.type = "button";
      const key = link.dataset.scene;
      button.dataset.scene = key;
      button.textContent = link.textContent;
      button.setAttribute("aria-pressed", String(key === "home"));
      link.replaceWith(button);
      const source = () =>
        key === "home" && picker.value !== "dubai"
          ? panel.id + "-" + picker.value + "-" + language + ".webp"
          : link.getAttribute("href");

      function select(manual = true) {
        if (manual) {
          playing = false;
          schedule();
        }
        for (const item of scenes)
          item.button.setAttribute("aria-pressed", String(item.button === button));
        const src = source();
        if (src === image.getAttribute("src")) return;
        frame.dataset.mode = key;
        image.alt = button.textContent + (key === "home" ? " " + cityName.textContent : "");
        image.src = src;
        enlarge.href = src;
        animate(image);
      }

      scenes.push({ button, select });
      button.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "mouse" || event.pointerType === "pen") select();
      });
      button.addEventListener("focus", () => select());
      button.addEventListener("click", () => select());
    }
    panels.set(panel.id, scenes);
    enlarge.addEventListener("click", (event) => {
      if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      const full = dialog.querySelector("img");
      full.src = image.src;
      full.alt = image.alt;
      dialog.showModal();
      schedule();
    });
  }

  function changeCity() {
    cityName.textContent = picker.selectedOptions[0].textContent;
    animate(cityName);
    panels.get(current())[0].select(false);
    schedule();
  }

  picker.addEventListener("change", () => {
    playing = false;
    changeCity();
  });
  picker.addEventListener("focus", schedule);
  picker.addEventListener("blur", schedule);
  cycle.addEventListener("click", () => {
    playing = !playing;
    if (playing) {
      // Starting the city tour never restarts a paused sky.
      picker.selectedIndex = (picker.selectedIndex + 1) % picker.options.length;
      changeCity();
    } else schedule();
  });
  for (const device of devices)
    device.addEventListener("change", () => {
      panels.get(current())[0].select(false);
      schedule();
    });
  reduced.addEventListener("change", () => {
    if (reduced.matches) playing = false;
    schedule();
  });
  motion.addEventListener("change", () => {
    if (motion.checked) playing = false;
    schedule();
  });
  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", schedule);
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(tour.querySelector(".city-line"));
  tour.classList.add("interactive");
  changeCity();
})();
