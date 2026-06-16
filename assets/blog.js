/* ============================================================
   Brain Graph Framework — blog engine
   Markdown + YAML-frontmatter posts, rendered client-side.
   No build step. Works on GitHub Pages and any static server.

   Authoring a post:
     1. Add  blog/posts/<slug>.md  (with YAML frontmatter)
     2. Add  "<slug>"  to  blog/posts.json
   It then appears on the homepage (latest 3) and the blog index.
   ============================================================ */
(() => {
  "use strict";

  const containers = document.querySelectorAll("[data-blog]");
  if (!containers.length) return;

  /* ---------- path helpers (subpath / GitHub Pages safe) ---------- */
  function joinPath(base, rest) {
    if (!base || base === "." || base === "./") return rest;
    return base.replace(/\/+$/, "") + "/" + rest;
  }
  function linkBaseFrom(base) {
    if (!base || base === "." || base === "./") return "";
    return base.replace(/\/+$/, "") + "/";
  }

  /* ---------- tiny YAML frontmatter parser (key: value + tags) ---------- */
  function parseFrontMatter(text) {
    const m = /^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?/.exec(text);
    if (!m) return { data: {}, body: text };
    const data = {};
    const unquote = (s) => s.replace(/^["']|["']$/g, "");
    m[1].split(/\r?\n/).forEach((line) => {
      if (!line.trim() || /^\s*#/.test(line)) return;
      const idx = line.indexOf(":");
      if (idx === -1) return;
      const key = line.slice(0, idx).trim();
      let val = line.slice(idx + 1).trim();
      if (key === "tags") {
        val = val.replace(/^\[|\]$/g, "");
        data.tags = val
          ? val.split(",").map((s) => unquote(s.trim())).filter(Boolean)
          : [];
      } else {
        data[key] = unquote(val);
      }
    });
    return { data, body: text.slice(m[0].length) };
  }

  /* ---------- formatting ---------- */
  function formatDate(s) {
    if (!s) return "";
    const parts = String(s).split("-").map(Number);
    const [y, mo, d] = parts;
    if (!y) return s;
    const dt = new Date(y, (mo || 1) - 1, d || 1);
    return dt.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  }
  function readingTime(body) {
    const words = (body || "").trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  /* ---------- data loading ---------- */
  async function fetchText(url) {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error("HTTP " + res.status + " for " + url);
    return res.text();
  }
  async function loadManifest(base) {
    const json = JSON.parse(await fetchText(joinPath(base, "posts.json")));
    return Array.isArray(json) ? json : json.posts || [];
  }
  async function loadPost(base, slug) {
    const text = await fetchText(joinPath(base, "posts/" + slug + ".md"));
    const { data, body } = parseFrontMatter(text);
    return {
      slug,
      title: data.title || slug,
      date: data.date || "",
      category: data.category || "Note",
      description: data.description || "",
      tags: data.tags || [],
      readingTime: readingTime(body),
      body,
    };
  }
  async function loadAll(base) {
    const slugs = await loadManifest(base);
    const posts = await Promise.all(
      slugs.map((s) => loadPost(base, s).catch((e) => (console.error(e), null)))
    );
    return posts
      .filter(Boolean)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }

  /* ---------- rendering: cards ---------- */
  function cardHTML(post, linkBase) {
    const href = linkBase + "post.html?slug=" + encodeURIComponent(post.slug);
    const meta = [post.category, formatDate(post.date)].filter(Boolean).join(" · ");
    return (
      '<a class="blog-card reveal in" href="' + href + '">' +
      '<span class="blog-meta">' + esc(meta) + "</span>" +
      "<h3>" + esc(post.title) + "</h3>" +
      "<p>" + esc(post.description) + "</p>" +
      '<span class="blog-link">' + post.readingTime + " min read <span aria-hidden=\"true\">→</span></span>" +
      "</a>"
    );
  }
  function renderList(el, posts, limit) {
    const linkBase = linkBaseFrom(el.dataset.base || ".");
    const list = limit ? posts.slice(0, limit) : posts;
    el.innerHTML = list.length
      ? list.map((p) => cardHTML(p, linkBase)).join("")
      : '<p class="blog-empty">No posts yet — check back soon.</p>';
    const count = document.querySelector("[data-blog-count]");
    if (count) count.textContent = posts.length + (posts.length === 1 ? " post" : " posts");
  }
  function renderListError(el) {
    const linkBase = linkBaseFrom(el.dataset.base || ".");
    el.innerHTML =
      '<p class="blog-empty">Posts load from local files — preview with a static ' +
      "server (e.g. <code>python -m http.server</code>). " +
      '<a href="' + linkBase + 'index.html">Open the blog →</a></p>';
  }

  /* ---------- rendering: single post ---------- */
  function renderPost(el, post) {
    document.title = post.title + " — Brain Graph Framework blog";
    const md = document.querySelector('meta[name="description"]');
    if (md && post.description) md.setAttribute("content", post.description);

    const meta = [post.category, formatDate(post.date), post.readingTime + " min read"]
      .filter(Boolean)
      .join(" · ");
    const tags = (post.tags || [])
      .map((t) => '<span class="post-tag">' + esc(t) + "</span>")
      .join("");

    let bodyHTML = window.marked ? marked.parse(post.body) : esc(post.body);
    if (window.DOMPurify) bodyHTML = DOMPurify.sanitize(bodyHTML);

    el.innerHTML =
      '<span class="post-meta">' + esc(meta) + "</span>" +
      '<h1 class="post-title">' + esc(post.title) + "</h1>" +
      (tags ? '<div class="post-tags">' + tags + "</div>" : "") +
      '<div class="prose">' + bodyHTML + "</div>";

    mountEmbeds(el);
  }

  /* ---------- interactive embeds (mounted after sanitization) ----------
     Posts opt in with:  <div class="post-embed" data-embed="unify-flow"></div>
     marked + DOMPurify strip <script>/<style>, so the markup + animation
     are injected here instead. */
  function mountEmbeds(scope) {
    scope.querySelectorAll('[data-embed="unify-flow"]').forEach((host) => {
      host.innerHTML = unifyFlowMarkup();
      initUnifyFlow(host);
    });
  }

  function unifyFlowMarkup() {
    return (
      '<figure class="okf-flow">' +
        '<div class="okf-flow-panel">' +
          '<svg viewBox="0 150 1120 286" xmlns="http://www.w3.org/2000/svg" role="img"' +
          ' aria-label="Azure data sources feed GitHub Copilot, acting as the agent orchestrator, which runs the Brain Graph framework to produce a Knowledge Bundle.">' +
            '<defs>' +
              '<radialGradient id="okfBg" cx="50%" cy="50%" r="50%">' +
                '<stop offset="0%" stop-color="#7a4dff" stop-opacity=".18"/>' +
                '<stop offset="60%" stop-color="#7a4dff" stop-opacity=".05"/>' +
                '<stop offset="100%" stop-color="#7a4dff" stop-opacity="0"/>' +
              '</radialGradient>' +
              '<radialGradient id="okfCg" cx="50%" cy="50%" r="50%">' +
                '<stop offset="0%" stop-color="#5546e6" stop-opacity=".16"/>' +
                '<stop offset="100%" stop-color="#5546e6" stop-opacity="0"/>' +
              '</radialGradient>' +
              '<radialGradient id="okfOg" cx="50%" cy="50%" r="50%">' +
                '<stop offset="0%" stop-color="#e8620e" stop-opacity=".14"/>' +
                '<stop offset="100%" stop-color="#e8620e" stop-opacity="0"/>' +
              '</radialGradient>' +
              '<linearGradient id="okfSql" x1="0" y1="0" x2="0" y2="1">' +
                '<stop offset="0" stop-color="#4f8bf0"/><stop offset="1" stop-color="#2f6bed"/>' +
              '</linearGradient>' +
            '</defs>' +

            '<text class="zlabel" x="206" y="172" text-anchor="middle">AZURE · SOURCES</text>' +
            '<text class="zlabel" x="590" y="172" text-anchor="middle">AGENT ORCHESTRATOR · FRAMEWORK</text>' +
            '<text class="zlabel" x="930" y="172" text-anchor="middle">OUTPUT</text>' +

            '<rect class="azurebox" x="56" y="190" width="300" height="214" rx="22"/>' +
            '<text class="zlabel" x="80" y="218" fill="#2f6bed" letter-spacing=".1em">MICROSOFT AZURE</text>' +

            '<path class="conn pflow" data-c="var(--azure)" data-n="3" d="M356 270 C 404 270, 408 296, 432 300"/>' +
            '<path class="conn pflow" data-c="var(--cyan)" data-n="3" d="M356 340 C 404 340, 408 308, 432 304"/>' +
            '<path class="conn pflow" data-c="#aab0bb" data-n="2" d="M356 392 C 406 392, 408 312, 432 308"/>' +

            '<path class="conn pflow" data-c="var(--brand)" data-n="5" data-r="3.6" data-spd="0.0019" d="M748 300 C 800 300, 836 300, 882 300"/>' +
            '<text class="bundlecap" x="816" y="288" text-anchor="middle">builds →</text>' +

            '<g transform="translate(112,270)">' +
              '<ellipse cx="0" cy="-15" rx="19" ry="6" fill="#bcd8ff"/>' +
              '<path d="M-19 -15 V13 a19 6 0 0 0 38 0 V-15" fill="url(#okfSql)"/>' +
              '<ellipse cx="0" cy="-15" rx="19" ry="6" fill="#cfe3ff"/>' +
              '<text x="0" y="6" text-anchor="middle" font-family="var(--font-sans)" font-weight="700" font-size="11" fill="#fff">SQL</text>' +
            '</g>' +
            '<text class="nlabel" x="150" y="266">Azure SQL</text>' +
            '<text class="nsub" x="150" y="283">relational tables</text>' +

            '<g transform="translate(112,340)">' +
              '<path d="M0 -17 L15 -8 L15 8 L0 17 L-15 8 L-15 -8 Z" fill="#2f6bed"/>' +
              '<text x="0" y="-1" text-anchor="middle" font-family="var(--font-mono)" font-size="8" fill="#fff">10</text>' +
              '<text x="0" y="9" text-anchor="middle" font-family="var(--font-mono)" font-size="8" fill="#bcd8ff">01</text>' +
            '</g>' +
            '<text class="nlabel" x="150" y="336">Azure Blob Storage</text>' +
            '<text class="nsub" x="150" y="353">objects &amp; documents</text>' +

            '<g transform="translate(96,392)">' +
              '<circle cx="0" cy="0" r="3" fill="#aab0bb"/><circle cx="12" cy="0" r="3" fill="#aab0bb"/><circle cx="24" cy="0" r="3" fill="#aab0bb"/>' +
            '</g>' +
            '<text class="nsub" x="150" y="396" font-size="11.5">and more to come</text>' +

            '<rect class="enginebox" x="430" y="208" width="320" height="184" rx="24"/>' +

            '<circle class="glowpulse" cx="512" cy="298" r="50" fill="url(#okfCg)"/>' +
            '<g transform="translate(512,298) scale(0.72)">' +
              '<path d="M-44 4 a44 40 0 0 1 88 0" fill="none" stroke="#14161c" stroke-width="7" stroke-linecap="round"/>' +
              '<rect x="-50" y="2" width="12" height="26" rx="6" fill="#14161c"/>' +
              '<rect x="38" y="2" width="12" height="26" rx="6" fill="#14161c"/>' +
              '<rect x="-38" y="-26" width="76" height="66" rx="30" fill="#14161c"/>' +
              '<rect x="-30" y="-12" width="60" height="26" rx="13" fill="#fff"/>' +
              '<circle cx="-13" cy="1" r="8.5" fill="#14161c"/><circle cx="13" cy="1" r="8.5" fill="#14161c"/>' +
              '<circle cx="-13" cy="1" r="3.4" fill="#fff"/><circle cx="13" cy="1" r="3.4" fill="#fff"/>' +
              '<rect x="-12" y="22" width="6" height="9" rx="2" fill="#fff"/>' +
              '<rect x="6" y="22" width="6" height="9" rx="2" fill="#fff"/>' +
              '<circle cx="0" cy="-34" r="3.4" fill="var(--brand)"/>' +
              '<line x1="0" y1="-26" x2="0" y2="-31" stroke="#14161c" stroke-width="3"/>' +
            '</g>' +
            '<text class="corelabel" x="512" y="362" text-anchor="middle">GitHub Copilot</text>' +
            '<text class="coresub" x="512" y="378" text-anchor="middle">agent orchestrator</text>' +

            '<g class="spin">' +
              '<path class="loop" d="M556 290 A 36 22 0 0 1 624 290"/>' +
              '<path class="loop" d="M624 310 A 36 22 0 0 1 556 310"/>' +
              '<path d="M624 290 l 0 -6 l 6 5 z" fill="var(--brand)"/>' +
              '<path d="M556 310 l 0 6 l -6 -5 z" fill="var(--brand)"/>' +
            '</g>' +

            '<circle class="glowpulse" cx="668" cy="300" r="62" fill="url(#okfBg)"/>' +
            '<g transform="translate(668,300)">' +
              '<path class="bedge" d="M0 0 L-20 -28 M0 0 L20 -28 M0 0 L-32 -12 M0 0 L32 -12 M0 0 L-24 18 M0 0 L24 18 M-20 -28 L-8 -40 M20 -28 L8 -40 M-32 -12 L-40 8 M32 -12 L40 8 M-8 -40 L8 -40"/>' +
              '<circle class="bnode" cx="-8" cy="-40" r="4.5" fill="var(--amber)"/>' +
              '<circle class="bnode" cx="8" cy="-40" r="4.5" fill="var(--azure)"/>' +
              '<circle class="bnode" cx="-20" cy="-28" r="4" fill="#b9b3ea"/>' +
              '<circle class="bnode" cx="20" cy="-28" r="4" fill="#b9b3ea"/>' +
              '<circle class="bnode" cx="-32" cy="-12" r="4" fill="var(--violet)"/>' +
              '<circle class="bnode" cx="32" cy="-12" r="4" fill="var(--rose)"/>' +
              '<circle class="bnode" cx="-40" cy="8" r="3.6" fill="#c7c2ee"/>' +
              '<circle class="bnode" cx="40" cy="8" r="3.6" fill="#c7c2ee"/>' +
              '<circle class="bnode" cx="-24" cy="18" r="4" fill="#b9b3ea"/>' +
              '<circle class="bnode" cx="24" cy="18" r="4" fill="#b9b3ea"/>' +
              '<circle class="bnode" cx="0" cy="0" r="7" fill="var(--brand)"/>' +
            '</g>' +
            '<text class="corelabel" x="668" y="362" text-anchor="middle">Brain Graph</text>' +
            '<text class="coresub" x="668" y="378" text-anchor="middle">framework · OKF v0.1</text>' +

            '<circle class="glowpulse" cx="930" cy="300" r="60" fill="url(#okfOg)"/>' +
            '<g transform="translate(930,300)">' +
              '<rect x="-26" y="-30" width="46" height="58" rx="6" fill="#e9e7fb"/>' +
              '<rect x="-20" y="-26" width="46" height="58" rx="6" fill="#f5f3ff" stroke="#bcb4f0" stroke-width="1.4"/>' +
              '<line x1="-12" y1="-12" x2="18" y2="-12" stroke="#8f83ee" stroke-width="1.8"/>' +
              '<line x1="-12" y1="-3" x2="18" y2="-3" stroke="#bcb4f0" stroke-width="1.8"/>' +
              '<line x1="-12" y1="6" x2="18" y2="6" stroke="#bcb4f0" stroke-width="1.8"/>' +
              '<line x1="-12" y1="15" x2="6" y2="15" stroke="#bcb4f0" stroke-width="1.8"/>' +
              '<g transform="translate(14,22)">' +
                '<circle cx="0" cy="0" r="9" fill="var(--brand)"/>' +
                '<circle cx="-3" cy="-3" r="1.6" fill="#fff"/><circle cx="3" cy="-2" r="1.6" fill="#fff"/><circle cx="0" cy="3" r="1.6" fill="#fff"/>' +
                '<path d="M-3 -3 L3 -2 L0 3 Z" stroke="#fff" stroke-width=".8" fill="none"/>' +
              '</g>' +
            '</g>' +
            '<text class="corelabel" x="930" y="368" text-anchor="middle">Knowledge Bundle</text>' +
            '<text class="coresub" x="930" y="384" text-anchor="middle">markdown · YAML · files</text>' +

            '<g class="okf-particles"></g>' +
          '</svg>' +
        '</div>' +
        '<div class="okf-flow-strip">' +
          '<b>Azure data</b><span class="arr">──→</span>' +
          '<b>GitHub Copilot × Brain Graph framework</b><span class="arr">──→</span>' +
          '<b>Knowledge Bundle</b>' +
        '</div>' +
        '<figcaption>No new runtime · no SDK · just a portable markdown graph your agent maintains</figcaption>' +
      '</figure>'
    );
  }

  function initUnifyFlow(root) {
    const fig = root.querySelector(".okf-flow") || root;
    const NS = "http://www.w3.org/2000/svg";
    const layer = fig.querySelector(".okf-particles");
    if (!layer) return;
    // Resolve a few colors up front so moving dots stay visible regardless of
    // browser support for var() inside presentation attributes.
    const COLORS = { "var(--azure)": "#2f6bed", "var(--cyan)": "#1499c0", "var(--brand)": "#5546e6" };
    const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
    const dots = [];
    fig.querySelectorAll(".pflow").forEach((p) => {
      const len = p.getTotalLength();
      const raw = p.getAttribute("data-c");
      const color = COLORS[raw] || raw;
      const n = +(p.getAttribute("data-n") || 3);
      const r = +(p.getAttribute("data-r") || 3);
      const spd = +(p.getAttribute("data-spd") || 0.0016);
      for (let k = 0; k < n; k++) {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("r", r);
        c.setAttribute("fill", color);
        layer.appendChild(c);
        dots.push({ c, p, len, t: k / n + Math.random() * 0.03, spd: spd + Math.random() * 0.0004 });
      }
    });
    function place(d) {
      const pt = d.p.getPointAtLength(d.t * d.len);
      d.c.setAttribute("cx", pt.x);
      d.c.setAttribute("cy", pt.y);
      const a = Math.min(1, Math.min(d.t, 1 - d.t) * 6);
      d.c.setAttribute("opacity", (0.3 + 0.6 * a).toFixed(2));
    }
    if (reduce) {
      dots.forEach((d) => { d.t = 0.5; place(d); });
      return;
    }
    (function frame() {
      for (const d of dots) { d.t += d.spd; if (d.t > 1) d.t -= 1; place(d); }
      requestAnimationFrame(frame);
    })();
  }


  function getSlug() {
    return new URLSearchParams(location.search).get("slug") || "";
  }

  /* ---------- boot ---------- */
  if (window.marked && marked.setOptions) {
    marked.setOptions({ gfm: true, breaks: false });
  }

  containers.forEach(async (el) => {
    const mode = el.dataset.blog;
    const base = el.dataset.base || ".";
    try {
      if (mode === "home") {
        renderList(el, await loadAll(base), parseInt(el.dataset.limit || "3", 10));
      } else if (mode === "index") {
        renderList(el, await loadAll(base), 0);
      } else if (mode === "post") {
        const slug = getSlug();
        if (!slug) {
          el.innerHTML = '<p class="blog-empty">No post specified. <a href="index.html">Back to the blog →</a></p>';
          return;
        }
        renderPost(el, await loadPost(base, slug));
      }
    } catch (e) {
      console.error(e);
      if (mode === "post") {
        el.innerHTML =
          '<p class="blog-empty">Could not load this post. <a href="index.html">Back to the blog →</a></p>';
      } else {
        renderListError(el);
      }
    }
  });
})();
