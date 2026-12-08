(function () {
  const FILES = ["edicao", "noticias", "tendencias", "feiras", "concursos", "concorrentes", "fontes"];
  const CAT = { lancamento: "Lançamento", feira: "Feira", tendencia: "Tendência", mercado: "Mercado", imoveis: "Imóveis", concurso: "Concurso" };
  const D = {};
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? esc(u) : "#");
  const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const parse = (s) => { if (!s) return null; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d || 1); };
  const fmt = (s) => { const d = parse(s); return d ? `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}` : "a confirmar"; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = (s) => { const d = parse(s); return d ? Math.round((d - today) / 86400000) : null; };

  Promise.all(FILES.map((f) => fetch(`data/${f}.json?v=${Date.now()}`).then((r) => (r.ok ? r.json() : null)).catch(() => null)))
    .then((res) => { FILES.forEach((f, i) => (D[f] = res[i])); render(); });

  function newsCard(n) {
    return `<article class="card">
      <div class="meta"><span>${esc(fmt(n.date))}</span><span>·</span><span>${esc(n.source)}</span><span class="tag">${esc(CAT[n.category] || n.category)}</span></div>
      <h4><a href="${safeUrl(n.url)}" target="_blank" rel="noopener">${esc(n.title)}</a></h4>
      <p>${esc(n.resumo)}</p>
      ${n.para_hstudio ? `<div class="take"><b>Para a HStudio</b>${esc(n.para_hstudio)}</div>` : ""}
    </article>`;
  }

  function render() {
    const ed = D.edicao || {};
    $("#stamp").textContent = ed.data ? `Edição ${ed.numero || ""} · atualizado em ${fmt(ed.data)}` : "";

    const news = (D.noticias || []).slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const trends = (D.tendencias && D.tendencias.tendencias) || [];
    const fairs = (D.feiras || []).slice().sort((a, b) => (a.start_date || "9999").localeCompare(b.start_date || "9999"));
    const awards = (D.concursos || []).slice().sort((a, b) => {
      const da = days(a.next_deadline), db = days(b.next_deadline);
      const ka = da == null || da < 0 ? 1e6 + (da || 0) : da, kb = db == null || db < 0 ? 1e6 + (db || 0) : db;
      return ka - kb;
    });

    // Resumo
    $("#destaques").innerHTML = (ed.destaques || []).map((d) => `<div class="dest"><h4>${esc(d.titulo)}</h4><p>${esc(d.texto)}</p></div>`).join("");
    const nextAwards = awards.filter((a) => (days(a.next_deadline) ?? -1) >= 0).slice(0, 5);
    $("#r-concursos").innerHTML = nextAwards.length ? nextAwards.map((a) => `<div class="mini"><b>${esc(a.name)}</b><span>${esc(fmt(a.next_deadline))} · faltam ${days(a.next_deadline)} dias${a.deadline_status === "a confirmar" ? " · a confirmar" : ""}</span></div>`).join("") : `<p class="empty">Nenhum prazo confirmado à frente.</p>`;
    const nextFairs = fairs.filter((f) => (days(f.end_date || f.start_date) ?? -1) >= 0).slice(0, 5);
    $("#r-feiras").innerHTML = nextFairs.map((f) => `<div class="mini"><b>${esc(f.name)}</b><span>${esc(fmt(f.start_date))} · ${esc(f.city)}${f.date_status === "a confirmar" ? " · a confirmar" : ""}</span></div>`).join("") || `<p class="empty">Sem feiras cadastradas.</p>`;
    $("#r-tend").innerHTML = trends.filter((t) => t.sinal === "forte").slice(0, 5).map((t) => `<div class="mini"><b>${esc(t.nome)}</b><span>${esc(t.tipo)}</span></div>`).join("") || `<p class="empty">Sem tendências cadastradas.</p>`;
    $("#r-news").innerHTML = news.slice(0, 6).map(newsCard).join("");

    // Notícias com filtro
    const cats = ["todas", ...Object.keys(CAT).filter((c) => news.some((n) => n.category === c))];
    let cur = "todas";
    $("#chips").innerHTML = cats.map((c) => `<button data-c="${c}" class="${c === cur ? "on" : ""}">${c === "todas" ? "Todas" : CAT[c]}</button>`).join("");
    const drawNews = () => {
      const q = ($("#q").value || "").toLowerCase().trim();
      const list = news.filter((n) => (cur === "todas" || n.category === cur) && (!q || JSON.stringify(n).toLowerCase().includes(q)));
      $("#news").innerHTML = list.map(newsCard).join("") || `<p class="empty">Nada encontrado.</p>`;
    };
    $("#chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; cur = b.dataset.c; [...$("#chips").children].forEach((x) => x.classList.toggle("on", x === b)); drawNews(); });
    $("#q").addEventListener("input", drawNews);
    drawNews();

    $("#launch").innerHTML = news.filter((n) => n.category === "lancamento").map(newsCard).join("") || `<p class="empty">Sem lançamentos nesta edição.</p>`;

    $("#trends").innerHTML = trends.map((t) => `<div class="trend">
      <span class="sig ${esc(t.sinal)}">${esc(t.sinal)}</span> <span class="tag">${esc(t.tipo)}</span>
      <h4>${esc(t.nome)}</h4><p>${esc(t.descricao)}</p>
      <ul class="ev">${(t.evidencias || []).map((e) => `<li><a href="${safeUrl(e.url)}" target="_blank" rel="noopener">${esc(e.titulo)}</a> · ${esc(e.fonte)}</li>`).join("")}</ul>
      ${t.para_hstudio ? `<div class="take"><b>Para a HStudio</b>${esc(t.para_hstudio)}</div>` : ""}
    </div>`).join("") || `<p class="empty">Sem tendências cadastradas.</p>`;

    $("#fairs").innerHTML = fairs.map((f) => {
      const past = (days(f.end_date || f.start_date) ?? 1) < 0;
      const range = f.end_date && f.end_date !== f.start_date ? `${fmt(f.start_date)} a ${fmt(f.end_date)}` : fmt(f.start_date);
      return `<div class="row ${past ? "past" : ""}">
        <div class="when">${esc(fmt(f.start_date))}<small>${esc(f.date_status || "")}</small></div>
        <div><h4><a href="${safeUrl(f.url)}" target="_blank" rel="noopener">${esc(f.name)}</a></h4><p>${esc(f.city)}, ${esc(f.country)} · ${esc(range)}</p><p>${esc(f.why)}</p></div>
        <div class="side"><span class="badge ${esc(f.relevance)}">relevância ${esc(f.relevance)}</span></div>
      </div>`;
    }).join("");

    $("#awards").innerHTML = awards.map((a) => {
      const d = days(a.next_deadline);
      const past = d != null && d < 0;
      return `<div class="row ${past ? "past" : ""}">
        <div class="when">${esc(fmt(a.next_deadline))}<small>${d != null && d >= 0 ? `faltam ${d} dias` : past ? "prazo passou" : ""}${a.deadline_status ? " · " + esc(a.deadline_status) : ""}</small></div>
        <div><h4><a href="${safeUrl(a.url)}" target="_blank" rel="noopener">${esc(a.name)}</a></h4>
          <p>${esc(a.organizer)} · ${esc(a.categories_relevant)}</p>
          ${a.eligibility ? `<p><b>Quem pode:</b> ${esc(a.eligibility)}</p>` : ""}
          <p>${esc(a.why)}</p></div>
        <div class="side">${d != null && d >= 0 && d <= 45 ? `<span class="badge soon">prazo próximo</span><br>` : ""}<span class="badge ${esc(a.prestige)}">prestígio ${esc(a.prestige)}</span><br>${a.entry_fee ? `inscrição: ${esc(a.entry_fee)}` : ""}</div>
      </div>`;
    }).join("");

    $("#brands").innerHTML = (D.concorrentes || []).map((b) => `<div class="brand-c"><h4>${esc(b.name)}</h4><p>${esc(b.country)} · ${esc(b.segment)}${b.miami_presence ? " · em Miami" : ""}</p><p>${esc(b.why)}</p>
      <a href="${safeUrl(b.url)}" target="_blank" rel="noopener">site</a>${b.news_url ? `<a href="${safeUrl(b.news_url)}" target="_blank" rel="noopener">novidades</a>` : ""}</div>`).join("");

    $("#sources").innerHTML = (D.fontes || []).map((s) => `<div class="brand-c"><h4>${esc(s.name)}</h4><p>${esc(s.why)}</p><a href="${safeUrl(s.url)}" target="_blank" rel="noopener">abrir</a></div>`).join("");
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab],[data-go]");
    if (!t) return;
    const id = t.dataset.tab || t.dataset.go;
    document.querySelectorAll(".tab").forEach((s) => s.classList.toggle("on", s.id === id));
    document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === id));
    window.scrollTo(0, 0);
  });
})();
