document.documentElement.classList.add("js");

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".main-nav");

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("is-open", open);
}

menuButton.addEventListener("click", () => {
  setMenu(menuButton.getAttribute("aria-expanded") !== "true");
});

navigation.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link || menuButton.getAttribute("aria-expanded") !== "true") return;

  const destination = link.hash && document.getElementById(link.hash.slice(1));
  if (destination) {
    destination.setAttribute("tabindex", "-1");
    destination.focus({ preventScroll: true });
  } else {
    menuButton.focus();
  }
  setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menuButton.focus();
  }
});

matchMedia("(min-width: 636px)").addEventListener("change", () => setMenu(false));

const sectionLinks = [...navigation.querySelectorAll("[data-section]")];
if (sectionLinks.length) {
  const sections = [...sectionLinks]
    .map((link) => document.getElementById(link.dataset.section))
    .sort((first, second) => first.offsetTop - second.offsetTop);
  let scheduled = false;

  function updateNavigation() {
    const edge = navigation.closest("header").offsetHeight + 34;
    const inView = sections.reduce((active, section) => (
      section.getBoundingClientRect().top <= edge ? section.id : active
    ), "");
    sectionLinks.forEach((link) => {
      if (link.dataset.section === inView) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
    scheduled = false;
  }

  function scheduleNavigation() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(updateNavigation);
  }

  updateNavigation();
  window.addEventListener("scroll", scheduleNavigation, { passive: true });
  window.addEventListener("resize", scheduleNavigation);
}

for (const tabArea of document.querySelectorAll("[data-tabs]")) {
  const tabList = tabArea.querySelector(".feature-tabs");
  const tabs = [...tabList.querySelectorAll("a")];
  const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));
  tabList.setAttribute("role", "tablist");

  function selectTab(index, moveFocus = false) {
    tabs.forEach((tab, position) => {
      const selected = position === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[position].hidden = !selected;
    });
    if (moveFocus) tabs[index].focus();
  }

  tabs.forEach((tab, index) => {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panels[index].id);
    panels[index].setAttribute("role", "tabpanel");
    panels[index].setAttribute("aria-labelledby", tab.id);
    panels[index].tabIndex = 0;

    tab.addEventListener("click", (event) => {
      event.preventDefault();
      selectTab(index);
    });

    tab.addEventListener("keydown", (event) => {
      const destinations = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1, " ": index };
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      selectTab(destinations[event.key], true);
    });
  });

  function syncFeatureTab() {
    const index = tabs.findIndex((tab) => tab.hash === location.hash);
    if (index !== -1) selectTab(index);
  }

  selectTab(0);
  syncFeatureTab();
  window.addEventListener("hashchange", syncFeatureTab);
}

const filters = document.querySelector(".filters");
if (filters) {
  const filterButtons = [...filters.querySelectorAll("button")];
  const projects = [...document.querySelectorAll(".project-card")];
  const status = document.getElementById("filter-status");

  function filterProjects(category) {
    let visible = 0;
    filterButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === category)));
    projects.forEach((project) => {
      project.hidden = category !== "all" && project.dataset.category !== category;
      if (!project.hidden) visible += 1;
    });
    status.textContent = `${visible} ${visible === 1 ? "project" : "projects"} shown.`;
  }

  function showLinkedProject() {
    const project = projects.find((entry) => location.hash === "#" + entry.id);
    if (!project) return;
    if (project.hidden) filterProjects("all");
    project.querySelector("details").open = true;
    project.scrollIntoView({ block: "start" });
  }

  filterButtons.forEach((button) => button.addEventListener("click", () => filterProjects(button.dataset.filter)));
  filters.hidden = false;
  document.querySelectorAll('.feature-links a.button-light').forEach((link) => {
    link.addEventListener("click", () => {
      if (location.hash === link.hash) showLinkedProject();
    });
  });
  showLinkedProject();
  window.addEventListener("hashchange", showLinkedProject);
}

