"use strict";

const filters = document.querySelector(".filters");
const search = filters.querySelector("input");
const version = filters.querySelector("select");
const statusText = document.querySelector(".matches [role=status]");
const reset = document.querySelector(".matches button");
const topics = document.querySelector(".topics");
const language = document.documentElement.lang;

// Match Arabic with or without vowel marks, and Turkish dotted or dotless i.
function normalize(text) {
  return text
    .toLocaleLowerCase(language)
    .normalize("NFKD")
    .replace(/[\p{M}ـ]/gu, "")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/ى/g, "ي")
    .replace(/ı/g, "i");
}

const groups = Array.from(topics.querySelectorAll("a"), (link) => {
  const section = document.getElementById(link.hash.slice(1));
  const rows = Array.from(section.querySelectorAll("li"), (item) => ({
    item,
    text: normalize(
      [
        section.dataset.keywords,
        item.querySelector("h3").textContent,
        item.querySelector("p").textContent,
        item.querySelector(".stage").textContent,
      ].join(" "),
    ),
  }));
  return { link, section, rows };
});

let current;
let scheduled = false;
function highlight() {
  scheduled = false;
  let active;
  for (const group of groups) {
    if (group.section.hidden) continue;
    const top = group.section.getBoundingClientRect().top;
    if (active && top > innerHeight * 0.25) break;
    active = group.link;
  }
  if (current === active) return;
  current?.removeAttribute("aria-current");
  current = active;
  current?.setAttribute("aria-current", "location");
}

function filter() {
  const query = normalize(search.value).trim().split(/\s+/);
  let count = 0;
  for (const { link, section, rows } of groups) {
    const before = count;
    for (const { item, text } of rows) {
      item.hidden =
        (version.value && version.value !== item.dataset.version) ||
        !query.every((word) => text.includes(word));
      if (!item.hidden) count++;
    }
    link.hidden = section.hidden = before === count;
  }
  topics.hidden = count === 0;
  reset.hidden = !search.value.trim() && !version.value;
  statusText.textContent = reset.hidden
    ? ""
    : count
      ? statusText.dataset.label + " " + count.toLocaleString(language)
      : statusText.dataset.empty;
  highlight();
}

search.addEventListener("input", filter);
version.addEventListener("change", filter);
reset.addEventListener("click", () => {
  search.value = version.value = "";
  filter();
  search.focus();
});
window.addEventListener(
  "scroll",
  () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(highlight);
    }
  },
  { passive: true },
);
window.addEventListener("resize", highlight);
window.addEventListener("pageshow", filter);
filters.hidden = false;
filter();
