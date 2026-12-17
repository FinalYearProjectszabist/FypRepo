"""Builds data-dictionary.md and the ERD images from schema.py.   python3 build_docs.py  (needs graphviz `dot`)"""
import html
import os
import subprocess

from schema import BUILT_MODULES, MODULES, TABLES

OUT = os.path.join(os.path.dirname(__file__), "..")
COLORS = {1: "#078a55", 2: "#0e7490", 3: "#4d7c0f", 4: "#b45309", 5: "#1d4ed8", 6: "#7c3aed",
          7: "#be185d", 8: "#0f766e", 9: "#c2410c", 10: "#4338ca", 11: "#b91c1c", 12: "#a16207"}
BY_NAME = {t["name"]: t for t in TABLES}


def refs(t):
    return [(c[0], c[2].split("FK->")[1].strip()) for c in t["cols"] if "FK->" in c[2]]


def key_label(k):
    out = []
    if "PK" in k: out.append("PK")
    if "UK" in k: out.append("UK")
    if "FK->" in k: out.append("FK")
    return ", ".join(out)


# ---------------------------------------------------------------- data dictionary
def dictionary():
    lines = ["# Physical Database Design — Data Dictionary", "",
             "Intelligent EV Charging Network Platform · PostgreSQL · all 12 modules", "",
             "**Key:** PK = primary key, FK = foreign key, UK = unique. **Null:** N = NOT NULL, Y = may be empty.", "",
             "| # | Table | Module | Purpose |", "|---|---|---|---|"]
    for i, t in enumerate(TABLES, 1):
        lines.append(f"| {i} | `{t['name']}` | {t['module']}. {MODULES[t['module']]} | {t['desc']} |")
    lines.append("")
    n = 0
    for m in MODULES:
        ts = [t for t in TABLES if t["module"] == m]
        if not ts:
            continue
        lines += [f"## Module {m} — {MODULES[m]}", ""]
        for t in ts:
            n += 1
            lines += [f"### Table {n}: {t['name']}", "", t["desc"], "",
                      "| Column | Data type | Key | Null | Description |", "|---|---|---|---|---|"]
            for name, typ, key, null, desc in t["cols"]:
                ref = f" (references `{key.split('FK->')[1].strip()}.id`)" if "FK->" in key else ""
                lines.append(f"| {name} | {typ} | {key_label(key)} | {null} | {desc}{ref} |")
            lines.append("")
    open(os.path.join(OUT, "data-dictionary.md"), "w").write("\n".join(lines))


# ---------------------------------------------------------------- ERD
def node(t, faded=False):
    color = "#9ca3af" if faded else COLORS[t["module"]]
    rows = [f'<TR><TD COLSPAN="3" BGCOLOR="{color}" ALIGN="CENTER"><FONT COLOR="white"><B>{t["name"]}</B></FONT></TD></TR>']
    for name, typ, key, null, _ in t["cols"]:
        k = key_label(key)
        nm = f"<B>{name}</B>" if "PK" in k else (f"<I>{name}</I>" if "FK" in k else name)
        rows.append(f'<TR><TD ALIGN="LEFT" PORT="{name}">{nm}</TD><TD ALIGN="LEFT"><FONT COLOR="#555555">{html.escape(typ)}</FONT></TD>'
                    + (f'<TD ALIGN="LEFT"><FONT COLOR="{color}"><B>{k}</B></FONT></TD></TR>' if k else '<TD> </TD></TR>'))
    return (f'"{t["name"]}" [label=<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="3" COLOR="{color}">'
            + "".join(rows) + "</TABLE>>];")


def edges(ts, names):
    out = []
    for t in ts:
        for col, target in refs(t):
            if target in names:
                out.append(f'"{t["name"]}":"{col}" -> "{target}":"id" [dir=both, arrowtail=crow, arrowhead=tee];')
    return out


HEAD = ['digraph ERD {', 'graph [rankdir=LR, splines=true, nodesep=0.35, ranksep=1.1, fontname="Helvetica", bgcolor="white", pad=0.4];',
        'node [shape=plaintext, fontname="Helvetica", fontsize=10];', 'edge [color="#6b7280", penwidth=0.9];']


def render(dot_src, base):
    path = os.path.join(OUT, base)
    open(path + ".dot", "w").write(dot_src)
    subprocess.run(["dot", "-Tpng", "-Gdpi=130", path + ".dot", "-o", path + ".png"], check=True)
    subprocess.run(["dot", "-Tpdf", path + ".dot", "-o", path + ".pdf"], check=True)
    os.remove(path + ".dot")


def full_erd():
    g = list(HEAD)
    g.append('label=<<FONT POINT-SIZE="26"><B>Intelligent EV Charging Network Platform — Entity Relationship Diagram (all 12 modules)</B></FONT>>; labelloc=t;')
    for m in MODULES:
        ts = [t for t in TABLES if t["module"] == m]
        if not ts:
            continue
        g.append(f'subgraph cluster_{m} {{ label=<<B>Module {m}: {html.escape(MODULES[m])}{"" if m in BUILT_MODULES else " (designed)"}</B>>; fontsize=14; color="{COLORS[m]}"; '
                 f'style="rounded{",dashed" if m not in BUILT_MODULES else ""}"; fontcolor="{COLORS[m]}";')
        g += [node(t) for t in ts]
        g.append("}")
    g += edges(TABLES, set(BY_NAME))
    g.append("}")
    render("\n".join(g), "erd-complete")


def module_erd(m):
    own = [t for t in TABLES if t["module"] == m]
    names = {t["name"] for t in own}
    linked = {target for t in own for _, target in refs(t)} - names
    g = list(HEAD)
    g.append(f'label=<<FONT POINT-SIZE="18"><B>Module {m}: {html.escape(MODULES[m])} — ERD</B></FONT>>; labelloc=t;')
    g += [node(t) for t in own]
    g += [node(BY_NAME[n], faded=True) for n in sorted(linked)]
    g += edges(own, names | linked)
    g.append("}")
    os.makedirs(os.path.join(OUT, "erd-by-module"), exist_ok=True)
    render("\n".join(g), f"erd-by-module/module-{m:02d}")


if __name__ == "__main__":
    dictionary()
    full_erd()
    for m in MODULES:
        if any(t["module"] == m for t in TABLES):
            module_erd(m)
    print("done")