const form = document.getElementById("contact-form");
if (form) {
  form.hidden = false;
  const address = document.querySelector(".contact-address").getAttribute("href");
  const status = document.getElementById("form-status");
  const copyButton = document.getElementById("copy-inquiry");
  const openDraft = document.getElementById("open-inquiry");
  let subject = "XR VIEW LABS project inquiry";

  function messageBody() {
    const inputs = new FormData(form);
    return [
      inputs.get("message").trim(),
      "",
      "Name: " + inputs.get("name").trim(),
      "Reply to: " + inputs.get("email").trim(),
    ].join("\n");
  }

  document.querySelectorAll("[data-inquiry]").forEach((link) => {
    link.addEventListener("click", () => {
      subject = link.dataset.inquiry;
      openDraft.hidden = true;
      copyButton.hidden = true;
      status.textContent = subject + ". Prepare an email draft below.";
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = form.elements.namedItem("message");
    const name = form.elements.namedItem("name");
    for (const field of [name, message]) {
      if (field.value.trim()) continue;
      field.setCustomValidity("Please enter more than spaces.");
      field.reportValidity();
      return;
    }
    openDraft.href = `${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(messageBody())}`;
    openDraft.hidden = false;
    copyButton.hidden = !navigator.clipboard;
    status.textContent = "Draft ready. Open your email app to review and send it.";
  });

  form.addEventListener("input", (event) => {
    event.target.setCustomValidity("");
    if (openDraft.hidden) return;
    openDraft.hidden = true;
    copyButton.hidden = true;
    status.textContent = "Prepare a new draft to include your changes.";
  });

  copyButton.addEventListener("click", async () => {
    if (!form.reportValidity()) return;
    try {
      await navigator.clipboard.writeText(subject + "\n\n" + messageBody());
      status.textContent = "Message copied. You can paste it into your email app.";
    } catch {
      status.textContent = "Clipboard unavailable. Select your message and copy it manually.";
    }
  });
}

/* Switchable featured experience and decorative background video motion. */
(() => {
  const section = document.getElementById("anatomy");
  if (!section) return;
  const toggle = section.querySelector(".anatomy-motion-toggle");
  const groups = [...section.querySelectorAll("[data-showcase-video]")];
  const content = [...section.querySelectorAll("[data-showcase-content]")];
  if (!toggle || groups.length !== 2 || content.length !== 2) return;
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  let active = "anatomy";
  let paused = motionPreference.matches;
  let inView = true;

  function updateMotion() {
    section.dataset.motionAllowed = String(!paused);
    for (const group of groups) {
      const isActive = group.dataset.showcaseVideo === active;
      for (const video of group.querySelectorAll("video")) {
        const canPlay = isActive && !paused && inView && !document.hidden;
        video.muted = true;
        video.defaultMuted = true;
        video.autoplay = canPlay;
        if (canPlay) {
          if (video.dataset.src && !video.getAttribute("src")) {
            video.setAttribute("src", video.dataset.src);
          }
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    }
    const label = paused ? "Play background videos" : "Pause background videos";
    toggle.dataset.paused = String(paused);
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    toggle.querySelector(".sr-only").textContent = label;
  }

  function selectShowcase(project, reveal = false) {
    if (!["anatomy", "surgery"].includes(project)) return;
    active = project;
    section.dataset.activeShowcase = active;
    section.setAttribute("aria-labelledby", active === "surgery" ? "surgery-title" : "anatomy-title");
    groups.forEach(group => { group.hidden = group.dataset.showcaseVideo !== active; });
    content.forEach(group => { group.hidden = group.dataset.showcaseContent !== active; });
    updateMotion();
    if (reveal) {
      const heading = document.getElementById(active === "surgery" ? "surgery-title" : "anatomy-title");
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
      section.scrollIntoView({ block: "start", behavior: motionPreference.matches ? "auto" : "smooth" });
    }
  }

  document.querySelectorAll("[data-showcase-target]").forEach(card => {
    card.addEventListener("click", event => {
      event.preventDefault();
      card.closest("details").open = true;
      selectShowcase(card.dataset.showcaseTarget, true);
    });
  });

  document.querySelectorAll('a[href="#anatomy"]').forEach(link => {
    link.addEventListener("click", () => selectShowcase("anatomy"));
  });
  window.addEventListener("hashchange", () => {
    if (location.hash === "#anatomy" || location.hash.startsWith("#anatomy-")) selectShowcase("anatomy");
  });

  toggle.addEventListener("click", () => { paused = !paused; updateMotion(); });
  motionPreference.addEventListener("change", event => { paused = event.matches; updateMotion(); });
  document.addEventListener("visibilitychange", updateMotion);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting;
      updateMotion();
    }, { rootMargin: "100px 0px", threshold: 0 });
    observer.observe(section);
  }
  selectShowcase("anatomy");
})();