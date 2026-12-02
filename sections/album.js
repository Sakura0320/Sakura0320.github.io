(() => {
  "use strict";

  let viewer;

  function photoImage(ctx, photo) {
    const img = ctx.image(photo.image, photo.alt);
    img.decoding = "async";
    img.draggable = false;
    return img;
  }

  function icon(ctx, name) {
    const span = ctx.el("span", "fa-icon fa-icon-" + name);
    span.setAttribute("aria-hidden", "true");
    return span;
  }

  function collection(ctx, focusIndex) {
    const { panel, content: { album }, el } = ctx;
    viewer = null;
    if (!album.length) {
      panel.replaceChildren(el("p", "fa-empty", "相册还没有照片。"));
      return;
    }
    const total = el("div", "fa-total");
    total.append(icon(ctx, "photos"), document.createTextNode(album.length + " 张照片"));
    const wall = el("ul", "fa-wall");
    wall.setAttribute("aria-label", "照片列表");
    wall.dataset.layout = album.length === 1 ? "single" : album.length === 2 ? "pair" : "mosaic";

    album.forEach((photo, index) => {
      const item = el("li");
      const link = el("a", "fa-tile");
      link.href = "#album/" + (index + 1);
      link.setAttribute("aria-label", "放大查看「" + photo.title + "」");
      const img = photoImage(ctx, photo);
      if (index > 2) img.loading = "lazy";
      else img.decoding = "auto";
      const text = el("span", "fa-tile-copy");
      text.append(el("strong", "fa-tile-title", photo.title));
      if (index === 0 && photo.caption) text.append(el("span", "fa-tile-caption", photo.caption));
      link.append(img, text, icon(ctx, "enlarge"));
      item.append(link);
      wall.append(item);
    });
    panel.replaceChildren(total, wall);
    if (Number.isInteger(focusIndex)) {
      const link = wall.children[focusIndex]?.firstElementChild;
      link?.focus({ preventScroll: true });
      link?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  function openPhoto(ctx, startIndex) {
    const { panel, content: { album }, el, button } = ctx;
    let current = startIndex;
    const page = el("div", "fa-viewer");
    const bar = el("div", "fa-viewer-bar");
    const back = button("", "fa-back", () => ctx.returnToList("album"));
    back.append(icon(ctx, "back"), document.createTextNode("返回相册"));
    const position = el("span", "fa-position");
    bar.append(back, position);

    const figure = el("figure", "fa-figure");
    const stage = el("div", "fa-stage");
    const frame = el("img", "fa-full-image");
    frame.draggable = false;
    stage.append(frame);
    const caption = el("figcaption", "fa-caption");
    const title = el("h3", "fa-photo-title");
    const description = el("p", "fa-photo-description");
    const note = el("div", "fa-note");
    note.append(title, description);
    const original = el("a", "fa-original", "查看原图");
    original.target = "_blank";
    original.rel = "noopener noreferrer";
    original.append(icon(ctx, "external"));
    caption.append(note, original);
    figure.append(stage, caption);
    page.append(bar, figure);
    const spoken = el("span", "fa-sr");
    spoken.setAttribute("role", "status");
    spoken.setAttribute("aria-atomic", "true");
    const selections = [];

    function select(index, updateRoute) {
      const photo = album[index];
      if (updateRoute) ctx.replaceHash("album/" + (index + 1));
      current = index;
      frame.alt = photo.alt;
      frame.src = photo.image;
      original.href = photo.image;
      original.setAttribute("aria-label", "在新标签页中查看「" + photo.title + "」原图");
      position.textContent = (index + 1) + " / " + album.length;
      position.setAttribute("aria-label", "第 " + (index + 1) + " 张，共 " + album.length + " 张");
      title.textContent = photo.title;
      description.textContent = photo.caption || "";
      description.hidden = !photo.caption;
      spoken.textContent = "第 " + (index + 1) + " 张，" + photo.title;
      selections.forEach((thumb, i) => {
        if (i === index) thumb.setAttribute("aria-current", "true");
        else thumb.removeAttribute("aria-current");
      });
      const thumb = selections[index];
      if (thumb) {
        const strip = thumb.parentElement;
        if (strip.scrollWidth > strip.clientWidth) {
          strip.scrollLeft = thumb.offsetLeft - (strip.clientWidth - thumb.offsetWidth) / 2;
        }
      }
    }

    function advance(step) {
      if (album.length > 1) select((current + step + album.length) % album.length, true);
    }
    if (album.length > 1) {
      const previous = button("", "fa-arrow fa-previous", () => advance(-1));
      const next = button("", "fa-arrow fa-next", () => advance(1));
      previous.setAttribute("aria-label", "上一张");
      next.setAttribute("aria-label", "下一张");
      previous.append(icon(ctx, "back"));
      next.append(icon(ctx, "next"));
      stage.append(previous, next);

      const strip = el("div", "fa-strip");
      strip.setAttribute("role", "group");
      strip.setAttribute("aria-label", "选择照片");
      album.forEach((photo, i) => {
        const thumb = button("", "fa-thumb", () => select(i, true));
        thumb.setAttribute("aria-label", "查看「" + photo.title + "」");
        const preview = photoImage(ctx, photo);
        preview.alt = "";
        preview.loading = "lazy";
        thumb.append(preview);
        selections.push(thumb);
        strip.append(thumb);
      });
      page.append(strip);

      let start;
      stage.addEventListener("pointerdown", event => {
        if (event.pointerType === "mouse" || !event.isPrimary || event.target.closest("button")) return;
        start = { id: event.pointerId, x: event.clientX, y: event.clientY };
        stage.setPointerCapture(event.pointerId);
      });
      stage.addEventListener("pointercancel", () => { start = null; });
      stage.addEventListener("pointerup", event => {
        if (!start || start.id !== event.pointerId) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        start = null;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) advance(dx < 0 ? 1 : -1);
      });
    }
    page.append(spoken);
    panel.replaceChildren(page);
    viewer = { page, advance };
    select(startIndex, false);
  }

  window.FinnianAlbum = {
    render(ctx, route = {}) {
      const index = route.photoIndex;
      if (Number.isInteger(index) && ctx.content.album[index]) openPhoto(ctx, index);
      else collection(ctx, route.focusIndex);
    },
    turn(step) {
      if (viewer?.page.isConnected) viewer.advance(step);
    }
  };
})();
