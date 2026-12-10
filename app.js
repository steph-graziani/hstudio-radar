(function () {
  const FILES = ["edicao", "noticias", "tendencias", "feiras", "concursos", "concorrentes", "fontes", "processo", "miami", "catalogo", "mercado"];
  const CAT = { lancamento: "Lançamento", feira: "Feira", tendencia: "Tendência", mercado: "Mercado", imoveis: "Imóveis", concurso: "Concurso" };
  const TAG = { sofa: "Sofás", poltrona: "Poltronas", mesa: "Mesas", aparador: "Aparadores", cama: "Camas", material: "Materiais", cor: "Cor", miami: "Miami", tarifa: "Tarifas" };
  const D = {};
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? esc(u) : "#");
  const safeImg = (u) => (/^data\/img\/[\w.-]+$/.test(u || "") ? u : "");
  const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const MESL = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const parse = (s) => { if (!s) return null; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d || 1); };
  const fmt = (s) => { const d = parse(s); return d ? `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}` : "a confirmar"; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = (s) => { const d = parse(s); return d ? Math.round((d - today) / 86400000) : null; };
  const dayBox = (s) => { const d = parse(s); return d ? `<b>${d.getDate()}</b><small>${MES[d.getMonth()]}</small>` : `<b>?</b><small>a confirmar</small>`; };
  const rank = { alta: 0, media: 1, arquivo: 2 };

  Promise.all(FILES.map((f) => fetch(`data/${f}.json?v=${Date.now()}`).then((r) => (r.ok ? r.json() : null)).catch(() => null)))
    .then((res) => { FILES.forEach((f, i) => (D[f] = res[i])); render(); route(); });
  window.addEventListener("hashchange", () => route());

  const state = { sel: "sel", tag: "", cat: "", q: "" };

  function newsCard(n) {
    const img = safeImg(n.image);
    return `<article class="card ${img ? "" : "noimg"}">
      ${img ? `<a class="img" href="${safeUrl(n.url)}" target="_blank" rel="noopener"><img loading="lazy" src="${img}" alt=""></a>` : ""}
      <div class="meta">${n.relevancia === "alta" ? `<span class="star" title="Seleção HStudio"></span>` : ""}<span class="cat">${esc(CAT[n.category] || n.category)}</span><span>${esc(n.source)}</span><span>${esc(fmt(n.date))}</span></div>
      <h4><a href="${safeUrl(n.url)}" target="_blank" rel="noopener">${esc(n.title)}</a></h4>
      <p class="res">${esc(n.resumo)}</p>
      ${n.para_hstudio ? `<div class="take"><b>Para a HStudio</b>${esc(n.para_hstudio)}</div>` : ""}
      ${(n.tags || []).length ? `<div class="tags">${n.tags.map((t) => `<span data-tagjump="${esc(t)}">${esc(TAG[t] || t)}</span>`).join("")}</div>` : ""}
    </article>`;
  }

  function render() {
    const ed = D.edicao || {};
    $("#stamp").textContent = ed.data ? `Edição ${ed.numero || ""} · ${fmt(ed.data)}` : "";

    const news = (D.noticias || []).slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const sel = news.filter((n) => n.relevancia !== "arquivo");
    const top = news.filter((n) => n.relevancia === "alta");
    const trends = (D.tendencias && D.tendencias.tendencias) || [];
    const fairs = (D.feiras || []).slice().sort((a, b) => (a.start_date || "9999").localeCompare(b.start_date || "9999"));
    const awards = (D.concursos || []).slice().sort((a, b) => {
      const da = days(a.next_deadline), db = days(b.next_deadline);
      const ka = da == null || da < 0 ? 1e6 + (da || 0) : da, kb = db == null || db < 0 ? 1e6 + (db || 0) : db;
      return ka - kb;
    });

    // Capa
    const design = (n) => ["lancamento", "feira", "tendencia"].includes(n.category) && safeImg(n.image);
    const h = news.find((n) => n.url === ed.capa && safeImg(n.image)) || top.find(design) || news.find(design);
    $("#hero").innerHTML = h ? `<div class="hero"><img src="${safeImg(h.image)}" alt=""><a class="cover" href="${safeUrl(h.url)}" target="_blank" rel="noopener"></a>
      <div class="hero-in wrap"><span class="kicker">Capa · Edição ${esc(ed.numero || "")} · ${esc(fmt(ed.data))}</span><h1>${esc(h.title)}</h1><p>${esc(h.para_hstudio || h.resumo)}</p><div class="src">${esc(h.source)} · ${esc(fmt(h.date))}</div></div></div>` : "";

    const DC = ed.direcao;
    if (DC && (DC.briefs || []).length) {
      $("#direcao").hidden = false;
      if (DC.titulo) $("#dc-tit").textContent = DC.titulo;
      $("#dc-texto").textContent = DC.texto || "";
      $("#dc-briefs").innerHTML = DC.briefs.map((b) => `<article class="dc-card">${safeImg(b.image) ? `<div class="img"><img loading="lazy" src="${safeImg(b.image)}" alt=""></div>` : ""}<div class="dc-body"><p class="dc-tag"><span class="dc-acao ${esc((b.acao || "").replace(/\s+/g, "-"))}">${esc(b.acao || "")}</span>${esc(b.tipologia || "")}</p><h3>${esc(b.titulo)}</h3><p class="dc-dir">${esc(b.direcao)}</p>${b.medidas ? `<p class="dc-m"><b>Medidas:</b> ${esc(b.medidas)}</p>` : ""}<p><b>Por quê:</b> ${esc(b.porque)}</p><p><b>Vende?</b> ${esc(b.vende)}</p>${(b.evidencias || []).length ? `<p class="dc-ev">${b.evidencias.map((e) => e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.t)}</a>` : esc(e.t)).join(" · ")}</p>` : ""}</div></article>`).join("");
    }
    $("#destaques").innerHTML = (ed.destaques || []).map((d) => `<li><h4>${esc(d.titulo)}</h4><p>${esc(d.texto)}</p></li>`).join("");
    $("#r-news").innerHTML = top.filter((n) => n !== h && design(n)).slice(0, 6).map(newsCard).join("");

    const seen = new Set();
    const strong = trends.filter((t) => t.sinal === "forte" && safeImg(t.image) && !seen.has(t.image) && seen.add(t.image));
    $("#r-mood").innerHTML = strong.slice(0, 5).map((t) => `<a data-go="tendencias"><img loading="lazy" src="${safeImg(t.image)}" alt=""><span>${esc(t.nome)}</span></a>`).join("");

    const nextAwards = awards.filter((a) => (days(a.next_deadline) ?? -1) >= 0).slice(0, 5);
    $("#r-concursos").innerHTML = nextAwards.map((a) => { const d = days(a.next_deadline); return `<a class="ag" href="${safeUrl(a.url)}" target="_blank" rel="noopener"><div class="d">${dayBox(a.next_deadline)}</div><div><h5>${esc(a.name)}</h5><p>${a.deadline_status === "a confirmar" ? "data a confirmar" : "inscrição"}</p></div><span class="pill ${d <= 21 ? "hot" : ""}">${d === 0 ? "hoje" : `${d} dias`}</span></a>`; }).join("") || `<p class="empty">Nenhum prazo confirmado à frente.</p>`;
    const nextFairs = fairs.filter((f) => (days(f.end_date || f.start_date) ?? -1) >= 0).slice(0, 5);
    $("#r-feiras").innerHTML = nextFairs.map((f) => `<a class="ag" href="${safeUrl(f.url)}" target="_blank" rel="noopener"><div class="d">${dayBox(f.start_date)}</div><div><h5>${esc(f.name)}</h5><p>${esc(f.city)}${f.date_status === "a confirmar" ? " · a confirmar" : ""}</p></div><span class="pill ${esc(f.relevance)}">${esc(f.relevance)}</span></a>`).join("") || `<p class="empty">Sem feiras cadastradas.</p>`;

    // Notícias
    const pool = () => (state.sel === "sel" ? sel : news);
    const drawChips = () => {
      const p = pool();
      const tc = Object.keys(TAG).map((t) => [t, p.filter((n) => (n.tags || []).includes(t)).length]).filter((x) => x[1]);
      $("#tagchips").innerHTML = [`<button data-tag="" class="${!state.tag ? "on" : ""}">Tudo</button>`, ...tc.map(([t, c]) => `<button data-tag="${t}" class="${state.tag === t ? "on" : ""}">${TAG[t]}<small>${c}</small></button>`)].join("");
      const cc = Object.keys(CAT).map((c) => [c, p.filter((n) => n.category === c).length]).filter((x) => x[1]);
      $("#catchips").innerHTML = [`<button data-cat="" class="${!state.cat ? "on" : ""}">Todos</button>`, ...cc.map(([c, k]) => `<button data-cat="${c}" class="${state.cat === c ? "on" : ""}">${CAT[c]}<small>${k}</small></button>`)].join("");
      [...$("#sel").children].forEach((b) => b.classList.toggle("on", b.dataset.s === state.sel));
    };
    const drawNews = () => {
      drawChips();
      const q = state.q.toLowerCase().trim();
      let list = pool().filter((n) => (!state.tag || (n.tags || []).includes(state.tag)) && (!state.cat || n.category === state.cat) && (!q || JSON.stringify(n).toLowerCase().includes(q)));
      if (state.sel === "sel") list = list.slice().sort((a, b) => (rank[a.relevancia] ?? 1) - (rank[b.relevancia] ?? 1) || (b.date || "").localeCompare(a.date || ""));
      $("#news").innerHTML = list.map(newsCard).join("") || `<p class="empty">Nada com esse filtro.</p>`;
      $("#count").textContent = `${list.length} ${list.length === 1 ? "notícia" : "notícias"}`;
    };
    $("#sel").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { state.sel = b.dataset.s; drawNews(); } });
    $("#tagchips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { state.tag = b.dataset.tag; drawNews(); } });
    $("#catchips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { state.cat = b.dataset.cat; drawNews(); } });
    $("#q").addEventListener("input", (e) => { state.q = e.target.value; drawNews(); });
    window.__drawNews = drawNews;
    drawNews();

    // Tendências (com veredito do diretor criativo)
    const VER = { "": "Todas", apostar: "Apostar", adaptar: "Adaptar", observar: "Observar", nao: "Não é para nós" };
    const ORD = { apostar: 0, adaptar: 1, observar: 2, nao: 3 };
    const tsorted = [...trends].sort((a, b) => (ORD[a.veredito] ?? 9) - (ORD[b.veredito] ?? 9));
    let sig = "";
    const drawTrends = () => {
      $("#sigchips").innerHTML = Object.keys(VER).filter((s) => !s || trends.some((t) => t.veredito === s)).map((s) => `<button data-sig="${s}" class="${s === sig ? "on" : ""}">${VER[s]}</button>`).join("");
      $("#trends").innerHTML = tsorted.filter((t) => !sig || t.veredito === sig).map((t) => `<div class="trend">
        <div class="img">${safeImg(t.image) ? `<img loading="lazy" src="${safeImg(t.image)}" alt="">` : ""}${t.veredito ? `<span class="ver ${esc(t.veredito)}">${esc(VER[t.veredito] || t.veredito)}</span>` : ""}</div>
        <span class="kicker">${esc(t.tipo)} · sinal ${esc(t.sinal)}</span><h4>${esc(t.nome)}</h4><p>${esc(t.descricao)}</p>
        ${t.porque ? `<div class="take verdict ${esc(t.veredito)}"><b>Leitura HStudio: ${esc(VER[t.veredito] || "")}</b>${esc(t.porque)}</div>` : ""}
        ${t.para_hstudio ? `<div class="take"><b>Como testar</b>${esc(t.para_hstudio)}</div>` : ""}
        <ul class="ev">${(t.evidencias || []).map((e) => `<li><a href="${safeUrl(e.url)}" target="_blank" rel="noopener">${esc(e.titulo)}</a> · ${esc(e.fonte)}</li>`).join("")}</ul>
      </div>`).join("") || `<p class="empty">Sem tendências.</p>`;
    };
    $("#sigchips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { sig = b.dataset.sig; drawTrends(); } });
    drawTrends();

    // Fluxo de criação
    const P = D.processo || {};
    $("#fluxo-intro").textContent = P.intro || "";
    $("#steps").innerHTML = (P.etapas || []).map((s) => `<div class="step"><div class="n">${esc(s.n)}</div><h3>${esc(s.nome)}</h3><p class="fr">${esc(s.frase)}</p>
      <ul>${(s.itens || []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
      ${(s.radar || []).length ? `<div class="go">${s.radar.map((r) => `<a data-go="${esc(r.tab)}" data-gtag="${esc(r.tag || "")}" data-gcat="${esc(r.cat || "")}">${esc(r.rotulo)}</a>`).join("")}</div>` : ""}</div>`).join("");
    $("#pipe").innerHTML = (P.status || []).map((s, i, arr) => `<span class="${i === arr.length - 1 ? "end" : ""}">${esc(s)}</span>`).join("<i></i>") + ((P.status_fora || []).length ? `<span class="sep">fora do fluxo</span>${P.status_fora.map((s) => `<span class="out">${esc(s)}</span>`).join("")}` : "");

    // Feiras
    let fsel = "next";
    const drawFairs = () => {
      const list = fsel === "next" ? fairs.filter((f) => (days(f.end_date || f.start_date) ?? 1) >= 0) : fairs;
      let last = "", html = "";
      list.forEach((f) => {
        const d = parse(f.start_date); const key = d ? `${MESL[d.getMonth()]} ${d.getFullYear()}` : "a confirmar";
        if (key !== last) { html += `<div class="month">${esc(key)}</div>`; last = key; }
        const past = (days(f.end_date || f.start_date) ?? 1) < 0;
        const range = f.end_date && f.end_date !== f.start_date ? `${fmt(f.start_date)} a ${fmt(f.end_date)}` : fmt(f.start_date);
        html += `<div class="row ${past ? "past" : ""}"><div class="when">${d ? `<b>${d.getDate()}</b>` : "<b>?</b>"}<small>${esc(f.date_status || "")}</small></div>
          <div><h4><a href="${safeUrl(f.url)}" target="_blank" rel="noopener">${esc(f.name)}</a></h4><p>${esc(f.city)}, ${esc(f.country)} · ${esc(range)}</p><p>${esc(f.why)}</p></div>
          <div class="side"><span class="pill ${esc(f.relevance)}">relevância ${esc(f.relevance)}</span></div></div>`;
      });
      $("#fairs").innerHTML = html || `<p class="empty">Sem feiras.</p>`;
      [...$("#fairsel").children].forEach((b) => b.classList.toggle("on", b.dataset.s === fsel));
    };
    $("#fairsel").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { fsel = b.dataset.s; drawFairs(); } });
    drawFairs();

    // Concursos
    $("#awards").innerHTML = awards.map((a) => {
      const d = days(a.next_deadline); const past = d != null && d < 0; const dd = parse(a.next_deadline);
      return `<div class="row ${past ? "past" : ""}">
        <div class="when">${dd ? `<b>${dd.getDate()} ${MES[dd.getMonth()]}</b>` : "<b>?</b>"}<small>${dd ? dd.getFullYear() + " · " : ""}${d != null && d >= 0 ? `faltam ${d} dias` : past ? "prazo passou" : ""}${a.deadline_status ? " · " + esc(a.deadline_status) : ""}</small></div>
        <div><h4><a href="${safeUrl(a.url)}" target="_blank" rel="noopener">${esc(a.name)}</a></h4>
          <p>${esc(a.organizer)} · ${esc(a.categories_relevant)}</p>
          ${a.eligibility ? `<p><b>Quem pode:</b> ${esc(a.eligibility)}</p>` : ""}
          <p>${esc(a.why)}</p></div>
        <div class="side">${d != null && d >= 0 && d <= 45 ? `<span class="pill hot">prazo próximo</span>` : ""}<span class="pill ${esc(a.prestige)}">prestígio ${esc(a.prestige)}</span>${a.entry_fee ? `<span>${esc(a.entry_fee)}</span>` : ""}</div>
      </div>`;
    }).join("");

    // Miami
    const M = D.miami || {};
    const link = (u, t) => (u ? `<a href="${safeUrl(u)}" target="_blank" rel="noopener">${t}</a>` : "");
    const c = M.capa || {};
    $("#mi-capa").innerHTML = c.titulo ? `<div class="mi-hero">${safeImg(c.image) ? `<img src="${safeImg(c.image)}" alt="">` : ""}
      <div class="mi-hero-t"><h2>${esc(c.titulo)}</h2><p>${esc(c.texto)}</p>${c.credito ? `<small>${link(c.url, esc(c.credito))}</small>` : ""}</div></div>` : "";
    $("#mi-leitura").innerHTML = (M.leitura || []).map((l) => `<div><h4>${esc(l.titulo)}</h4><p>${esc(l.texto)}</p></div>`).join("");
    $("#mi-estilo").innerHTML = (M.estilo || []).map((e, i) => `<div><span class="n">${String(i + 1).padStart(2, "0")}</span><h4>${esc(e.nome)}</h4><p>${esc(e.texto)}</p></div>`).join("");
    const card = (img, kick, title, sub, body, url) => `<div class="mi-card">${safeImg(img) ? `<div class="img"><img loading="lazy" src="${safeImg(img)}" alt=""></div>` : `<div class="img ph"><span>${esc(title)}</span></div>`}
      <span class="kicker">${esc(kick)}</span><h4>${esc(title)}</h4>${sub ? `<p class="sub">${esc(sub)}</p>` : ""}${body}${link(url, "Site")}</div>`;
    $("#mi-proj-t").textContent = M.projetos_texto || "";
    $("#mi-pad").innerHTML = (M.projetos_padroes || []).map((x, i) => `<div><span class="n">${String(i + 1).padStart(2, "0")}</span><h4>${esc(x.titulo)}</h4><p>${esc(x.texto)}</p><small>${esc(x.projetos)}</small></div>`).join("");
    $("#mi-proj").innerHTML = (M.projetos || []).map((x) => `<article class="mi-pj">${safeImg(x.image) ? `<div class="img"><img loading="lazy" src="${safeImg(x.image)}" alt=""></div>` : ""}<p class="sub">${[x.local, x.revista, x.data ? fmt(x.data) : ""].filter(Boolean).map(esc).join(" · ")}</p><h3>${esc(x.titulo)}</h3><p class="who">${esc(x.designer)}${x.arquiteto ? ` · arq. ${esc(x.arquiteto)}` : ""}</p><ul class="mv">${(x.moveis || []).map((m) => `<li>${esc(m)}</li>`).join("")}</ul><p class="mt"><b>Material:</b> ${esc(x.materiais)}</p><p class="mt"><b>Cor:</b> ${esc(x.paleta)}</p><div class="lv"><span>O que levar para a criação</span>${esc(x.leitura)}</div>${link(x.url, x.parceiro ? "Fonte (conteúdo de parceiro)" : "Fonte")}</article>`).join("");
    $("#mi-esc").innerHTML = (M.escritorios_novos || []).map((x) => `<a class="mi-e" href="${esc(x.url)}" target="_blank" rel="noopener"><h4>${esc(x.nome)}</h4><small>${[x.pessoa, x.cidade].filter(Boolean).map(esc).join(" · ")}</small><p>${esc(x.texto)}</p></a>`).join("");
    const EMP = M.empreendimentos || [];
    $("#mi-emp-pad").innerHTML = (M.empreendimentos_padroes || []).map((x, i) => `<div><span class="n">${String(i + 1).padStart(2, "0")}</span><h4>${esc(x.titulo)}</h4><p>${esc(x.texto)}</p></div>`).join("");
    const fonts = (x) => (x.fontes || []).map((f) => `<a href="${safeUrl(f.url)}" target="_blank" rel="noopener">${esc(f.titulo)}</a>`).join(" · ");
    $("#mi-emp").innerHTML = EMP.filter((x) => safeImg(x.image)).map((x) => `<article class="mi-pj"><div class="img"><img loading="lazy" src="${safeImg(x.image)}" alt=""></div><p class="sub">${[x.local, x.status].filter(Boolean).map(esc).join(" · ")}</p><h3>${esc(x.nome)}</h3><p class="who">Interiores: ${esc(x.interiores)}${x.arquiteto ? ` · arq. ${esc(x.arquiteto)}` : ""}<br><small>${esc(x.incorporadora || "")}</small></p><p class="mt"><b>Preço e área:</b> ${esc(x.preco)}</p><p class="mt"><b>Interior:</b> ${esc(x.interior)}</p><div class="lv"><span>O que pede de móvel</span>${esc(x.leitura)}</div><p class="fx">${fonts(x)}</p></article>`).join("");
    $("#mi-emp-mais").innerHTML = EMP.filter((x) => !safeImg(x.image)).map((x) => `<div class="mi-e"><h4>${esc(x.nome)}</h4><small>${[x.local, x.status].filter(Boolean).map(esc).join(" · ")}</small><p>Interiores: ${esc(x.interiores)}. ${esc(x.interior)}</p><p><b>Pede:</b> ${esc(x.leitura)}</p><p class="fx">${fonts(x)}</p></div>`).join("");
    $("#mi-pessoas").innerHTML = (M.pessoas || []).map((p) => card(p.image, p.tipo, p.nome, [p.pessoa, p.cidade].filter(Boolean).join(" · "), `<p>${esc(p.texto)}</p>`, p.url)).join("");
    $("#mi-predios").innerHTML = (M.predios || []).map((p) => card(p.image, p.local, p.nome, "", `<ul>${(p.ficha || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`, p.url)).join("");
    $("#mi-bairros").innerHTML = (M.bairros || []).map((b) => `<div><h4>${esc(b.regiao)}</h4><p class="names">${(b.nomes || []).map(esc).join(" · ")}</p><p>${esc(b.texto)}</p></div>`).join("");
    const V = M.vendas || {};
    $("#mi-vendas").innerHTML = V.texto ? `<p>${esc(V.texto)} ${link(V.url, "Zillow")}</p><div class="sales">${(V.exemplos || []).map((x) => `<div><b>${esc(x.valor)}</b><span>${esc(x.endereco)}, ${esc(x.bairro)}</span></div>`).join("")}</div>` : "";
    $("#mi-tapetes").innerHTML = (M.tapetes || []).map((t) => `<div class="brand-c"><h4>${esc(t.nome)}</h4><p>${esc(t.texto)}</p>${link(t.url, "Site")}</div>`).join("");
    $("#mi-marcas").innerHTML = (M.marcas || []).map((m) => `<a data-tab="marcas">${esc(m)}</a>`).join("");

    // O que vende (mercado real, visual)
    const ME = D.mercado || {};
    const fts = (arr) => (arr || []).length ? `<p class="fts">${arr.map((f) => link(f.url, esc(f.titulo))).join(" · ")}</p>` : "";
    const im = (x, cls = "img") => safeImg(x.image) ? `<div class="${cls}"><img loading="lazy" src="${safeImg(x.image)}" alt="">${x.legenda ? `<span class="leg">${esc(x.legenda)}</span>` : ""}</div>` : "";
    const C = ME.capa || {};
    if (C.titulo) $("#me-tit").textContent = C.titulo;
    $("#me-lead").textContent = C.texto || "";
    $("#me-capa").innerHTML = safeImg(C.image) ? `<div class="mi-hero"><img src="${safeImg(C.image)}" alt=""><div class="mi-hero-t"><h2>Móvel para quem mora em Miami</h2><p>Casas reais, o que o cliente compra e o que as marcas de linha lançam, lado a lado com a nossa criação.</p>${C.credito ? `<small>${link(C.url, esc(C.credito))}</small>` : ""}</div></div>` : "";
    $("#me-leitura").innerHTML = (ME.leitura || []).map((l) => `<div><h4>${esc(l.titulo)}</h4><p>${esc(l.texto)}</p></div>`).join("");
    $("#me-numeros").innerHTML = (ME.numeros || []).map((n) => `<div><b>${esc(n.valor)}</b><p>${esc(n.texto)}</p>${n.fonte ? `<small>${link(n.fonte.url, esc(n.fonte.titulo))}</small>` : ""}</div>`).join("");
    $("#me-casas").innerHTML = (ME.casas || []).map((c) => `<article class="me-casa">${im(c)}<div class="tx"><h3>${esc(c.nome)}</h3><p>${esc(c.texto)}</p>${(c.pede || []).length ? `<div class="me-pede"><b>O que pede de móvel</b><ul>${c.pede.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}${fts(c.fontes)}</div></article>`).join("");
    const comp = ME.compra || [];
    $("#me-compra-f").innerHTML = comp.filter((c) => safeImg(c.image)).map((c) => `<article class="me-f">${im(c)}<div class="tx"><h3>${esc(c.titulo)}</h3><p>${esc(c.texto)}</p>${c.para_criacao ? `<div class="take"><b>Para a criação</b>${esc(c.para_criacao)}</div>` : ""}${fts(c.fontes)}</div></article>`).join("");
    $("#me-compra").innerHTML = comp.filter((c) => !safeImg(c.image)).map((c, i) => `<div class="me-row"><span class="n">${String(i + 1).padStart(2, "0")}</span><div><h4>${esc(c.titulo)}</h4><p>${esc(c.texto)}</p>${c.para_criacao ? `<div class="take"><b>Para a criação</b>${esc(c.para_criacao)}</div>` : ""}${fts(c.fontes)}</div></div>`).join("");
    $("#me-insp").innerHTML = (ME.inspiracoes || []).map((l) => `<article class="me-in">${safeImg(l.image) ? `<img loading="lazy" src="${safeImg(l.image)}" alt="">` : ""}<div class="ov"><h3>${esc(l.titulo)}</h3>${l.legenda ? `<small>${esc(l.legenda)}</small>` : ""}</div><p class="tx">${esc(l.texto)}</p>${fts(l.fontes)}</article>`).join("");
    $("#me-lanc").innerHTML = (ME.lancamentos || []).map((l) => `<article class="me-l">${safeImg(l.image) ? `<div class="img${l.foto === "silo" ? " silo" : ""}"><img loading="lazy" src="${safeImg(l.image)}" alt=""></div>` : `<div class="img ph"><span>${esc(l.marca)}</span></div>`}<p class="sub">${[l.marca, l.tipologia, l.data ? fmt(l.data) : ""].filter(Boolean).map(esc).join(" · ")}</p><h4>${esc(l.peca)}</h4><p>${esc(l.texto)}</p>${l.leitura ? `<p class="me-lt"><b>Leitura:</b> ${esc(l.leitura)}</p>` : ""}${link(l.url, "Fonte")}</article>`).join("");
    $("#me-dlead").textContent = ME.designers_texto || "";
    $("#me-designers").innerHTML = (ME.designers || []).map((x) => `<div class="me-dcard">${safeImg(x.image) ? `<div class="img"><img loading="lazy" src="${safeImg(x.image)}" alt=""></div>` : `<div class="img ph"><span>${esc(x.nome)}</span></div>`}
      <p class="sub">${[x.base, x.marcas].filter(Boolean).map(esc).join(" · ")}</p><h4>${esc(x.nome)}</h4>
      ${x.recentes ? `<p><b>Recente:</b> ${esc(x.recentes)}</p>` : ""}${x.assinatura ? `<p><b>Assinatura:</b> ${esc(x.assinatura)}</p>` : ""}${x.miami ? `<p><b>Em Miami:</b> ${esc(x.miami)}</p>` : ""}
      ${x.aprender ? `<div class="take"><b>O que levar para a criação</b>${esc(x.aprender)}</div>` : ""}${fts(x.fontes)}</div>`).join("");
    $("#me-estilos").innerHTML = (ME.estilos || []).map((e, i) => `<article class="me-es">${safeImg(e.image) ? `<div class="img"><img loading="lazy" src="${safeImg(e.image)}" alt=""></div>` : `<div class="img ph"><span>${String(i + 1).padStart(2, "0")}</span></div>`}<span class="n">${String(i + 1).padStart(2, "0")}</span><h4>${esc(e.nome)}</h4><p>${esc(e.texto)}</p>${fts(e.fontes)}</article>`).join("");
    $("#me-precos").innerHTML = (ME.precos || []).map((p) => `<div class="me-p"><span class="sub">${esc(p.marca)}</span><h4>${esc(p.peca)}</h4><b>${esc(p.preco)}</b>${link(p.url, "ver")}</div>`).join("");
    $("#me-precos-n").textContent = ME.precos_nota || "";
    $("#me-equil").innerHTML = (ME.equilibrio || []).map((e, i) => `<div><span class="n">${String(i + 1).padStart(2, "0")}</span><h4>${esc(e.titulo)}</h4><p>${esc(e.texto)}</p></div>`).join("");

    // Catalogo (leitura interna sem valores)
    const K = D.catalogo || {};
    const tx = (id, v) => { const e = $(id); if (e) e.textContent = v || ""; };
    tx("#ca-tit", (K.capa || {}).titulo); tx("#ca-lead", (K.capa || {}).texto);
    const blocks = (arr) => (arr || []).map((l) => `<div><h4>${esc(l.titulo || l.nome || l.tipo)}</h4><p>${esc(l.texto)}</p></div>`).join("");
    const lst = (arr) => (arr || []).map((x) => `<span>${esc(x)}</span>`).join("");
    const tags = (arr) => (arr || []).map((x) => `<a>${esc(x)}</a>`).join("");
    $("#ca-leitura").innerHTML = blocks(K.leitura);
    const mx = Math.max(1, ...(K.categorias || []).map((c) => c.pct));
    $("#ca-cats").innerHTML = (K.categorias || []).map((c) => `<div class="row"><span class="nm">${esc(c.nome)}</span><span class="bar"><i style="width:${(100 * c.pct / mx).toFixed(1)}%"></i></span><b>${esc(String(c.pct).replace(".", ","))}%</b><span class="ld">${esc(c.lideres)}</span></div>`).join("");
    tx("#ca-cats-n", K.categorias_nota);
    $("#ca-nucleo").innerHTML = lst(K.nucleo); $("#ca-sobe").innerHTML = lst(K.sobe); $("#ca-cai").innerHTML = lst(K.cai); tx("#ca-ec", K.estoque_custom);
    $("#ca-col").innerHTML = blocks(K.colecoes); $("#ca-sem").innerHTML = tags(K.sem_venda); tx("#ca-sem-n", K.sem_venda_nota);
    $("#ca-pares").innerHTML = lst(K.pares); tx("#ca-pares-n", K.pares_nota);
    const MI = K.miro || {};
    $("#ca-miro").innerHTML = (MI.citados || []).map((c) => `<tr><td>${esc(c.peca)}</td><td>${esc(c.modelos)}</td></tr>`).join(""); tx("#ca-miro-n", MI.texto);
    $("#ca-fora").innerHTML = blocks(K.fora); tx("#ca-fora-n", K.fora_nota); $("#ca-faltas").innerHTML = blocks(MI.faltas);
    $("#ca-medida").innerHTML = blocks(K.medida);
    const A = K.acabamentos || {};
    $("#ca-acab").innerHTML = [["Tecidos", A.tecidos], ["Madeira e laca", A.bases], ["Tampos", A.tampos]].map(([t, a]) => `<div><h4>${t}</h4><div class="ca-list">${lst(a)}</div></div>`).join(""); tx("#ca-acab-n", A.nota);
    const F = K.fechamento || {};
    $("#ca-bem").innerHTML = tags(F.bem); $("#ca-pouco").innerHTML = tags(F.pouco); tx("#ca-fech-n", F.nota);
    $("#ca-op").innerHTML = (K.oportunidades || []).map((o, i) => `<div><span class="n">${String(i + 1).padStart(2, "0")}</span><h4>${esc(o.titulo)}</h4><p>${esc(o.texto)}</p></div>`).join("");
    tx("#ca-met", K.metodo ? "Método: " + K.metodo : "");

    $("#brands").innerHTML = (D.concorrentes || []).map((b) => `<div class="brand-c"><h4>${esc(b.name)}</h4><p class="sub">${[b.country, b.segment].filter(Boolean).map(esc).join(" · ")}${b.miami_presence ? " · em Miami" : ""}</p><p>${esc(b.why)}</p>
      <a href="${safeUrl(b.url)}" target="_blank" rel="noopener">Site</a>${b.news_url ? `<a href="${safeUrl(b.news_url)}" target="_blank" rel="noopener">Novidades</a>` : ""}</div>`).join("");
    $("#sources").innerHTML = (D.fontes || []).map((s) => `<div class="brand-c"><h4>${esc(s.name)}</h4><p>${esc(s.why)}</p><a href="${safeUrl(s.url)}" target="_blank" rel="noopener">Abrir</a></div>`).join("");
  }

  function show(id) {
    if (!document.getElementById(id)) id = "resumo";
    document.querySelectorAll(".tab").forEach((s) => s.classList.toggle("on", s.id === id));
    document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === id));
    if (location.hash.slice(1) !== id) history.replaceState(null, "", "#" + id);
    window.scrollTo(0, 0);
  }
  function route() { show(location.hash.slice(1) || "resumo"); }

  document.addEventListener("click", (e) => {
    const j = e.target.closest("[data-tagjump]");
    if (j) { state.tag = j.dataset.tagjump; state.cat = ""; state.sel = "all"; window.__drawNews && window.__drawNews(); show("noticias"); return; }
    const t = e.target.closest("[data-tab],[data-go]");
    if (!t) return;
    const id = t.dataset.tab || t.dataset.go;
    if (id === "noticias" && (t.dataset.gtag !== undefined || t.dataset.gcat !== undefined)) {
      state.tag = t.dataset.gtag || ""; state.cat = t.dataset.gcat || ""; state.sel = "all"; window.__drawNews && window.__drawNews();
    }
    show(id);
  });
})();
