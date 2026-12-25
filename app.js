(function initTheme() {
  const saved = localStorage.getItem("theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", theme);
})();

document.addEventListener("DOMContentLoaded", () => {
  const mainEl = document.querySelector("main");
  if (mainEl) mainEl.classList.add("page-anim");

  // Smooth page transition on internal links
  document.querySelectorAll('a[href$=".html"], a[href^="post.html?"]').forEach(link => {
    link.addEventListener("click", e => {
      const href = link.getAttribute("href");
      if (!href || link.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (href.startsWith("http")) return;
      e.preventDefault();
      if (mainEl) mainEl.classList.add("page-exit");
      setTimeout(() => { window.location.href = href; }, 140);
    });
  });

  // Theme toggle
  const themeBtn = document.getElementById("theme-toggle");
  const updateThemeIcon = () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    if (themeBtn) themeBtn.textContent = isDark ? "☀️" : "🌙";
  };
  updateThemeIcon();
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("theme", next);
      updateThemeIcon();
    });
  }

  // Mobile menu
  const menuBtn = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
    navLinks.querySelectorAll("a").forEach(a => {
      a.addEventListener("click", () => navLinks.classList.remove("open"));
    });
  }

  // Active nav
  const path = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach(a => {
    const href = a.getAttribute("href");
    if (href === path || (path === "post.html" && href === "posts.html")) {
      a.classList.add("active");
    }
  });

  // Home latest posts
  const latestContainer = document.getElementById("latest-posts");
  if (latestContainer && typeof POSTS !== "undefined") {
    const sorted = [...POSTS].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
    latestContainer.innerHTML = sorted.map(renderPostCard).join("");
  }

  // Classroom links on Home & Docs
  const renderClassrooms = (targetId) => {
    const el = document.getElementById(targetId);
    if (!el || typeof CLASSROOM_LINKS === "undefined") return;
    el.innerHTML = Object.entries(CLASSROOM_LINKS).map(([subj, items]) => `
      <div class="classroom-group">
        <h3>${subj}</h3>
        <div class="classroom-grid">
          ${items.map(it => `<a class="class-link" href="${it.url}" target="_blank" rel="noopener"><span>${it.class}</span><span>↗</span></a>`).join("")}
        </div>
      </div>
    `).join("");
  };
  renderClassrooms("classroom-page");
  renderClassrooms("classroom-docs");

  // Schedule table
  const schedEl = document.getElementById("schedule-table");
  if (schedEl && typeof SCHEDULE !== "undefined") {
    const days = Object.keys(SCHEDULE.days);
    const headCols = SCHEDULE.times.map(t => `<th>${t.lesson} урок<br><small style="font-weight:400;">${t.time}</small></th>`).join("");
    const bodyRows = days.map(day => {
      const cells = SCHEDULE.times.map(t => {
        const slot = SCHEDULE.days[day][String(t.lesson)];
        if (!slot) return `<td style="color:var(--muted);">—</td>`;
        if (slot.type === "full") {
          return `<td><div class="lesson-chip">${slot.text}</div></td>`;
        }
        const numHtml = slot.num
          ? `<div class="frac-part"><span class="frac-label">Ч:</span> ${slot.num}</div>`
          : `<div class="frac-part frac-empty"><span class="frac-label">Ч:</span> —</div>`;
        const denHtml = slot.den
          ? `<div class="frac-part"><span class="frac-label">З:</span> ${slot.den}</div>`
          : `<div class="frac-part frac-empty"><span class="frac-label">З:</span> —</div>`;
        return `<td class="frac-cell"><div class="frac-box">${numHtml}<div class="frac-divider"></div>${denHtml}</div></td>`;
      }).join("");
      return `<tr><th>${day}</th>${cells}</tr>`;
    }).join("");
    schedEl.innerHTML = `<table><thead><tr><th>День</th>${headCols}</tr></thead><tbody>${bodyRows}</tbody></table>`;
  }

  // Posts page
  const allPostsContainer = document.getElementById("all-posts");
  if (allPostsContainer && typeof POSTS !== "undefined") {
    const searchInput = document.getElementById("search-input");
    const pillsWrap = document.getElementById("filter-pills");
    const categories = ["Усі", ...new Set(POSTS.map(p => p.category))];
    let activeCat = "Усі";

    if (pillsWrap) {
      pillsWrap.innerHTML = categories.map(cat =>
        `<button class="pill ${cat === "Усі" ? "active" : ""}" data-cat="${cat}">${cat}</button>`
      ).join("");
      pillsWrap.addEventListener("click", e => {
        if (!e.target.classList.contains("pill")) return;
        activeCat = e.target.dataset.cat;
        pillsWrap.querySelectorAll(".pill").forEach(b => b.classList.remove("active"));
        e.target.classList.add("active");
        renderFiltered();
      });
    }

    const renderFiltered = () => {
      const q = (searchInput?.value || "").toLowerCase().trim();
      const filtered = [...POSTS]
        .sort((a, b) => b.date.localeCompare(a.date))
        .filter(p => (activeCat === "Усі" || p.category === activeCat))
        .filter(p => p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q));
      allPostsContainer.innerHTML = filtered.length
        ? filtered.map(renderPostCard).join("")
        : `<p style="color:var(--muted);">Нічого не знайдено.</p>`;
    };
    if (searchInput) searchInput.addEventListener("input", renderFiltered);
    renderFiltered();
  }

  // Single post
  const articleContainer = document.getElementById("article-view");
  if (articleContainer && typeof POSTS !== "undefined") {
    const id = new URLSearchParams(window.location.search).get("id");
    const idx = POSTS.findIndex(p => p.id === id);
    if (idx === -1) {
      articleContainer.innerHTML = `<h1>Публікацію не знайдено</h1><p style="margin:12px 0 20px;color:var(--muted);">Перевірте посилання.</p><a href="posts.html" class="btn btn-primary">← До публікацій</a>`;
    } else {
      const post = POSTS[idx];
      const prev = POSTS[idx - 1];
      const next = POSTS[idx + 1];
      document.title = `${post.title} — ${SITE_CONFIG.title}`;
      articleContainer.innerHTML = `
        <div class="article-header">
          <div class="card-meta" style="justify-content:flex-start;gap:12px;">
            <span class="badge">${post.category}</span>
            <span>${post.date}</span>
            <span>• ${post.readTime}</span>
          </div>
          <h1>${post.title}</h1>
        </div>
        <div class="article-content">${post.content}</div>
        <div class="article-nav">
          ${prev ? `<a href="post.html?id=${prev.id}">← ${prev.title}</a>` : `<span></span>`}
          ${next ? `<a href="post.html?id=${next.id}">${next.title} →</a>` : `<span></span>`}
        </div>
      `;
    }
  }

  // Projects
  const projectsContainer = document.getElementById("projects-list");
  if (projectsContainer && typeof PROJECTS !== "undefined") {
    projectsContainer.innerHTML = PROJECTS.map(pr => `
      <article class="card">
        <div class="card-meta"><span class="badge">${pr.tag}</span><span>${pr.status}</span></div>
        <h3>${pr.title}</h3>
        <p>${pr.description}</p>
      </article>
    `).join("");
  }

  // Docs: KTP tabs & Criteria tabs
  const ktpTabs = document.getElementById("ktp-tabs");
  const ktpView = document.getElementById("ktp-view");
  if (ktpTabs && ktpView && typeof KTP_DATA !== "undefined") {
    const keys = Object.keys(KTP_DATA);
    let activeKey = keys[0];
    ktpTabs.innerHTML = keys.map((k, i) => `<button class="pill ${i === 0 ? "active" : ""}" data-k="${k}">${KTP_DATA[k].label}</button>`).join("");
    const renderKtp = () => {
      const item = KTP_DATA[activeKey];
      const rowsHtml = item.rows.map(r => {
        if (r.length === 1) return `<tr class="group-row"><td colspan="4">${esc(r[0])}</td></tr>`;
        const c0 = esc(r[0] || "");
        const c1 = esc(r[1] || "");
        const c2 = esc(r[2] || "");
        const c3 = esc(r[3] || "");
        return `<tr><td>${c0}</td><td>${c1}</td><td>${c2}</td><td>${c3}</td></tr>`;
      }).join("");
      ktpView.innerHTML = `
        <p style="color:var(--muted);margin-bottom:10px;font-size:0.9rem;">${esc(item.meta)}</p>
        <div class="table-wrap page-anim"><table><thead><tr><th>№ / Розділ</th><th>Дата / Підтема</th><th>Зміст / Тема уроку</th><th>Примітки</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>
      `;
    };
    ktpTabs.addEventListener("click", e => {
      if (!e.target.classList.contains("pill")) return;
      activeKey = e.target.dataset.k;
      ktpTabs.querySelectorAll(".pill").forEach(b => b.classList.remove("active"));
      e.target.classList.add("active");
      renderKtp();
    });
    renderKtp();
  }

  const critTabs = document.getElementById("crit-tabs");
  const critView = document.getElementById("crit-view");
  if (critTabs && critView && typeof CRITERIA_DATA !== "undefined") {
    let mode = "robotics";
    critTabs.addEventListener("click", e => {
      if (!e.target.dataset.mode) return;
      mode = e.target.dataset.mode;
      critTabs.querySelectorAll(".pill").forEach(b => b.classList.remove("active"));
      e.target.classList.add("active");
      renderCrit();
    });
    const renderCrit = () => {
      if (mode === "robotics") {
        const rows = CRITERIA_DATA.robotics.levels.map(l => `
          <tr>
            <td><strong>${esc(l.level)}</strong><br><span class="badge">${esc(l.scores)} б.</span></td>
            <td>${esc(l.cog)}</td>
            <td>${esc(l.act)}</td>
            <td>${esc(l.auto)}</td>
            <td>${esc(l.comm)}</td>
            <td>${esc(l.freq)}</td>
          </tr>
        `).join("");
        critView.innerHTML = `
          <p style="color:var(--muted);margin-bottom:10px;font-size:0.9rem;">${esc(CRITERIA_DATA.robotics.source)}</p>
          <div class="table-wrap page-anim"><table><thead><tr><th>Рівень</th><th>Когнітивні процеси</th><th>Конструювання / код</th><th>Самостійність</th><th>Комунікація</th><th>Частота</th></tr></thead><tbody>${rows}</tbody></table></div>
        `;
      } else {
        const rows = CRITERIA_DATA.stem.map(s => `
          <tr>
            <td><strong>${s.score}</strong></td>
            <td><span class="badge">${esc(s.level)}</span></td>
            <td>${esc(s.gr1)}</td>
            <td>${esc(s.gr2)}</td>
            <td>${esc(s.gr3)}</td>
          </tr>
        `).join("");
        critView.innerHTML = `
          <p style="color:var(--muted);margin-bottom:10px;font-size:0.9rem;">Адаптована 12-бальна матриця STEM (на основі матриці робототехніки та груп результатів з Книга1.xlsx).</p>
          <div class="table-wrap page-anim"><table><thead><tr><th>Бал</th><th>Рівень</th><th>ГР 1. Цифрові ідеї</th><th>ГР 2. Продукт / інженерія</th><th>ГР 3. Командна робота</th></tr></thead><tbody>${rows}</tbody></table></div>
        `;
      }
    };
    renderCrit();
  }
});

function esc(str) {
  return String(str).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

function renderPostCard(post) {
  return `
    <article class="card">
      <div class="card-meta"><span class="badge">${post.category}</span><span>${post.date}</span></div>
      <h3><a href="post.html?id=${post.id}">${post.title}</a></h3>
      <p>${post.excerpt}</p>
      <div class="card-footer">
        <span style="color:var(--muted);font-weight:400;">${post.readTime}</span>
        <a href="post.html?id=${post.id}">Читати →</a>
      </div>
    </article>
  `;
}
if (!document.querySelector(".bg-grid-overlay")) {
  const g = document.createElement("div");
  g.className = "bg-grid-overlay";
  document.body.prepend(g);
}
