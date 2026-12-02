(() => {
  "use strict";

  function newestFirst(posts) {
    const days = new Map();
    for (const post of posts) {
      if (!days.has(post.date)) days.set(post.date, []);
      days.get(post.date).push(post);
    }
    const ordered = [];
    for (const date of [...days.keys()].sort().reverse()) {
      const day = days.get(date);
      const timed = day.filter(post => post.time)
        .sort((a, b) => b.time.padEnd(8, ":00").localeCompare(a.time.padEnd(8, ":00")));
      let index = 0;
      // Keep date-only entries in their source positions; their time of day is unknown.
      for (const post of day) ordered.push(post.time ? timed[index++] : post);
    }
    return ordered;
  }

  function previewImage(post) {
    if (post.cover) return { src: post.cover, alt: post.coverAlt };
    return post.media?.find(item => item.type === "image" && item.src);
  }

  window.FinnianPosts = { newestFirst, previewImage };
})();
