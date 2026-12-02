(() => {
  "use strict";

  const postUrl = post => "#blog/" + encodeURIComponent(post.id);

  function metadata(el, post) {
    const meta = el("div", "journal-meta");
    if (post.category) meta.append(el("span", "journal-category", post.category));
    if (post.date) {
      const date = el("time", "", [post.date.replaceAll("-", "."), post.time].filter(Boolean).join(" "));
      date.dateTime = post.time ? post.date + "T" + post.time : post.date;
      meta.append(date);
    }
    return meta;
  }

  function addCover(ctx, parent, cover, eager) {
    if (!cover) return;
    const frame = ctx.el("div", "journal-cover");
    const img = ctx.image(cover.src, cover.alt || "");
    img.loading = eager ? "eager" : "lazy";
    img.decoding = "async";
    img.addEventListener("error", () => {
      frame.remove();
      parent.classList.remove("has-journal-cover");
    }, { once: true });
    frame.append(img);
    parent.append(frame);
    parent.classList.add("has-journal-cover");
  }

  function arrow(el, direction = "next") {
    const glyph = el("span", "journal-arrow " + direction);
    glyph.setAttribute("aria-hidden", "true");
    return glyph;
  }

  function headline(el, title) {
    const heading = el("h3", "journal-title");
    // Keep short Chinese clauses together while allowing longer ones to wrap.
    const clauses = title.match(/[^，、。！？；：]*[，、。！？；：]+|[^，、。！？；：]+/gu) || [title];
    for (const clause of clauses) {
      if (heading.hasChildNodes()) heading.append(el("wbr"));
      heading.append(el("span", "journal-clause", clause));
    }
    return heading;
  }

  function entry(ctx, post, featured, eager) {
    const { el } = ctx;
    const link = el("a", featured ? "journal-lead" : "journal-row");
    link.href = postUrl(post);
    link.setAttribute("aria-label", "阅读「" + post.title + "」");
    addCover(ctx, link, window.FinnianPosts.previewImage(post), eager);
    const copy = el("div", "journal-copy");
    copy.append(metadata(el, post), headline(el, post.title));
    if (post.summary) copy.append(el("p", "journal-summary", post.summary));
    if (featured) {
      const action = el("span", "journal-action", "阅读全文");
      action.append(arrow(el));
      copy.append(action);
    }
    link.append(copy);
    if (!featured) link.append(arrow(el));
    return link;
  }

  function listing(ctx, posts) {
    const { el, website, content } = ctx;
    const journal = el("div", "blog-journal");
    if (posts.length) {
      journal.append(entry(ctx, posts[0], true, true));
      if (posts.length > 1) {
        const more = el("section", "journal-more");
        more.setAttribute("aria-label", "更多文章");
        posts.slice(1).forEach((post, index) => more.append(entry(ctx, post, false, index < 2)));
        journal.append(more);
      }
    } else {
      journal.append(el("p", "journal-empty", "暂时没有公开文章。"));
    }
    if (content.blog.url) {
      const link = website("访问我的博客", content.blog.url, "journal-outside");
      link.append(arrow(el, "out"));
      journal.append(link);
    }
    return journal;
  }

  function reader(ctx, post, posts) {
    const { el, paragraphs, website } = ctx;
    const article = el("article", "journal-reader");
    const back = el("a", "journal-back");
    back.href = "#blog";
    back.append(arrow(el, "back"), document.createTextNode("返回文章列表"));
    const header = el("header", "journal-reader-head");
    header.append(metadata(el, post), headline(el, post.title));
    if (post.summary) header.append(el("p", "journal-summary", post.summary));
    article.append(back, header);
    if (post.cover && !post.media?.some(item => item.src === post.cover)) {
      addCover(ctx, article, { src: post.cover, alt: post.coverAlt }, true);
    }

    const body = el("div", "journal-prose");
    paragraphs(body, post.body || []);
    if (post.media?.length) {
      const gallery = el("ol", "journal-gallery");
      gallery.setAttribute("aria-label", "文章照片与视频");
      for (const [i, item] of post.media.entries()) {
        const frame = el("li");
        if (item.type === "video") {
          const video = el("video");
          video.controls = true;
          video.playsInline = true;
          video.preload = "none";
          video.src = item.src;
          video.setAttribute("aria-label", item.alt || "视频 " + (i + 1));
          frame.append(video);
        } else {
          const link = website("", item.src, "journal-photo");
          link.setAttribute("aria-label", item.alt ? "查看原图：" + item.alt : "查看第 " + (i + 1) + " 张原图");
          const img = ctx.image(item.src, item.alt || "");
          img.loading = "lazy";
          img.decoding = "async";
          link.append(img);
          frame.append(link);
        }
        gallery.append(frame);
      }
      body.append(gallery);
    }
    if (post.url) {
      const original = website("阅读原文", post.url, "journal-outside");
      original.append(arrow(el, "out"));
      body.append(original);
    }
    article.append(body);

    if (posts.length > 1) {
      const index = posts.findIndex(item => item.id === post.id);
      const next = posts[(index + 1) % posts.length];
      const continuation = el("a", "journal-continue");
      continuation.href = postUrl(next);
      const copy = el("div");
      copy.append(el("small", "", "接着读"), el("strong", "", next.title));
      continuation.append(copy, arrow(el));
      article.append(continuation);
    }
    return article;
  }

  function render(ctx, route = {}) {
    const posts = window.FinnianPosts.newestFirst(ctx.content.blog.posts);
    ctx.panel.replaceChildren(route.post ? reader(ctx, route.post, posts) : listing(ctx, posts));
  }

  window.FinnianBlog = { render };
})();
