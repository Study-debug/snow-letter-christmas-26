(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const defaults = {
    to: "亲爱的你",
    from: "",
    message: "愿你累了有人懂，开心有人分享。\n愿所盼有回音，所行皆顺意。\n圣诞快乐，记得替我拥抱自己。"
  };
  const prefix = "XMAS1-";
  const inWeChat = /MicroMessenger/i.test(navigator.userAgent);
  let timer;
  let card = { ...defaults };

  function normalize(value) {
    if (!value || typeof value.to !== "string" || typeof value.from !== "string" ||
        typeof value.message !== "string") throw new Error("Invalid card");
    return {
      to: value.to.trim().slice(0, 24) || defaults.to,
      from: value.from.trim().slice(0, 24),
      message: value.message.trim().slice(0, 180) || defaults.message
    };
  }

  function render() {
    byId("recipient").textContent = card.to + "：";
    byId("letter-signature").textContent = (card.from || "雪夜来信") + " 敬上";
    byId("wish-message").textContent = card.message;
    const sender = byId("wish-sender");
    sender.hidden = !card.from;
    sender.textContent = card.from ? "—— " + card.from : "";
  }

  function status(text) {
    const toast = byId("status");
    toast.textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => { toast.textContent = ""; }, 2300);
  }

  function encode() {
    const data = new TextEncoder().encode(JSON.stringify(card));
    return prefix + btoa(String.fromCharCode(...data))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decode(text) {
    const match = text.match(/^XMAS1-([A-Za-z0-9_-]{5,1600})$/);
    if (!match) throw new Error("Missing card code");
    const data = atob(match[1].replace(/-/g, "+").replace(/_/g, "/"));
    const json = new TextDecoder("utf-8", { fatal: true })
      .decode(Uint8Array.from(data, (element) => element.charCodeAt(0)));
    return normalize(JSON.parse(json));
  }

  function restoreCard() {
    const code = new URLSearchParams(location.hash.slice(1)).get("card");
    try { card = code ? decode(code) : { ...defaults }; }
    catch { card = { ...defaults }; }
    render();
  }

  function cardLink() {
    const url = new URL(location.href);
    url.search = "";
    const customized = Object.keys(defaults).some((key) => card[key] !== defaults[key]);
    url.hash = customized ? "card=" + encode() : "";
    return url.href;
  }

  async function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); return; } catch { /* Use selection instead. */ }
    }
    const field = document.createElement("textarea");
    field.value = text;
    field.style.cssText = "position:fixed;right:0;bottom:0;opacity:0";
    (document.querySelector("dialog[open] .modal") || document.body).append(field);
    field.select();
    const success = document.execCommand("copy");
    field.remove();
    if (!success) throw new Error("Clipboard unavailable");
  }

  function openShare() {
    byId("share-url").value = cardLink();
    byId("share-feedback").hidden = true;
    byId("share-help").textContent = inWeChat
      ? "点右上角「⋯」，选择「发送给朋友」。也可以复制链接发到聊天里。"
      : "复制贺卡链接，粘贴到微信聊天里发送。";
    byId("system-share").hidden = inWeChat || typeof navigator.share !== "function";
    byId("share").showModal();
  }

  function shareFeedback(message) {
    const feedback = byId("share-feedback");
    feedback.textContent = message;
    feedback.hidden = false;
  }

  const snow = byId("snow");
  const snowToggle = byId("snow-toggle");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  function scatter() {
    if (motion.matches) return;
    const colors = ["#ffd888", "#c74d56", "#fff0ca", "#bbddd1"];
    const modal = byId("wish").querySelector(".modal");
    const box = modal.querySelector(".gift-mark");
    for (let i = 0; i < 19; i++) {
      const piece = document.createElement("i");
      const angle = i / 19 * Math.PI * 2;
      const radius = 52 + Math.random() * 77;
      piece.className = "confetti";
      piece.setAttribute("aria-hidden", "true");
      piece.style.setProperty("--x", box.offsetLeft + box.offsetWidth / 2 + "px");
      piece.style.setProperty("--y", box.offsetTop + box.offsetHeight / 2 + "px");
      piece.style.setProperty("--dx", Math.cos(angle) * radius + "px");
      piece.style.setProperty("--dy", Math.sin(angle) * radius + "px");
      piece.style.setProperty("--angle", (Math.random() * 460 - 230) + "deg");
      piece.style.setProperty("--color", colors[i % colors.length]);
      modal.append(piece);
      setTimeout(() => piece.remove(), 760);
    }
  }

  if (!motion.matches) {
    for (let i = 0; i < 24; i++) {
      const flake = document.createElement("i");
      flake.className = "flake";
      flake.style.setProperty("--left", (i * 38.2 % 100) + "%");
      flake.style.setProperty("--size", (1.8 + i % 4 * .75) + "px");
      flake.style.setProperty("--opacity", .24 + i % 6 * .091);
      flake.style.setProperty("--time", (7 + i % 7 * 1.3) + "s");
      flake.style.setProperty("--delay", (-i * .61) + "s");
      flake.style.setProperty("--drift", (i % 2 === 0 ? 36 : -30) + "px");
      snow.append(flake);
    }
  } else {
    snowToggle.setAttribute("aria-pressed", "false");
    snowToggle.disabled = true;
  }

  snowToggle.addEventListener("click", () => {
    const next = snowToggle.getAttribute("aria-pressed") !== "true";
    snowToggle.setAttribute("aria-pressed", String(next));
    snow.hidden = !next;
  });
  byId("open-gift").addEventListener("click", () => {
    byId("wish").showModal();
    requestAnimationFrame(scatter);
  });
  byId("copy-wish").addEventListener("click", async () => {
    try { await copy(card.message); status("祝福已复制"); }
    catch { status("复制失败，可以长按祝福文字复制"); }
  });
  byId("edit-card").addEventListener("click", () => {
    byId("to").value = card.to;
    byId("from").value = card.from;
    byId("message").value = card.message;
    byId("editor").showModal();
  });
  byId("card-form").addEventListener("submit", (event) => {
    event.preventDefault();
    card = normalize({ to: byId("to").value, from: byId("from").value, message: byId("message").value });
    history.replaceState(null, "", cardLink());
    render();
    byId("editor").close();
    openShare();
  });
  byId("open-share").addEventListener("click", openShare);
  byId("copy-link").addEventListener("click", async () => {
    const input = byId("share-url");
    try { await copy(input.value); shareFeedback("链接已复制，可以发到微信了。"); }
    catch {
      input.focus();
      input.select();
      shareFeedback("请长按链接复制。");
    }
  });
  byId("system-share").addEventListener("click", async () => {
    try {
      await navigator.share({ title: document.title, url: cardLink() });
    } catch (error) {
      if (error.name !== "AbortError") shareFeedback("可以复制贺卡链接发送。");
    }
  });
  for (const dialog of document.querySelectorAll("dialog")) {
    dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
  window.addEventListener("hashchange", restoreCard);
  restoreCard();
})();
