"use strict"

const months = [...document.querySelectorAll(".month")]
const issues = document.querySelectorAll("[data-issue]")
const modes = document.querySelectorAll("[data-mode]")
const year = document.getElementById("year")
const previous = document.getElementById("prev")
const next = document.getElementById("next")
const art = document.getElementById("art")
const legends = {
  record: ["Vinyl", "", document.getElementById("legend").textContent],
  sky: ["Stars", "-sky", "One star per active day. Only consecutive dates connect. Bigger stars show more contributions."],
  ridge: ["Arkberg", "-ridge", "Each peak marks one active day. Read from left to right. Taller peaks mean more contributions."],
}
const initial = months.at(-1)

function show(month, mode) {
  const index = months.indexOf(month)
  const key = month.dataset.key
  const [title, suffix, legend] = legends[mode]
  const src = month.getAttribute("href").replace(".svg", suffix + ".svg")
  art.alt = title + " · " + month.title
  art.setAttribute("src", src)
  document.getElementById("full").setAttribute("href", src)
  document.getElementById("legend").textContent = legend
  document.title = art.alt + " · PixelmonPRO"
  for (const article of issues) article.hidden = article.dataset.issue !== key
  for (const button of modes) button.setAttribute("aria-pressed", String(button.dataset.mode === mode))
  year.value = key.slice(0, 4)
  for (const link of months) {
    link.hidden = !link.dataset.key.startsWith(year.value + "-")
    if (link === month) link.setAttribute("aria-current", "true")
    else link.removeAttribute("aria-current")
  }
  previous.disabled = index === 0
  next.disabled = index === months.length - 1
}

function selected() {
  return months.find(link => link.hasAttribute("aria-current"))
}

function selectMonth(month, mode = document.querySelector("[data-mode][aria-pressed=true]").dataset.mode) {
  if (!month) return
  const fragment = "#" + month.dataset.key + "/" + mode
  if (location.hash !== fragment) history.pushState(null, "", fragment)
  show(month, mode)
}

function restore() {
  const match = /^#(\d{4}-\d{2})\/(record|sky|ridge)$/.exec(location.hash)
  if (match) {
    const month = months.find(link => link.dataset.key === match[1])
    if (month) return show(month, match[2])
  }
  if (!location.hash || !selected()) show(initial, "record")
}

for (const month of months) {
  month.addEventListener("click", event => {
    if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return
    event.preventDefault()
    selectMonth(month)
    if (art.getBoundingClientRect().top < 0) art.scrollIntoView({block: "start"})
  })
}
for (const button of modes) {
  button.addEventListener("click", () => selectMonth(selected(), button.dataset.mode))
}
year.addEventListener("change", () => {
  const wanted = year.value + selected().dataset.key.slice(4)
  const available = months.filter(link => link.dataset.key.startsWith(year.value + "-"))
  selectMonth(available.find(link => link.dataset.key === wanted) ?? available.at(-1))
})
previous.addEventListener("click", () => selectMonth(months[months.indexOf(selected()) - 1]))
next.addEventListener("click", () => selectMonth(months[months.indexOf(selected()) + 1]))
window.addEventListener("hashchange", restore)

const scenes = document.querySelectorAll("#scenes a")
const frame = document.getElementById("frame")
function compare(link) {
  frame.src = link.href
  frame.alt = link.dataset.description
  document.getElementById("frameTitle").textContent = "Flight · " + link.textContent
  for (const other of scenes) other.removeAttribute("aria-current")
  link.setAttribute("aria-current", "true")
}
for (const link of scenes) {
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return
    event.preventDefault()
    compare(link)
  })
}
document.getElementById("flight").addEventListener("toggle", event => {
  if (!event.target.open) compare(document.querySelector('#scenes a[href$=".png"]'))
})
document.documentElement.classList.add("interactive-ready")
year.disabled = year.options.length === 1
restore()
