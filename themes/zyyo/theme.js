(() => {
  "use strict";

  const paths = {
    about: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M4 21a8 8 0 0 1 16 0",
    motto: "M4 12c0-4 2-6.5 5-8 M4 12h5v7H4z M15 12c0-4 2-6.5 5-8 M15 12h5v7h-5z",
    album: "M3 5h18v14H3z M3 16l5-5 5 5 3-3 5 5 M16 8h.01",
    music: "M9 17V6l11-3v12 M9 9l11-3 M9 17c0 4-6 5-6 2s6-5 6-2z M20 15c0 4-6 5-6 2s6-5 6-2z",
    blog: "M4 4h7l1 2 1-2h7v14h-7l-1 2-1-2H4z M12 6v14",
    site: "M3 4h10v10H3z M9 10h11v10H9z",
    replay: "M4 5v5h5 M4 10a8 8 0 1 1 0 5",
    moon: "M20 15A8.5 8.5 0 0 1 9 4a8.5 8.5 0 1 0 11 11z",
    sun: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5",
    tag: "M3 4h7l10 10-6 6L3 10z M7 7h.01",
    clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 7v5l3 2",
    coast: "M2 13c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2 M2 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"
  };

  function icon(kind) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    for (const [key, value] of Object.entries({
      viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "1.75",
      "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", class: "zy-icon"
    })) svg.setAttribute(key, value);
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", paths[kind]);
    svg.append(path);
    return svg;
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function picture(src, alt = "") {
    const img = el("img");
    img.src = src;
    img.alt = alt;
    img.decoding = "async";
    return img;
  }
  function mountScenery(page, toolbar, settings) {
    const src = settings?.image;
    if (typeof src !== "string" || !src.trim()) return;
    const scenery = el("div", "zy-scenery");
    scenery.setAttribute("aria-hidden", "true");
    const image = el("img");
    image.alt = "";
    image.decoding = "async";
    if (settings.position) image.style.setProperty("--photo-position", settings.position);
    if (settings.mobilePosition) image.style.setProperty("--photo-mobile-position", settings.mobilePosition);
    const place = settings.location?.place?.trim();
    if (place) {
      image.addEventListener("load", () => {
        const mark = el("p", "zy-postmark");
        const seal = el("span", "zy-postmark-seal");
        seal.setAttribute("aria-hidden", "true");
        seal.append(icon("coast"));
        const caption = el("span", "zy-postmark-caption");
        caption.append(el("span", "zy-postmark-context", "背景照片拍摄于"), el("strong", "", place));
        const detail = settings.location.detail?.trim();
        if (detail) caption.append(el("span", "zy-postmark-detail", detail));
        const date = settings.location.date;
        const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
        if (parts) {
          const [, year, month, day] = parts;
          const taken = el("time", "zy-postmark-date", year + "年" + Number(month) + "月" + Number(day) + "日");
          taken.dateTime = date;
          caption.append(taken);
        }
        mark.append(seal, caption);
        toolbar.append(mark);
      }, { once: true });
    }
    image.addEventListener("error", () => {
      scenery.remove();
      page.classList.remove("has-photo");
    }, { once: true });
    scenery.append(image);
    page.append(scenery);
    page.classList.add("has-photo");
    image.src = src.trim();
  }
  function button(className, action) {
    const item = el("button", className);
    item.type = "button";
    item.addEventListener("click", action);
    return item;
  }
  function heading(kind, label) {
    const title = el("h2", "zy-heading");
    title.append(icon(kind), document.createTextNode(label));
    return title;
  }

  // A small independent pixel animation in the place of the reference's snake.
  // The cells are a drawing, so they carry no personal activity information.
  function drawSnake(canvas, night) {
    const context = canvas.getContext("2d");
    if (!context) return { draw() {}, destroy() {} };
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 10;
    let timer;
    function draw() {
      const width = canvas.clientWidth;
      if (!width) return;
      const pitch = width < 490 ? 9 : 12;
      const columns = Math.max(1, Math.floor(width / pitch));
      const height = pitch * 7;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.style.height !== height + "px") canvas.style.height = height + "px";
      const renderWidth = Math.ceil(width * ratio);
      const renderHeight = Math.ceil(height * ratio);
      if (canvas.width !== renderWidth) canvas.width = renderWidth;
      if (canvas.height !== renderHeight) canvas.height = renderHeight;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const palette = night()
        ? ["#343344", "#347358", "#45946a", "#63bb83", "#8bd09b"]
        : ["#d3e2ed", "#b2e7c8", "#7ad3a3", "#4dbd88", "#31a474"];
      function cell(x, y, color) {
        context.fillStyle = color;
        context.fillRect(x * pitch + 1, y * pitch + 1, pitch - 2.5, pitch - 2.5);
      }
      for (let x = 0; x < columns; x++) {
        for (let y = 0; y < 7; y++) {
          const n = Math.sin(x * 12.9898 + y * 78.233 + 1) * 43758.5453;
          const value = n - Math.floor(n);
          const density = .25 + .18 * Math.sin(x * .35 - y * .55);
          cell(x, y, palette[value < density ? 1 + Math.floor(value / density * 4) : 0]);
        }
      }
      for (let i = 0; i < 7; i++) {
        const step = (frame - i + 2 * columns) % (2 * columns);
        const x = step < columns ? step : 2 * columns - 1 - step;
        const y = 3 + Math.round(1.6 * Math.sin(step * .28));
        cell(x, y, i < 2 ? "#8052dc" : "#a47be6");
      }
    }
    function sync() {
      clearInterval(timer);
      draw();
      if (!motion.matches && !document.hidden) timer = setInterval(() => { frame++; draw(); }, 220);
    }
    const observer = new ResizeObserver(draw);
    observer.observe(canvas.parentElement);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return {
      draw,
      destroy() {
        clearInterval(timer);
        observer.disconnect();
        motion.removeEventListener("change", sync);
        document.removeEventListener("visibilitychange", sync);
      }
    };
  }

  function mount(root, { content, sections, openSection, replay }) {
    const { profile, album, blog, motto, music } = content;
    const labels = Object.fromEntries(sections.map(({ id, label }) => [id, label]));
    const sectionButton = (id, cls, detail) => {
      const control = button(cls, () => openSection(id, detail));
      control.dataset.section = id;
      return control;
    };
    const page = el("div", "zy-page");
    const layout = el("div", "zy-layout");
    const side = el("aside", "zy-side");
    const portrait = sectionButton("about", "zy-portrait");
    portrait.setAttribute("aria-label", "查看" + profile.name + "的个人介绍");
    portrait.append(picture(profile.avatar, profile.avatarAlt));
    const identity = sectionButton("about", "zy-side-card zy-identity");
    identity.append(el("strong", "", profile.name), el("span", "", profile.englishName), icon("about"));
    side.append(portrait, identity);
    if (profile.interests.length) {
      const interest = el("div", "zy-side-card");
      interest.append(heading("tag", "兴趣标签"));
      const tags = el("div", "zy-tags");
      for (const tag of profile.interests) tags.append(el("span", "", tag));
      interest.append(tags);
      side.append(interest);
    }
    if (blog.posts.length) {
      const recent = el("div", "zy-side-card zy-recent");
      recent.append(heading("clock", "最近更新"));
      const timeline = el("ol", "zy-timeline");
      const latest = window.FinnianPosts.newestFirst(blog.posts).slice(0, 3);
      for (const post of latest) {
        const li = el("li");
        const item = sectionButton("blog", "", { postId: post.id });
        const date = el("time", "", post.date.replaceAll("-", "."));
        date.dateTime = post.time ? post.date + "T" + post.time : post.date;
        item.append(date, el("span", "", post.title));
        li.append(item);
        timeline.append(li);
      }
      recent.append(timeline);
      side.append(recent);
    }

    const body = el("div", "zy-body");
    const header = el("header", "zy-header");
    const title = el("h1", "zy-welcome");
    title.tabIndex = -1;
    title.append(document.createTextNode("Hello, I’m "), el("span", "zy-signature", profile.englishName));
    const introLine = sectionButton("about", "zy-intro");
    introLine.append(icon("about"), el("span", "", profile.intro[0] || profile.name));
    const mottoLine = sectionButton("motto", "zy-motto");
    mottoLine.setAttribute("aria-label", labels.motto + "：" + motto.text);
    mottoLine.title = labels.motto;
    mottoLine.append(icon("motto"), el("span", "", motto.text));
    const toolbar = el("div", "zy-tools");
    const toggle = button("zy-tool", toggleNight);
    const again = button("zy-tool", replay);
    again.title = "重看开场";
    again.setAttribute("aria-label", "重看开场");
    again.append(icon("replay"));
    toolbar.append(toggle, again);
    mountScenery(page, toolbar, content.homeBackground);
    header.append(title, introLine, mottoLine, toolbar);
    const pixels = el("div", "zy-pixels");
    const canvas = el("canvas");
    canvas.setAttribute("aria-hidden", "true");
    pixels.append(canvas);
    const directory = el("section", "zy-directory");
    directory.append(heading("site", "我的空间"));
    const cards = el("div", "zy-cards");
    const cardData = [
      ["about", profile.name + " · " + profile.englishName, "about"],
      ["album", album.length + " 张影像", "album"],
      ["music", music.length + " 首收藏", "music"],
      ["blog", blog.posts.length + " 篇文章", "blog"]
    ];
    for (const [id, description, glyph] of cardData) {
      const card = sectionButton(id, "zy-entry zy-entry-" + id);
      const words = el("span", "zy-entry-copy");
      words.append(el("strong", "", labels[id]), el("small", "", description));
      const badge = el("span", "zy-entry-badge");
      badge.setAttribute("aria-hidden", "true");
      const art = id === "album" ? album[0]?.image : id === "music" ? music[0]?.cover : null;
      if (art) {
        const thumbnail = picture(art);
        badge.classList.add("has-art");
        thumbnail.addEventListener("error", () => {
          badge.classList.remove("has-art");
          badge.replaceChildren(icon(glyph));
        }, { once: true });
        badge.append(thumbnail);
      } else badge.append(icon(glyph));
      card.append(words, badge);
      cards.append(card);
    }
    directory.append(cards);
    const shelf = el("div", "zy-shelf");
    shelf.append(pixels, directory);
    body.append(header, shelf);
    if (album.length) {
      const gallery = el("section", "zy-gallery");
      const galleryBar = el("div", "zy-gallery-bar");
      const allPhotos = sectionButton("album", "zy-all-photos");
      allPhotos.textContent = "查看全部";
      allPhotos.setAttribute("aria-label", "查看全部 " + album.length + " 张照片");
      galleryBar.append(heading("album", "相册速览"), allPhotos);
      gallery.append(galleryBar);
      const photos = el("div", "zy-photos");
      album.slice(0, 3).forEach((photo, photoIndex) => {
        const item = sectionButton("album", "zy-photo", { photoIndex });
        item.setAttribute("aria-label", "查看照片「" + photo.title + "」");
        item.append(picture(photo.image, photo.alt), el("span", "", photo.title));
        photos.append(item);
      });
      gallery.append(photos);
      shelf.append(gallery);
    }
    const footer = el("footer", "zy-footer", "© " + new Date().getFullYear() + " " + profile.englishName);
    layout.append(side, body);
    page.append(layout, footer);
    root.replaceChildren(page);

    let dark = false;
    try { dark = localStorage.getItem("finnian-zyyo-night") === "true"; } catch { /* Browser may disable storage. */ }
    function setPalette() {
      page.classList.toggle("zy-night", dark);
      root.dataset.appearance = dark ? "dark" : "light";
      toggle.setAttribute("aria-pressed", String(dark));
      toggle.setAttribute("aria-label", "深色模式");
      toggle.title = dark ? "切换为浅色模式" : "切换为深色模式";
      toggle.replaceChildren(icon(dark ? "sun" : "moon"));
    }
    function toggleNight() {
      dark = !dark;
      setPalette();
      snake.draw();
      try { localStorage.setItem("finnian-zyyo-night", String(dark)); } catch { /* Session-only preference. */ }
    }
    setPalette();
    const snake = drawSnake(canvas, () => dark);
    return () => {
      snake.destroy();
      delete root.dataset.appearance;
    };
  }
  window.FinnianHome = { mount };
})();
