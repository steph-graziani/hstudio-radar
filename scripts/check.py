"""Monta o Radar HStudio: confere os JSON de radar/data e copia site + dados para a pasta de saida.
Uso: python build.py <pasta_saida>
Sai com erro se algum JSON estiver quebrado ou faltar campo obrigatorio."""
import json, re, shutil, sys
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
DATA, SITE = BASE / "data", BASE / "site"

REQ = {
    "noticias": ["date", "title", "source", "url", "category", "resumo"],
    "feiras": ["name", "city", "country", "start_date", "url", "relevance"],
    "concursos": ["name", "organizer", "url", "prestige"],
    "concorrentes": ["name", "url"],
    "fontes": ["name", "url"],
}
CATS = {"lancamento", "feira", "tendencia", "mercado", "imoveis", "concurso"}
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
# palavras que nao entram no texto do site
PROIBIDO = re.compile(r"\b(claude|anthropic|chatgpt|gerad[oa] por ia|feito com ia|intelig[eê]ncia artificial|gileno|isidro|sofinatti|tumar|arbosso|lumar)\b", re.I)
TAGS = {"sofa", "poltrona", "mesa", "aparador", "cama", "material", "cor", "miami", "tarifa"}
REL = {"alta", "media", "arquivo"}
# filtro de foco (Steph, 08/12): o site e sobre Miami/EUA e o nosso cliente; nada de tendencia/mercado do Brasil
# nem afirmacao interna sem base. Vale para todo texto, menos nome de fonte, links e imagem.
FORA_DO_FOCO = re.compile(r"brasil|brazil|s[aã]o paulo|nossos fornecedores|despachante|j[aá] fazemos|j[aá] estamos|mais pedid|guia de estabilidade", re.I)
PULA = {"source", "url", "news_url", "image", "image_page", "image_src", "title_original", "fonte"}


def textos(o, chave=""):
    if isinstance(o, dict):
        for k, v in o.items():
            if k not in PULA:
                yield from textos(v, k)
    elif isinstance(o, list):
        for v in o:
            yield from textos(v, chave)
    elif isinstance(o, str):
        yield chave, o


