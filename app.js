(() => {
  "use strict";

  const { profile, motto, album, music, blog } = window.SITE_CONTENT;
  const byId = id => document.getElementById(id);
  const home = byId("home");
  const dialog = byId("panel");
  const panelTitle = byId("panel-title");
  const panel = byId("panel-content");
  const topics = [
    { id: "about", label: "个人介绍" },
    { id: "motto", label: "座右铭" },
    { id: "album", label: "人生相册" },
    { id: "music", label: "我的音乐" },
    { id: "blog", label: "我的博客" }
  ];
  let disposeHome;
  let sectionTrigger;
  let opening;
  let phase = "intro";
  let displayedTopic = "";
  let photoIndex = -1;
  let lastRouteUrl = "";

  function el(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = value;
    return node;
  }
  function image(src, alt) {
    const img = el("img");
    img.alt = alt || "";
    img.src = src;
    return img;
  }
  function button(label, className, action) {
    const node = el("button", className, label);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }
  function website(label, url, className = "btn") {
    const link = el("a", className, label);
    link.href = url;
    link.rel = "noopener noreferrer";
    link.target = "_blank";
    return link;
  }
  function paragraphs(root, text) {
    for (const line of text) root.append(el("p", "", line));
  }
  const fullName = profile.name + " · " + profile.englishName;
  document.title = fullName + " · 个人主页";
  document.querySelector('meta[name="description"]').content = profile.intro.join(" ");

  function openSection(id, detail = {}) {
    if (!Object.hasOwn(views, id)) return;
    sectionTrigger = home.contains(document.activeElement) ? document.activeElement : null;
    if (id === "album" && Number.isInteger(detail.photoIndex) && album[detail.photoIndex]) {
      location.hash = "album/" + (detail.photoIndex + 1);
    } else if (id === "blog" && blog.posts.some(post => post.id === detail.postId)) {
      location.hash = "blog/" + encodeURIComponent(detail.postId);
    } else {
      location.hash = id;
    }
  }
  function replay() {
    history.pushState(null, "", location.pathname + location.search);
    syncRoute();
    byId("intro").querySelector(".enter")?.focus({ preventScroll: true });
  }
  function clearHome() {
    disposeHome?.();
    disposeHome = undefined;
    sectionTrigger = null;
    home.replaceChildren();
  }
  function mountHome() {
    if (disposeHome) return;
    disposeHome = window.FinnianHome.mount(home, {
      content: window.SITE_CONTENT, sections: topics, openSection, replay
    });
    home.scrollTop = 0;
  }

  function showAbout() {
    const identity = el("div", "profile-id");
    identity.append(image(profile.avatar, profile.avatarAlt), el("h3", "", fullName));
    panel.append(identity);
    paragraphs(panel, [...profile.intro, ...profile.about]);
    if (profile.interests.length) {
      const tags = el("div", "interests");
      for (const item of profile.interests) tags.append(el("span", "", item));
      panel.append(tags);
    }
    const contacts = el("div", "actions");
    for (const item of profile.links) contacts.append(website(item.label, item.url));
    if (profile.email) {
      const email = el("a", "btn", profile.email);
      email.href = "mailto:" + profile.email;
      contacts.append(email);
    }
    if (contacts.childElementCount) panel.append(contacts);
  }

  function showMotto() {
    panel.append(el("blockquote", "", motto.text));
    if (motto.source) panel.append(el("p", "quote-source", "—— " + motto.source));
  }

  function showAlbum(focusIndex) {
    photoIndex = -1;
    panel.replaceChildren();
    if (!album.length) { panel.append(el("p", "muted", "相册还没有照片。")); return; }
    const tiles = el("div", "album-grid");
    album.forEach((photo, index) => {
      const tile = button("", "photo-tile", () => { location.hash = "album/" + (index + 1); });
      tile.setAttribute("aria-label", "放大查看「" + photo.title + "」");
      const preview = image(photo.image, photo.alt);
      preview.loading = "lazy";
      tile.append(preview, el("span", "", photo.title));
      tiles.append(tile);
    });
    panel.append(tiles);
    if (Number.isInteger(focusIndex)) tiles.children[focusIndex]?.focus();
  }

  function viewPhoto(index, focusControl = "back") {
    photoIndex = (index + album.length) % album.length;
    const photo = album[photoIndex];
    const back = button("返回相册", "btn", () => {
      history.replaceState(null, "", "#album");
      lastRouteUrl = location.href;
      showAlbum(photoIndex);
    });
    const figure = el("figure", "photo-view");
    const caption = el("figcaption");
    caption.append(el("strong", "", photo.title), document.createTextNode(photo.caption || ""));
    figure.append(image(photo.image, photo.alt), caption);
    panel.replaceChildren(back, figure);
    let focus = back;
    if (album.length > 1) {
      const controls = el("div", "photo-controls");
      const previous = button("上一张", "btn", () => turnPhoto(-1));
      const next = button("下一张", "btn", () => turnPhoto(1));
      const position = el("span", "meta", (photoIndex + 1) + " / " + album.length);
      position.setAttribute("aria-label", "第 " + (photoIndex + 1) + " 张，共 " + album.length + " 张");
      controls.append(previous, position, next);
      panel.append(controls);
      if (focusControl === "next") focus = next;
      if (focusControl === "previous") focus = previous;
    }
    focus.focus({ preventScroll: true });
  }
  function turnPhoto(step) {
    const index = (photoIndex + step + album.length) % album.length;
    history.replaceState(null, "", "#album/" + (index + 1));
    lastRouteUrl = location.href;
    viewPhoto(index, step > 0 ? "next" : "previous");
  }

  function showMusic() {
    if (!music.length) { panel.append(el("p", "muted", "歌单里暂时还没有曲目。")); return; }
    const track = el("div", "track");
    const cover = el("img");
    const info = el("div");
    const title = el("h3");
    const artist = el("p", "muted");
    const player = el("audio");
    player.controls = true;
    player.preload = "metadata";
    const feedback = el("p", "muted");
    feedback.setAttribute("role", "status");
    feedback.hidden = true;
    player.addEventListener("error", () => {
      feedback.textContent = "这首曲目暂时无法播放，请检查音频文件或选择其他曲目。";
      feedback.hidden = false;
    });
    info.append(title, artist, player, feedback);
    track.append(cover, info);
    panel.append(track);
    const playlist = el("ul", "track-list");
    function selectTrack(index) {
      const song = music[index];
      player.pause();
      feedback.hidden = true;
      track.classList.toggle("no-cover", !song.cover);
      cover.hidden = !song.cover;
      if (song.cover) { cover.src = song.cover; cover.alt = song.coverAlt || ""; }
      title.textContent = song.title;
      artist.textContent = song.artist;
      player.setAttribute("aria-label", "播放 " + song.title);
      player.src = song.src;
      [...playlist.querySelectorAll("button")].forEach((item, i) => item.setAttribute("aria-current", String(i === index)));
    }
    if (music.length > 1) {
      music.forEach((song, index) => {
        const li = el("li");
        const item = button(song.title, "track-item", () => {
          selectTrack(index);
          player.play().catch(() => { /* The native controls remain available. */ });
        });
        item.append(el("span", "", song.artist));
        li.append(item);
        playlist.append(li);
      });
      panel.append(playlist);
    }
    selectTrack(0);
  }

  function showBlog(post) {
    if (post) {
      const back = el("a", "btn", "返回文章列表");
      back.href = "#blog";
      const article = el("article", "article");
      article.append(el("span", "meta", post.date + "　/　" + post.category), el("h3", "", post.title));
      if (post.summary) article.append(el("p", "muted", post.summary));
      paragraphs(article, post.body);
      if (post.url) article.append(website("阅读原文", post.url));
      panel.append(back, article);
      return;
    }
    const list = el("div", "posts");
    for (const item of [...blog.posts].sort((a,b) => b.date.localeCompare(a.date))) {
      const link = el("a", "post-link");
      link.href = "#blog/" + encodeURIComponent(item.id);
      link.append(el("span", "meta", item.date + "　/　" + item.category), el("strong", "", item.title), el("small", "", item.summary));
      list.append(link);
    }
    if (!list.childElementCount && !blog.url) list.append(el("p", "muted", "第一篇文章正在酝酿。"));
    panel.append(list);
    if (blog.url) {
      const actions = el("div", "actions");
      actions.append(website("访问我的博客", blog.url));
      panel.append(actions);
    }
  }

  const views = {
    about: showAbout, motto: showMotto, music: showMusic,
    album: route => Number.isInteger(route.photoIndex) ? viewPhoto(route.photoIndex) : showAlbum(),
    blog: route => showBlog(route.post)
  };
  function readRoute() {
    const fragment = location.hash.slice(1);
    if (fragment === "home" || Object.hasOwn(views, fragment)) return { id: fragment };
    if (fragment.startsWith("album/")) {
      const index = Number(fragment.slice(6)) - 1;
      return { id: "album", photoIndex: Number.isInteger(index) && album[index] ? index : undefined };
    }
    if (fragment.startsWith("blog/")) {
      let slug;
      try { slug = decodeURIComponent(fragment.slice(5)); } catch { return { id: "blog" }; }
      return { id: "blog", post: blog.posts.find(item => item.id === slug) };
    }
    return null;
  }
  function stopAudio() { panel.querySelector("audio")?.pause(); }

  function syncRoute() {
    if (phase === "leaving") return;
    lastRouteUrl = location.href;
    const route = readRoute();
    if (!route) {
      if (phase === "inside") {
        stopAudio();
        if (dialog.open) dialog.close();
        panel.replaceChildren();
        displayedTopic = "";
        home.inert = true;
        home.classList.remove("visible");
        clearHome();
        phase = "intro";
        opening.replay();
      }
      return;
    }
    if (phase === "intro") { opening.enter(route.id === "home" ? null : route.id); return; }
    mountHome();
    home.inert = false;
    home.classList.add("visible");
    if (route.id === "home") {
      const previous = displayedTopic;
      stopAudio();
      if (dialog.open) dialog.close();
      panel.replaceChildren();
      displayedTopic = "";
      const focused = previous && (sectionTrigger?.isConnected ? sectionTrigger : home.querySelector('[data-section="' + previous + '"]'));
      (focused || home).focus({ preventScroll: true });
      sectionTrigger = null;
      return;
    }
    stopAudio();
    panel.replaceChildren();
    photoIndex = -1;
    displayedTopic = route.id;
    panelTitle.textContent = topics.find(topic => topic.id === route.id).label;
    views[route.id](route);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    const focusControl = Number.isInteger(route.photoIndex) ? panel.querySelector("button") : byId("panel-close");
    focusControl.focus({ preventScroll: true });
  }

  function closePanel() {
    history.replaceState(null, "", "#home");
    syncRoute();
  }
  byId("panel-close").addEventListener("click", closePanel);
  dialog.addEventListener("cancel", event => { event.preventDefault(); closePanel(); });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closePanel();
  });
  dialog.addEventListener("keydown", event => {
    if (displayedTopic !== "album" || photoIndex < 0 || album.length < 2) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      turnPhoto(event.key === "ArrowRight" ? 1 : -1);
    }
  });
  // Browsers can dispatch both events for the same history navigation.
  function locationChanged() {
    if (lastRouteUrl !== location.href) syncRoute();
  }
  window.addEventListener("popstate", locationChanged);
  window.addEventListener("hashchange", locationChanged);

  const initial = readRoute();
  phase = initial ? "inside" : "intro";
  opening = window.SimonIntro.mount(byId("intro"), {
    title: profile.englishName,
    subtitle: "你好，我是" + profile.name + "。 " + motto.text,
    enterLabel: "PRESS START",
    shortcuts: topics.map(({id, label}) => ({id, label})),
    initiallyHidden: Boolean(initial),
    onEnter(id) {
      phase = "leaving";
      mountHome();
      home.classList.add("visible");
      if (!readRoute()) {
        history.pushState(null, "", "#home");
        if (id && Object.hasOwn(views, id)) history.pushState(null, "", "#" + id);
      }
    },
    onComplete() {
      phase = "inside";
      syncRoute();
    }
  });
  syncRoute();
})();
