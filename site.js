const siteRoot = new URL("./", document.currentScript.src);

if (location.pathname === new URL("comparatifs/", siteRoot).pathname &&
    new URLSearchParams(location.search).get("category") === "whey") {
  location.replace(new URL("comparatifs/whey/" + location.hash, siteRoot));
}

const searchResults = document.querySelector("#pages-search-results");
if (searchResults) {
  const query = new URLSearchParams(location.search).get("q")?.trim() ?? "";
  const normalize = (value) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  if (query) {
    fetch(new URL("search.json", siteRoot)).then((response) => response.json()).then((pages) => {
      const terms = normalize(query).split(/\s+/);
      const matches = pages.filter(({ title, description }) =>
        terms.every((term) => normalize(title + " " + description).includes(term)),
      );
      const heading = document.createElement("h2");
      heading.textContent = matches.length ? "Résultats pour « " + query + " »" : "Aucun résultat pour « " + query + " »";
      searchResults.append(heading);
      const list = document.createElement("ul");
      for (const { path, title } of matches) {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = path;
        link.textContent = title;
        item.append(link);
        list.append(item);
      }
      searchResults.append(list);
    }).catch(() => { searchResults.textContent = "La recherche est momentanément indisponible."; });
  }
}

const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const decimal = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
for (const form of document.querySelectorAll(".whey-calculator")) {
  const output = form.querySelector("output");
  form.addEventListener("input", () => { output.value = ""; });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const price = Number(data.get("price"));
    const weight = Number(data.get("weight"));
    const protein = Number(data.get("concentration"));
    const total = weight * protein / 100;
    output.value = price > 0 && weight > 0 && protein > 0 && protein <= 100
      ? euro.format(price * 25 / total) + " pour 25 g de protéines · " + euro.format(price * 1000 / weight) + "/kg de poudre · " + decimal.format(total) + " g de protéines dans le paquet."
      : "Vérifie les trois valeurs saisies.";
  });
}

for (const actions of document.querySelectorAll(".review-actions")) {
  const share = actions.querySelector("button:first-child");
  const favorite = actions.querySelector("button[aria-pressed]");
  const status = actions.querySelector("[role=status]");
  if (share && status) share.addEventListener("click", async () => {
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        status.textContent = "Lien copié.";
      }
    } catch (error) {
      if (error.name !== "AbortError") status.textContent = "Copie l’adresse depuis la barre du navigateur.";
    }
  });
  if (favorite) {
    const key = "quel-complement:favorite:" + location.pathname;
    const render = () => {
      const saved = localStorage.getItem(key) === "true";
      favorite.setAttribute("aria-pressed", String(saved));
      const label = [...favorite.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      if (label) label.textContent = saved ? " Dans ma sélection" : " Ajouter à ma sélection";
    };
    favorite.addEventListener("click", () => {
      localStorage.setItem(key, favorite.getAttribute("aria-pressed") === "true" ? "false" : "true");
      render();
    });
    render();
  }
}

const quizQuestions = [
  ["Quel est ton objectif principal ?", ["Compléter mes apports", "Préparer une prise de masse", "Comparer plusieurs références"]],
  ["Que veux-tu vérifier en priorité ?", ["Le prix par portion", "La composition", "La teneur en lactose"]],
  ["Quel type de whey envisages-tu ?", ["Je veux comparer les types", "Une whey concentrée", "Une whey isolate"]],
];
for (const quiz of document.querySelectorAll(".whey-quiz")) {
  const form = quiz.querySelector("form");
  if (!form) continue;
  const fieldset = form.querySelector("fieldset");
  const legend = fieldset.querySelector("legend");
  const labels = [...fieldset.querySelectorAll("label")];
  const progress = form.querySelector("progress");
  const step = form.querySelector(".whey-quiz-step");
  const submit = form.querySelector("[type=submit]");
  const answers = [];
  const result = document.createElement("div");
  result.setAttribute("role","status");
  quiz.append(result);

  function renderQuestion() {
    const [question, options] = quizQuestions[answers.length];
    legend.textContent = question;
    step.textContent = "Question " + (answers.length + 1) + " sur " + quizQuestions.length;
    progress.value = answers.length + 1;
    labels.forEach((label, index) => {
      const input = label.querySelector("input");
      input.value = options[index];
      input.checked = false;
      label.replaceChildren(input, " " + options[index]);
    });
    submit.textContent = answers.length === quizQuestions.length - 1 ? "Voir mes repères" : "Continuer";
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const answer = new FormData(form).get("answer");
    if (!answer) return;
    answers.push(answer);
    if (answers.length < quizQuestions.length) {
      renderQuestion();
      labels[0].querySelector("input").focus();
      return;
    }
    form.hidden = true;
    const [goal, priority, type] = answers;
    const title = document.createElement("strong");
    title.textContent = goal;
    const advice = document.createElement("p");
    advice.textContent = type === quizQuestions[2][1][0]
      ? "Commence par comparer les types de whey et leurs étiquettes."
      : "Vérifie la composition du parfum et du format exacts.";
    const link = document.createElement("a");
    const price = priority === quizQuestions[1][1][0];
    link.href = price ? "#cout-whey" : document.querySelector("#tableau-whey") ? "#tableau-whey" : "#references-whey";
    link.className = "button accent";
    link.textContent = price ? "Voir le calculateur" : "Voir les références";
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "button outline";
    reset.textContent = "Recommencer";
    reset.addEventListener("click", () => {
      answers.length = 0;
      result.replaceChildren();
      form.hidden = false;
      renderQuestion();
      labels[0].querySelector("input").focus();
    });
    const controls = document.createElement("div");
    controls.className = "product-comparison-links";
    controls.append(link, reset);
    result.append(title, advice, controls);
    link.focus();
  });
}

