// Yash Koge — portfolio interactions
(function () {
  "use strict";

  // Current year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Mobile navigation
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("nav");

  function closeNav() {
    if (!nav || !toggle) return;
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) closeNav();
    });
  }

  // Header shadow on scroll + back to top button
  var header = document.querySelector(".site-header");
  var toTop = document.getElementById("toTop");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("scrolled", y > 12);
    if (toTop) toTop.classList.toggle("show", y > 600);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Reveal elements on scroll (with small stagger inside a group)
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var siblings = el.parentElement ? Array.prototype.slice.call(el.parentElement.children).filter(function (c) { return c.classList.contains("reveal"); }) : [];
        var idx = siblings.indexOf(el);
        el.style.setProperty("--delay", (idx > 0 ? Math.min(idx, 6) * 70 : 0) + "ms");
        el.classList.add("in");
        revealObserver.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    revealEls.forEach(function (el) { revealObserver.observe(el); });
  }

  // Active nav link on scroll
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav a[href^='#']"));
  var sections = navLinks
    .map(function (link) { return document.querySelector(link.getAttribute("href")); })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var activeObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = "#" + entry.target.id;
        navLinks.forEach(function (link) {
          link.classList.toggle("active", link.getAttribute("href") === id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

    sections.forEach(function (sec) { activeObserver.observe(sec); });
  }

  // Live platform status (GitHub, LeetCode, CodeChef, HackerRank, GeeksforGeeks)
  var liveNote = document.getElementById("liveNote");
  var liveEls = Array.prototype.slice.call(document.querySelectorAll("[data-live]"));

  function liveNumber(value) {
    return Number(value || 0).toLocaleString("en-US");
  }

  function liveText(name, data) {
    switch (name) {
      case "github": {
        var parts = [];
        if (data.repos !== null && data.repos !== undefined) parts.push(liveNumber(data.repos) + " public repos");
        if (data.stars !== null && data.stars !== undefined) parts.push(liveNumber(data.stars) + " stars");
        if (data.followers !== null && data.followers !== undefined) parts.push(liveNumber(data.followers) + " followers");
        if (data.contributions !== null && data.contributions !== undefined) parts.push(liveNumber(data.contributions) + " contributions in the last year");
        return parts.join(" \u00b7 ");
      }
      case "leetcode":
        return liveNumber(data.solved) + " solved" + (data.rating ? " \u00b7 contest rating " + liveNumber(data.rating) : " \u00b7 no contests yet");
      case "codechef":
        return (data.rating ? "rating " + liveNumber(data.rating) : "not rated yet") + " \u00b7 " + liveNumber(data.contests) + " contests";
      case "hackerrank":
        return liveNumber(data.badges) + (data.badges === 1 ? " badge" : " badges") + " \u00b7 " + liveNumber(data.points) + " points";
      case "gfg":
        return liveNumber(data.solved) + " solved \u00b7 score " + liveNumber(data.score);
      default:
        return "";
    }
  }

  function showLive(name, text, ok) {
    var els = document.querySelectorAll('[data-live="' + name + '"]');
    Array.prototype.forEach.call(els, function (el) {
      el.classList.toggle("is-live", ok);
      el.classList.toggle("is-off", !ok);
      var textEl = el.querySelector(".tile-live-text");
      if (textEl) textEl.textContent = text;
    });
  }

  var liveOffNote = "Live status is not available right now. Open a card to see the platform.";

  function liveFailed() {
    liveEls.forEach(function (el) {
      var name = el.getAttribute("data-live");
      if (name) showLive(name, "Live status unavailable", false);
    });
    if (liveNote) liveNote.textContent = liveOffNote;
  }

  // GitHub data comes straight from the public GitHub API in the visitor's
  // browser, so it is not limited by the shared server address.
  function loadGithubDirect() {
    var headers = { Accept: "application/vnd.github+json" };
    var base = "https://api.github.com/users/yashkoge";
    return Promise.all([
      fetch(base, { headers: headers }),
      fetch(base + "/repos?per_page=100&sort=updated", { headers: headers })
    ]).then(function (res) {
      if (!res[0].ok || !res[1].ok) throw new Error("GitHub request failed");
      return Promise.all([res[0].json(), res[1].json()]);
    }).then(function (out) {
      var user = out[0];
      var repos = out[1] || [];
      var stars = repos.reduce(function (sum, repo) { return sum + (repo.stargazers_count || 0); }, 0);
      return { ok: true, repos: user.public_repos, followers: user.followers, stars: stars };
    });
  }

  var liveNames = ["github", "leetcode", "codechef", "hackerrank", "gfg"];

  // GitHub Pages has no server, so fall back to the Freebuff site's status API.
  var STATUS_FALLBACK = "https://yash-koge-portfolio-v63s7s.freebuff.site/api/status";

  function fetchStatus(url) {
    return fetch(url, { headers: { Accept: "application/json" } }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }

  if (liveEls.length && "fetch" in window) {
    var statusPromise = fetchStatus("/api/status")
      .catch(function () { return fetchStatus(STATUS_FALLBACK); })
      .catch(function () { return null; });
    var githubPromise = loadGithubDirect().catch(function () { return null; });

    Promise.all([statusPromise, githubPromise]).then(function (results) {
      var data = results[0];
      var githubDirect = results[1];
      if (!data && !githubDirect) { liveFailed(); return; }
      var platforms = (data && data.platforms) || {};
      if (githubDirect) platforms.github = githubDirect;
      var okCount = 0;
      liveNames.forEach(function (name) {
        var entry = platforms[name];
        var ok = !!(entry && entry.ok);
        if (ok) okCount += 1;
        showLive(name, ok ? liveText(name, entry) : "Live status unavailable", ok);
      });
      if (liveNote) {
        liveNote.textContent = okCount
          ? "Live status updated " + new Date((data && data.updatedAt) || Date.now()).toLocaleString() + ". Refreshes about every 5 minutes."
          : liveOffNote;
      }
    });
  }

  // Copy email
  var copyBtn = document.getElementById("copyEmail");
  var copyNote = document.getElementById("copyNote");

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var email = copyBtn.getAttribute("data-email") || "";
      function done(ok) {
        if (copyNote) {
          copyNote.textContent = ok ? "Email copied: " + email : "Could not copy. Email: " + email;
          window.setTimeout(function () { copyNote.textContent = ""; }, 2600);
        }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  }
})();
