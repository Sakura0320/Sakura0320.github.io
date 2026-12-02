(() => {
  "use strict";

  const { profile, motto, album, blog } = window.SITE_CONTENT;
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
  let displayedPostId;
  let displayedPhotoIndex;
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
  byId("panel-owner").textContent = profile.englishName;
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
    const name = el("div");
    name.append(el("h3", "", profile.name), el("span", "profile-signature", profile.englishName));
    identity.append(image(profile.avatar, profile.avatarAlt), name);
    panel.append(identity);
    const story = el("div", "profile-story");
    paragraphs(story, [...profile.intro, ...profile.about]);
    panel.append(story);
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

  function replaceHash(fragment) {
    history.replaceState(history.state, "", "#" + fragment);
    lastRouteUrl = location.href;
    displayedPhotoIndex = readRoute()?.photoIndex;
  }

  function returnToList(topic) {
    const origin = history.state?.finnianList;
    if (origin?.topic === topic && origin.depth > 0) {
      history.go(-origin.depth);
      return;
    }
    history.replaceState(null, "", "#" + topic);
    syncRoute();
  }

  const sectionContext = {
    panel, content: window.SITE_CONTENT, el, image, button, website, paragraphs, replaceHash, returnToList
  };
  const views = {
    about: showAbout, motto: showMotto,
    album: route => window.FinnianAlbum.render(sectionContext, route),
    music: () => window.FinnianMusic.render(sectionContext),
    blog: route => window.FinnianBlog.render(sectionContext, route)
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
  function stopMedia() {
    for (const player of panel.querySelectorAll("audio, video")) player.pause();
  }

  function syncRoute() {
    if (phase === "leaving") return;
    lastRouteUrl = location.href;
    const route = readRoute();
    if (!route) {
      if (phase === "inside") {
        stopMedia();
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
      stopMedia();
      if (dialog.open) dialog.close();
      panel.replaceChildren();
      displayedTopic = "";
      const focused = previous && (sectionTrigger?.isConnected ? sectionTrigger : home.querySelector('[data-section="' + previous + '"]'));
      (focused || home).focus({ preventScroll: true });
      sectionTrigger = null;
      return;
    }
    const previousTopic = displayedTopic;
    const returnToPost = previousTopic === "blog" && route.id === "blog" && !route.post ? displayedPostId : null;
    if (previousTopic === "album" && route.id === "album" && !Number.isInteger(route.photoIndex)) {
      route.focusIndex = displayedPhotoIndex;
    }
    stopMedia();
    panel.replaceChildren();
    displayedTopic = route.id;
    displayedPostId = route.post?.id;
    displayedPhotoIndex = route.photoIndex;
    dialog.dataset.topic = route.id;
    dialog.toggleAttribute("data-detail", Number.isInteger(route.photoIndex) || Boolean(route.post));
    for (const link of dialog.querySelectorAll(".panel-nav a")) {
      if (link.hash === "#" + route.id) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    panelTitle.textContent = topics.find(topic => topic.id === route.id).label;
    if (!dialog.open) dialog.showModal();
    views[route.id](route);
    dialog.scrollTop = 0;
    const postLink = returnToPost && [...panel.querySelectorAll("a[href]")].find(link => link.hash === "#blog/" + encodeURIComponent(returnToPost));
    if (postLink) postLink.focus();
    else if (route.post) {
      const heading = panel.querySelector("article h3, article h2, article h1");
      if (heading) heading.tabIndex = -1;
      (heading || byId("panel-close")).focus({ preventScroll: true });
    } else if (Number.isInteger(route.photoIndex)) {
      (panel.querySelector("button") || byId("panel-close")).focus({ preventScroll: true });
    } else if (!Number.isInteger(route.focusIndex)) panelTitle.focus({ preventScroll: true });
  }

  function closePanel() {
    history.replaceState(null, "", "#home");
    syncRoute();
  }
  byId("panel-close").addEventListener("click", closePanel);
  dialog.addEventListener("cancel", event => { event.preventDefault(); closePanel(); });
  dialog.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const [topic, detail] = link.hash.slice(1).split("/");
    if (topic !== displayedTopic || (topic !== "blog" && topic !== "album")) return;
    if (!detail) {
      if (dialog.hasAttribute("data-detail")) {
        event.preventDefault();
        returnToList(topic);
      }
      return;
    }
    event.preventDefault();
    const origin = history.state?.finnianList;
    const depth = !dialog.hasAttribute("data-detail") ? 1 : origin?.topic === topic ? origin.depth + 1 : 0;
    history.pushState(depth ? { finnianList: { topic, depth } } : null, "", link.hash);
    syncRoute();
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closePanel();
  });
  dialog.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (displayedTopic !== "album" || !dialog.hasAttribute("data-detail") || album.length < 2) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      window.FinnianAlbum.turn(event.key === "ArrowRight" ? 1 : -1);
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