for (const controls of document.querySelectorAll(".fitness-carousel-controls")) {
  const [previous, next] = controls.querySelectorAll("button");
  const track = document.getElementById(previous.getAttribute("aria-controls"));
  const grid = track.querySelector(".amazon-grid");

  function update() {
    if (!grid.clientWidth) return;
    previous.disabled = grid.scrollLeft < 2;
    next.disabled = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 2;
  }

  function move(direction) {
    const gap = Number.parseFloat(getComputedStyle(grid).columnGap);
    const width = grid.firstElementChild.getBoundingClientRect().width;
    grid.scrollBy({ left: direction * (width + gap), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  grid.addEventListener("scroll", update, { passive: true });
  new ResizeObserver(update).observe(grid);
  update();
}

const hero = document.querySelector(".home-front .hero");
if (hero) {
  const images = [...hero.querySelectorAll(".hero-image")];
  const mobile = matchMedia("(max-width: 760px)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;
  let paused = reducedMotion.matches;
  let hovering = false;
  let timer;

  function render() {
    const visible = mobile.matches ? 0 : current;
    images.forEach((image, index) => image.toggleAttribute("data-active", index === visible));
    clearTimeout(timer);
    if (!mobile.matches && !paused && !hovering) {
      timer = setTimeout(() => {
        current = (current + 1) % images.length;
        render();
      }, 6500);
    }
  }

  mobile.addEventListener("change", render);
  reducedMotion.addEventListener("change", () => { if (reducedMotion.matches) paused = true; render(); });
  hero.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") { hovering = true; render(); }
  });
  hero.addEventListener("pointerleave", () => { hovering = false; render(); });
  hero.addEventListener("focusin", (event) => {
    if (event.target.matches(":focus-visible")) { paused = true; render(); }
  });
  render();
}

const megaMenus = document.querySelectorAll(".complement-menu");
document.addEventListener("pointerdown", (event) => {
  for (const menu of megaMenus) {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const menu = event.target.closest(".complement-menu[open]");
  if (menu) {
    menu.open = false;
    menu.querySelector(":scope > summary").focus();
  }
});

for (const menu of document.querySelectorAll("[data-static-menu]")) {
  const choices = [...menu.querySelectorAll(".mega-menu-choice > input")];
  const panels = [...menu.querySelectorAll(".mega-menu-results")];
  const families = [...menu.querySelectorAll("[data-supplement]")];
  const mobile = menu.closest(".mobile");
  function showPanel() {
    const choice = choices.find((item) => item.checked);
    const active = choice?.getAttribute("aria-controls");
    panels.forEach((panel) => { panel.hidden = panel.id !== active; });
    if (mobile && choice) {
      const current = panels.find((item) => item.id === active);
      const family = choice === choices[0] && families.find((item) => item.getAttribute("aria-pressed") === "true");
      const row = family ? family.parentElement : choice.closest(".mega-menu-choice");
      if (current && row) row.after(current);
    }
  }
  choices.forEach((choice) => choice.addEventListener("change", showPanel));
  showPanel();

  if (!families.length) continue;
  const panel = panels[0];
  const cards = [...panel.querySelectorAll(".mega-menu-card")];
  const original = panel.querySelector(":scope > ul");
  const title = panel.querySelector("h2");
  if (mobile) title.remove();
  const overview = panel.querySelector(".complement-all");
  const results = document.createElement("div");
  results.className = "static-supplement-results";
  original.replaceWith(results);

  function selectFamily(index) {
    const card = cards[index];
    if (!card) return;
    const link = card.querySelector(".mega-menu-card-link");
    if (mobile) panel.setAttribute("aria-label", link.textContent.trim());
    else title.textContent = link.textContent.trim();
    overview.href = link.href;
    const subcategories = card.querySelector(".menu-tree-links");
    results.replaceChildren(subcategories ? subcategories.cloneNode(true) : link.cloneNode(true));
    families.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    choices[0].checked = true;
    showPanel();
  }
  families.forEach((button, index) => button.addEventListener("click", () => selectFamily(index)));
  selectFamily(0);
}

for (const controls of document.querySelectorAll(".review-carousel-controls")) {
  const track = controls.previousElementSibling;
  if (!track?.matches(".review-grid")) continue;
  const buttons = controls.querySelectorAll("button");
  buttons.forEach((button, index) => button.addEventListener("click", () => {
    const [first, second] = track.children;
    if (!second) return;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    track.scrollBy({ left: (index ? 1 : -1) * step, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }));
}

function mountLanguageSelector() {
  const actions = document.querySelector(".site-footer .foot-actions");
  if (!actions) return;

  const storageKey = "nutrimatos-language";
  const languages = { en: "Anglais", fr: "Français", es: "Espagnol" };
  const picker = document.createElement("details");
  picker.className = "language-control";
  const trigger = document.createElement("summary");
  trigger.className = "language-select";
  const globe = document.createElement("span");
  globe.className = "language-globe";
  globe.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.className = "language-label";
  label.textContent = "Langue";
  const current = document.createElement("span");
  current.lang = "fr";
  current.textContent = languages.fr;
  trigger.append(globe, label, current);
  const options = document.createElement("ul");
  options.className = "language-options";
  options.lang = "fr";
  const buttons = new Map();
  for (const [code, name] of Object.entries(languages)) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.setAttribute("aria-pressed", String(code === "fr"));
    button.addEventListener("click", () => {
      picker.open = false;
      trigger.focus();
      void applyLanguage(code);
    });
    buttons.set(code, button);
    item.append(button);
    options.append(item);
  }
  picker.append(trigger, options);
  actions.append(picker);
  picker.addEventListener("focusout", (event) => {
    if (!picker.contains(event.relatedTarget)) picker.open = false;
  });
  picker.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && picker.open) {
      picker.open = false;
      trigger.focus();
    }
  });

  const entries = [];
  for (const region of document.querySelectorAll(".skip, .top, .site-footer")) {
    const walker = document.createTreeWalker(region, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeValue.trim() && !picker.contains(node) && !node.parentElement.closest("svg")) {
        entries.push({ node, original: node.nodeValue });
      }
    }
    for (const element of [region, ...region.querySelectorAll("[aria-label], [placeholder]")]) {
      if (picker.contains(element)) continue;
      for (const attribute of ["aria-label", "placeholder"]) {
        if (element.hasAttribute(attribute)) {
          entries.push({ element, attribute, original: element.getAttribute(attribute) });
        }
      }
    }
  }

  let dictionaryRequest;
  let requestId = 0;
  async function applyLanguage(language) {
    const id = ++requestId;
    const index = language === "en" ? 0 : 1;
    let dictionary;
    if (language !== "fr") {
      try {
        dictionaryRequest ??= fetch(new URL("public/interface-translations.json", siteRoot)).then((response) => {
          if (!response.ok) throw new Error("Translations unavailable");
          return response.json();
        });
        dictionary = await dictionaryRequest;
      } catch {
        dictionaryRequest = undefined;
        return;
      }
    }
    if (id !== requestId) return;

    for (const { node, element, attribute, original } of entries) {
      const key = original.trim();
      const translation = Object.hasOwn(dictionary ?? {}, key) ? dictionary[key][index] : key;
      const value = original.replace(key, () => translation);
      if (node) node.nodeValue = value;
      else element.setAttribute(attribute, value);
    }
    label.lang = language;
    label.textContent = dictionary?.Langue[index] ?? "Langue";
    current.textContent = languages[language];
    for (const [code, button] of buttons) {
      button.setAttribute("aria-pressed", String(code === language));
    }
    try {
      localStorage.setItem(storageKey, language);
    } catch {
      // The current page still uses the selected language.
    }
  }

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "en" || saved === "es") void applyLanguage(saved);
  } catch {
    // French is the default when storage is unavailable.
  }
}

mountLanguageSelector();

function mountBackToTop() {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "back-to-top";
  button.setAttribute("aria-label", "Retour en haut");
  button.title = "Retour en haut";
  button.innerHTML = '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5m-7 7 7-7 7 7"/></svg>';
  document.body.append(button);
  function refresh() {
    const travel = document.documentElement.scrollHeight - window.innerHeight;
    button.hidden = window.scrollY <= Math.min(500, Math.max(0, travel / 2));
  }
  refresh();
  window.addEventListener("scroll", refresh, { passive: true });
  window.addEventListener("resize", refresh);
  button.addEventListener("click", () => {
    document.querySelector("header.top a")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  });
}
mountBackToTop();
