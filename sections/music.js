(() => {
  "use strict";

  const symbols = {
    play: "M8 5v14l11-7z",
    pause: "M7 5h4v14H7zm6 0h4v14h-4z",
    previous: "M6 5h2v14H6zm3 7 10-7v14z",
    next: "M16 5h2v14h-2zM5 5l10 7-10 7z",
    music: "M11 4v12.15a4 4 0 1 0 2 3.46V8l6-1.35V4z",
    sound: "M3 9h4l5-4v14l-5-4H3z M15 8c2.6 2.2 2.6 5.8 0 8m2.8-10.8c4.2 3.5 4.2 10.1 0 13.6",
    muted: "M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6",
    loop: "m15 2 3 3-3 3M18 5H8a5 5 0 0 0-5 5m6 12-3-3 3-3m-3 3h10a5 5 0 0 0 5-5"
  };

  function icon(name) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const path = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    path.setAttribute("d", symbols[name]);
    if (["sound", "muted", "loop"].includes(name)) {
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.65");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
    } else {
      path.setAttribute("fill", "currentColor");
    }
    svg.append(path);
    return svg;
  }

  function clock(seconds) {
    if (!Number.isFinite(seconds)) return "–:––";
    const whole = Math.floor(Math.max(0, seconds));
    return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
  }

  function render({ panel, content, el, button }) {
    const songs = content.music;
    if (!songs.length) {
      panel.append(el("p", "muted", "歌单里暂时还没有曲目。"));
      return;
    }
    let current = 0;
    const room = el("section", "music-room");
    const player = el("audio");
    player.preload = "metadata";
    const deck = el("div", "music-deck");
    const art = el("div", "music-art");
    const vinyl = el("div", "music-vinyl");
    vinyl.setAttribute("aria-hidden", "true");
    const sleeve = el("div", "music-sleeve");
    const fallback = el("span", "music-cover-fallback");
    fallback.append(icon("music"));
    fallback.setAttribute("aria-hidden", "true");
    const cover = el("img", "music-cover");
    cover.addEventListener("error", () => { cover.hidden = true; });
    sleeve.append(fallback, cover);
    art.append(vinyl, sleeve);

    const details = el("div", "music-details");
    const heading = el("h3", "music-song-title");
    const artist = el("p", "music-artist");
    const timeline = el("div", "music-timeline");
    const progress = el("input", "music-progress");
    progress.type = "range";
    progress.min = "0";
    progress.step = "0.1";
    progress.setAttribute("aria-label", "播放进度");
    const times = el("div", "music-times");
    times.setAttribute("aria-hidden", "true");
    const elapsed = el("span");
    const total = el("span");
    times.append(elapsed, total);
    timeline.append(progress, times);
    const controls = el("div", "music-controls");
    controls.classList.toggle("has-queue", songs.length > 1);
    const transport = el("div", "music-transport");
    const options = el("div", "music-options");
    const feedback = el("p", "music-feedback");
    feedback.setAttribute("role", "status");
    feedback.hidden = true;
    const rows = [];

    function iconButton(label, symbol, action) {
      const control = button("", "music-icon-button", action);
      control.setAttribute("aria-label", label);
      control.title = label;
      control.append(icon(symbol));
      return control;
    }
    function report(message) {
      feedback.textContent = message;
      feedback.hidden = !message;
    }
    function start() {
      report("");
      if (player.error) player.load();
      const requestedSong = current;
      player.play().catch(error => {
        if (error.name === "AbortError" || requestedSong !== current || !room.isConnected) return;
        report(error.name === "NotSupportedError"
          ? "暂时无法播放这首曲目，请检查网络或音频文件。"
          : "播放暂时中断，请再点一次播放。");
      });
    }
    function togglePlayback() {
      if (player.paused || player.ended) start();
      else player.pause();
    }
    const play = button("", "music-play", togglePlayback);
    const playGlyph = el("span", "music-play-icon");
    const playLabel = el("span");
    play.append(playGlyph, playLabel);
    if (songs.length > 1) transport.append(iconButton("上一首", "previous", () => select((current + songs.length - 1) % songs.length, true)));
    transport.append(play);
    if (songs.length > 1) transport.append(iconButton("下一首", "next", () => select((current + 1) % songs.length, true)));
    const mute = iconButton("静音", "sound", () => { player.muted = !player.muted; });
    mute.setAttribute("aria-pressed", "false");
    const loop = iconButton("单曲循环", "loop", () => {
      player.loop = !player.loop;
      loop.setAttribute("aria-pressed", String(player.loop));
    });
    loop.setAttribute("aria-pressed", "false");
    options.append(loop, mute);
    controls.append(transport, options);
    details.append(heading, artist, timeline, controls, feedback);
    deck.append(art, details);
    room.append(deck, player);

    function updatePlayback() {
      const playing = !player.paused && !player.ended;
      room.classList.toggle("is-playing", playing);
      playGlyph.replaceChildren(icon(playing ? "pause" : "play"));
      playLabel.textContent = playing ? "暂停" : player.ended ? "重播" : "播放";
      rows.forEach((row, i) => {
        const active = i === current;
        row.setAttribute("aria-current", String(active));
        row.setAttribute("aria-label", (active && playing ? "暂停" : "播放") + "「" + songs[i].title + "」");
      });
    }
    function updateTime() {
      const duration = player.duration;
      const ready = Number.isFinite(duration) && duration > 0;
      progress.disabled = !ready;
      progress.max = ready ? String(duration) : "1";
      progress.value = ready ? String(player.currentTime) : "0";
      progress.style.setProperty("--played", (ready ? player.currentTime / duration * 100 : 0) + "%");
      elapsed.textContent = clock(player.currentTime);
      total.textContent = clock(duration);
      progress.setAttribute("aria-valuetext", ready ? elapsed.textContent + " / " + total.textContent : "正在读取时长");
    }
    progress.addEventListener("input", () => {
      if (Number.isFinite(player.duration)) player.currentTime = Number(progress.value);
      updateTime();
    });
    progress.addEventListener("keydown", event => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      player.currentTime = Math.min(player.duration, Math.max(0, player.currentTime + (event.key === "ArrowRight" ? 5 : -5)));
      updateTime();
    });

    function select(index, autoplay) {
      current = index;
      const song = songs[current];
      player.pause();
      report("");
      cover.hidden = !song.cover;
      cover.alt = song.coverAlt || "";
      if (song.cover) cover.src = song.cover;
      else cover.removeAttribute("src");
      heading.textContent = song.title;
      artist.textContent = song.artist;
      player.setAttribute("aria-label", song.title);
      player.src = song.src;
      player.load();
      updateTime();
      updatePlayback();
      if (autoplay) start();
    }

    if (songs.length > 1) {
      const listHeading = el("h4", "music-list-heading", "播放列表");
      const queue = el("ol", "music-queue");
      for (const [i, song] of songs.entries()) {
        const li = el("li");
        const row = button("", "music-row", () => { if (i === current) togglePlayback(); else select(i, true); });
        const number = el("span", "music-row-number", String(i + 1));
        number.setAttribute("aria-hidden", "true");
        const rowTitle = el("strong", "", song.title);
        const by = el("span", "music-row-artist", song.artist);
        row.append(number, rowTitle, by);
        li.append(row);
        queue.append(li);
        rows.push(row);
      }
      room.append(listHeading, queue);
    }
    for (const event of ["loadedmetadata", "durationchange", "timeupdate", "seeked"]) player.addEventListener(event, updateTime);
    for (const event of ["play", "pause"]) player.addEventListener(event, updatePlayback);
    player.addEventListener("volumechange", () => {
      mute.setAttribute("aria-pressed", String(player.muted));
      mute.replaceChildren(icon(player.muted ? "muted" : "sound"));
    });
    player.addEventListener("error", () => {
      if (player.error) report("暂时无法播放这首曲目，请检查网络或音频文件。");
      updatePlayback();
    });
    player.addEventListener("ended", () => {
      if (room.isConnected && current + 1 < songs.length) select(current + 1, true);
      else updatePlayback();
    });
    panel.append(room);
    select(0, false);
  }

  window.FinnianMusic = { render };
})();
