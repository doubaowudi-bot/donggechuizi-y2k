(() => {
  "use strict";
  const selector = ".guide,button:not(.brand),h1,h2,h3,.context,.eyebrow,.category,.badge,.tier-label,.ladder-sub,.poster-subtitle,.demo-top span,.demo-caption,.demo-option,.intro,.result-quote,.sheet-note,.upload-hint,.status-line,#toast";
  const dictionary = (
    "前女友 前男友 分手前 为什么 突然提起 突然 提起 附加题 分享海报 保存海报 分享链接 " +
    "邀请朋友来猜 我也要出题 我的答卷 最近答卷 出一份卷子 接朋友的卷子 换个人答题 封好卷子 " +
    "下一题 上一题 不挂科 默契天梯 怎么做 怎么选 可不答 点选 备选 跳过 直接交卷 交卷 " +
    "出自己的卷子 自己的 看对错 四字答案 四个字 小可爱 就此作废 作废 约定 明确拒绝 " +
    "直接答应 暂不答应 答应 拒绝 履行 突然找 你的 不回复 这条邀约 " +
    "洗完澡 准备睡觉 但是 朋友 出去 吃宵夜 老同学 室友 帮忙 拿外卖 通常 回应 " +
    "描述 答完 跳过后 朋友的成绩 继续邀请 还没有人 发给朋友 哪只 每一题 " +
    "我的卷子 查看天梯 答题邀请"
  ).split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length);

  const segmenter = typeof Intl !== "undefined" && Intl.Segmenter
    ? new Intl.Segmenter("zh-CN", { granularity: "word" })
    : null;
  const len = (s) => Array.from(s).length;
  const punct = /^[，。；！？、：,.!?;:）」』”）)的了吗呢吧]+$/u;

  function words(text) {
    const out = [];
    let i = 0;
    while (i < text.length) {
      const rest = text.slice(i);
      let m = rest.match(/^[「『“][^」』”]*[」』”]/u)
        || rest.match(/^\d{1,4}(?:年|月|日)(?:\d{1,2}(?:月|日))*/u)
        || rest.match(/^[A-Za-z0-9]+(?:[.:+/-][A-Za-z0-9]+)*/u)
        || rest.match(/^\s+/u);
      let token = m ? m[0] : dictionary.find((x) => rest.startsWith(x));
      if (!token) {
        const ch = Array.from(rest)[0];
        let end = i + ch.length;
        const stop = (r) =>
          /^[「『“A-Za-z0-9\s，。；！？、：,.;!?]/u.test(r) ||
          dictionary.some((x) => r.startsWith(x));
        if (!stop(rest)) {
          while (end < text.length && !stop(text.slice(end))) {
            end += Array.from(text.slice(end))[0].length;
          }
        }
        const part = text.slice(i, end);
        if (segmenter && /[\u3400-\u9fff]/u.test(part)) {
          for (const s of segmenter.segment(part)) out.push(s.segment);
        } else {
          out.push(...Array.from(part));
        }
        i = end;
        continue;
      }
      out.push(token);
      i += token.length;
    }
    const merged = [];
    for (const w of out) {
      if (merged.length && punct.test(w)) merged[merged.length - 1] += w;
      else merged.push(w);
    }
    return merged;
  }

  function el(cls, text) {
    const s = document.createElement("span");
    s.className = cls;
    s.textContent = text;
    return s;
  }

  function availableWidth(node) {
    let p = node.parentElement;
    while (p && p !== document.body) {
      const cs = getComputedStyle(p);
      if (cs.display !== "inline" && p.clientWidth > 0) {
        return p.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      }
      p = p.parentElement;
    }
    return window.innerWidth;
  }

  function fit(force = false) {
    for (const clause of document.querySelectorAll(".wb-phrase")) {
      if (!clause.getClientRects().length) continue;
      const text = clause.textContent;
      if (!force && clause.dataset.fitted === "1") continue;
      const available = availableWidth(clause);
      // Restore the whole clause first so a resize can enlarge or shrink it.
      let changed = false;
      const flowingText = !clause.closest(".guide") &&
        !!clause.closest(".question-prompt, .choice-label, .bank-item, .sheet-note, .intro") &&
        len(text) > 7;
      clause.dataset.fitted = "1";
      if (clause.dataset.split !== "1") {
        const width = clause.getBoundingClientRect().width;
        if (!flowingText && width <= available + 0.5) continue;
        changed = true;
      } else {
        changed = true;
      }
      if (!changed) continue;

      const whole = el("wb", text);
      if (clause.closest(".guide") && /「[^」]*」/u.test(text)) {
        whole.textContent = "";
        for (const part of text.split(/(「[^」]*」)/u)) {
          if (!part) continue;
          whole.append(/^「.*」$/u.test(part) ? el("guide-name", part) : document.createTextNode(part));
        }
      }
      clause.replaceChildren(whole);
      delete clause.dataset.split;
      const flowing = !clause.closest(".guide") &&
        !!clause.closest(".question-prompt, .choice-label, .bank-item, .sheet-note, .intro") &&
        len(text) > 7;
      if (!flowing && whole.getBoundingClientRect().width <= available + 0.5) continue;

      clause.dataset.split = "1";
      const frag = document.createDocumentFragment();
      for (const w of words(text)) {
        const piece = el(clause.closest(".guide") && /^「.*」$/u.test(w) ? "wb guide-name" : "wb", w);
        frag.append(piece);
      }
      clause.replaceChildren(frag);
    }
  }

  function markGuideNames(clause, text) {
    if (!/「[^」]*」/u.test(text)) {
      clause.append(el("wb", text));
      return;
    }
    // Keep the entire guide clause together, while highlighting quoted button names.
    const whole = el("wb", "");
    for (const part of text.split(/(「[^」]*」)/u)) {
      if (!part) continue;
      if (/^「.*」$/u.test(part)) whole.append(el("guide-name", part));
      else whole.append(document.createTextNode(part));
    }
    clause.append(whole);
  }

  function processText(node, target) {
    const text = node.nodeValue;
    const parent = node.parentElement;
    if (!text || !parent) return;
    if (parent.closest("svg,textarea,input,select,script,style,.wb-phrase,.wb,.text-flow,[contenteditable]")) return;
    const isOwner = parent.classList.contains("owner-name");
    if (!/[\u3400-\u9fff]/u.test(text) && !(parent.closest(".library-copy") && /\d/.test(text))) return;

    const frag = document.createDocumentFragment();
    const clauses = isOwner ? [text] : (text.match(/[^，。；！？、·]+[，。；！？、]*·?|[，。；！？、·]/gu) || [text]);
    for (const clause of clauses) {
      const phrase = el("wb-phrase", "");
      if (target.classList.contains("guide")) markGuideNames(phrase, clause);
      else phrase.append(el("wb", clause));
      frag.append(phrase);
    }

    const display = getComputedStyle(parent).display;
    if (display.includes("flex") || display.includes("grid")) {
      const group = el("text-flow", "");
      group.append(frag);
      parent.replaceChild(group, node);
    } else {
      parent.replaceChild(frag, node);
    }
  }


  function apply(root) {
    if (!root || root.nodeType !== 1) return;
    const targets = [];
    if (root.matches(selector)) targets.push(root);
    targets.push(...root.querySelectorAll(selector));
    for (const target of targets) {
      if (target.parentElement && target.parentElement.closest(selector)) continue;
      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const n of nodes) processText(n, target);
    }
  }

  function start() {
    apply(document.body);
    fit();
    const options = { childList: true, subtree: true, characterData: true };
    const observer = new MutationObserver((records) => {
      const roots = new Set();
      for (const r of records) {
        const t = r.target.nodeType === 1 ? r.target : r.target.parentElement;
        if (t) {
          const outer = t.closest(selector);
          if (outer) roots.add(outer);
        }
        for (const n of r.addedNodes || []) {
          if (n.nodeType === 1) roots.add(n);
        }
      }
      if (!roots.size) return;
      observer.disconnect();
      try {
        for (const root of roots) {
          if (!root.isConnected) continue;
          let outer = root;
          while (outer.parentElement && outer.parentElement.closest(selector)) {
            outer = outer.parentElement.closest(selector);
          }
          apply(outer);
        }
        fit();
      } finally {
        observer.observe(document.body, options);
      }
    });
    observer.observe(document.body, options);
    window.addEventListener("resize", () => fit(true));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fit(true));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