def main(out, data_dir=None, only_check=False):
    global DATA
    if data_dir:
        DATA = Path(data_dir)
    out = Path(out)
    erros, avisos = [], []
    dados = {}
    for f in sorted(DATA.glob("*.json")):
        try:
            dados[f.stem] = json.loads(f.read_text(encoding="utf-8"))
        except Exception as e:
            erros.append(f"{f.name}: JSON invalido ({e})")
    for nome, campos in REQ.items():
        lista = dados.get(nome)
        if not isinstance(lista, list):
            erros.append(f"{nome}.json ausente ou nao e lista")
            continue
        for i, item in enumerate(lista):
            for c in campos:
                if not item.get(c):
                    erros.append(f"{nome}[{i}] sem '{c}' ({item.get('name') or item.get('title')})")
            for k, v in item.items():
                if k.endswith("url") and v and not str(v).startswith("http"):
                    erros.append(f"{nome}[{i}].{k} invalida: {v}")
                if k.endswith("date") or k == "next_deadline":
                    if v and not DATE.match(str(v)):
                        erros.append(f"{nome}[{i}].{k} fora do formato AAAA-MM-DD: {v}")
            if nome == "noticias" and item.get("category") not in CATS:
                erros.append(f"noticias[{i}] categoria invalida: {item.get('category')}")
            if nome == "noticias":
                if item.get("relevancia", "media") not in REL:
                    erros.append(f"noticias[{i}] relevancia invalida: {item.get('relevancia')}")
                for tg in item.get("tags", []):
                    if tg not in TAGS:
                        erros.append(f"noticias[{i}] tag invalida: {tg}")
    imgs = [n.get("image") for n in dados.get("noticias", [])] + [x.get("image") for x in (dados.get("tendencias") or {}).get("tendencias", [])]
    VERS = {"apostar", "adaptar", "observar", "nao"}
    for i, tt in enumerate((dados.get("tendencias") or {}).get("tendencias", [])):
        if tt.get("veredito") not in VERS or not tt.get("porque"):
            erros.append(f"tendencias[{i}] sem veredito/porque valido ({tt.get('nome')})")
    mi = dados.get("miami") or {}
    imgs += [(mi.get("capa") or {}).get("image")] + [x.get("image") for x in mi.get("pessoas", []) + mi.get("predios", []) + mi.get("projetos", []) + mi.get("empreendimentos", [])]
    for sec in ("projetos", "empreendimentos", "escritorios_novos"):
        for i, x in enumerate(mi.get(sec, [])):
            if not str(x.get("url", "")).startswith("http"):
                erros.append(f"miami.{sec}[{i}] sem url ({x.get('titulo') or x.get('nome')})")
            if x.get("data") and not DATE.match(str(x["data"])):
                erros.append(f"miami.{sec}[{i}].data fora do formato")
    # aba O que vende (10/12): toda afirmacao com fonte; lancamento com link e data
    me = dados.get("mercado") or {}
    for sec in ("casas", "compra", "inspiracoes", "estilos", "designers"):
        for i, x in enumerate(me.get(sec, [])):
            fs = x.get("fontes") or []
            if not fs:
                erros.append(f"mercado.{sec}[{i}] sem fonte ({x.get('nome') or x.get('titulo')})")
            for f in fs:
                if not str(f.get("url", "")).startswith("http") or not f.get("titulo"):
                    erros.append(f"mercado.{sec}[{i}] fonte invalida: {f}")
    for i, x in enumerate(me.get("lancamentos", [])):
        if not str(x.get("url", "")).startswith("http") or not x.get("marca") or not x.get("peca"):
            erros.append(f"mercado.lancamentos[{i}] sem marca/peca/url")
        if x.get("data") and not DATE.match(str(x["data"])):
            erros.append(f"mercado.lancamentos[{i}].data fora do formato: {x['data']}")
    for i, x in enumerate(me.get("precos", [])):
        if not str(x.get("url", "")).startswith("http"):
            erros.append(f"mercado.precos[{i}] sem url")
    imgs += [x.get("image") for x in me.get("lancamentos", []) + me.get("designers", [])]
    for im in filter(None, imgs):
        if not re.match(r"^data/img/[\w.-]+$", im) or not (DATA / "img" / im.split("/")[-1]).exists():
            erros.append(f"imagem nao encontrada: {im}")
    urls = [n.get("url") for n in dados.get("noticias", [])]
    dup = {u for u in urls if urls.count(u) > 1}
    if dup:
        avisos.append(f"noticias duplicadas: {len(dup)}")
    texto = json.dumps(dados, ensure_ascii=False)
    for m in set(PROIBIDO.findall(texto)):
        erros.append(f"texto proibido para o time: '{m}'")
    for nome, d in dados.items():
        for k, v in textos(d):
            # designers (Steph, 10/12: "grandes designers de varios lugares, como o jader almeida"): o pais de base pode aparecer
            if nome == "mercado" and k in ("base", "marcas"):
                continue
            m = FORA_DO_FOCO.search(v)
            if m:
                erros.append(f"fora do foco em {nome}.{k}: '{m.group(0)}' -> {v[:90]}")
    # aba Catalogo e leitura interna publica: nada de valor em dinheiro, cliente ou vendedor
    cat = json.dumps(dados.get("catalogo") or {}, ensure_ascii=False)
    for m in set(re.findall(r"US\$|R\$|\$\s?\d|\d\s?(?:mi|mil|k)\b", cat)):
        erros.append(f"catalogo.json com valor em dinheiro: '{m}'")
    if "—" in texto:
        avisos.append("tem travessao (—) em algum texto")

    for a in avisos:
        print("AVISO:", a)
    if erros:
        for e in erros:
            print("ERRO:", e)
        sys.exit(1)

    if only_check:
        print("OK"); return
    (out / "data").mkdir(parents=True, exist_ok=True)
    (out / "scripts").mkdir(exist_ok=True)
    shutil.copy2(Path(__file__), out / "scripts" / "check.py")
    for f in SITE.iterdir():
        if f.is_file():
            shutil.copy2(f, out / f.name)
    for f in DATA.glob("*.json"):
        shutil.copy2(f, out / "data" / f.name)
    (out / "data" / "img").mkdir(exist_ok=True)
    for f in (DATA / "img").glob("*.jpg"):
        dst = out / "data" / "img" / f.name
        if not dst.exists() or dst.stat().st_size != f.stat().st_size:
            shutil.copy2(f, dst)
    (out / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")
    print("OK:", {k: (len(v) if isinstance(v, list) else len(v.get("tendencias", v.get("destaques", [])))) for k, v in dados.items()})


if __name__ == "__main__":
    if Path(__file__).name == "check.py" or (len(sys.argv) > 1 and sys.argv[1] == "--check"):
        root = Path(__file__).resolve().parent.parent
        main(root, root / "data", only_check=True)
    else:
        main(sys.argv[1] if len(sys.argv) > 1 else str(BASE / "_build"))
