"""Genera docs/schema-concettuale-db.png (schema E-R concettuale). Uso: python scripts/schema_db.py"""
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Ellipse, Polygon, Rectangle

G, FILL, INK = "#1b7f4b", "#eaf4ee", "#1f2430"
W, H = 2800, 2180
LH, HEAD = 30, 52

fig = plt.figure(figsize=(W / 100, H / 100), dpi=100)
ax = fig.add_axes([0, 0, 1, 1])
ax.set_xlim(0, W)
ax.set_ylim(H, 0)
ax.axis("off")


def entity(x, y, w, title, attrs, key=("id",)):
    """Rettangolo entità; ritorna il box (x, y, w, h). Attributo in key = sottolineato."""
    h = HEAD + LH * len(attrs) + 14
    ax.add_patch(Rectangle((x, y), w, h, fc=FILL, ec=G, lw=2.5, zorder=2))
    ax.add_patch(Rectangle((x, y), w, HEAD, fc=G, ec=G, lw=2.5, zorder=3))
    ax.text(x + w / 2, y + HEAD / 2, title, color="white", ha="center", va="center", fontsize=19, weight="bold", zorder=4)
    for i, a in enumerate(attrs):
        ty = y + HEAD + 8 + LH * i + LH / 2
        t = ax.text(x + 16, ty, a, color=INK, ha="left", va="center", fontsize=15, zorder=4)
        if a in key:
            fig.canvas.draw()
            bb = t.get_window_extent().transformed(ax.transData.inverted())
            ax.plot([bb.x0, bb.x1], [ty + 12, ty + 12], color=INK, lw=1.2, zorder=4)
    return x, y, w, h


def rel(cx, cy, name, w=200, h=106):
    ax.add_patch(Polygon([(cx - w / 2, cy), (cx, cy - h / 2), (cx + w / 2, cy), (cx, cy + h / 2)], fc="white", ec=G, lw=2.5, zorder=3))
    ax.text(cx, cy, name, ha="center", va="center", fontsize=14, weight="bold", color=INK, zorder=4)


def line(*pts, dashed=False):
    xs, ys = zip(*pts)
    ax.plot(xs, ys, color=G, lw=2.2, ls="--" if dashed else "-", zorder=1)


def card(x, y, s, ha="left"):
    ax.text(x, y, s, color=G, ha=ha, va="center", fontsize=15, weight="bold", zorder=4)


def attr_oval(cx, cy, s, fx, fy):
    ax.add_patch(Ellipse((cx, cy), 250, 40, fc="white", ec=G, lw=1.5, zorder=3))
    ax.text(cx, cy, s, ha="center", va="center", fontsize=13, color=INK, zorder=4)
    line((fx, fy), (cx - 125, cy), dashed=True)


ax.text(W / 2, 48, "CLAUDERS – Schema concettuale del database", color=G, ha="center", va="center", fontsize=34, weight="bold")
ax.plot([W / 2 - 560, W / 2 + 560], [86, 86], color=G, lw=2)
ax.text(W / 2, 118, "Supabase (Postgres + RLS)  ·  i consumi energetici stanno in un database locale separato (riquadro in basso a sinistra)",
        ha="center", va="center", fontsize=15, style="italic", color=INK)

# --- Entità -------------------------------------------------------------------------------------------
test = entity(1000, 230, 450, "TEST", ["id", "titolo", "settore", "prezzo (solo catalogo)", "durata (s)", "soglia superamento"])
dom = entity(1980, 230, 600, "DOMANDA", ["id", "tipo {scelta multipla, vero/falso,", "      video + scelta multipla, ferma il video}",
                                         "testo", "video", "punti", "opzioni", "soluzione", "tolleranza (s)"])
az = entity(60, 700, 540, "AZIENDA", ["id", "ragione sociale", "P.IVA (unica)", "codice ATECO", "stato {in revisione, attiva, rifiutata}",
                                      "piano {standard, platform, platform_pack}", "motivo rifiuto", "data iscrizione"])
pos = entity(1000, 1060, 450, "POSIZIONE", ["id", "titolo", "requisiti", "città", "data creazione"])
ten = entity(1980, 960, 600, "TENTATIVO (invito + svolgimento)",
             ["id", "email candidato", "nome candidato", "token (unico)", "scadenza invito", "inizio", "deadline", "consegna",
              "punteggio", "cambi scheda", "energia (Wh)", "CO₂ (g)", "codice certificato = BOOST (unico)"])
ric = entity(1000, 1600, 450, "RICHIESTA COLLOQUIO", ["id", "nome candidato", "email", "messaggio", "stato {in attesa, accettata,", "      rifiutata}", "data"])
msg = entity(1980, 1790, 600, "MESSAGGIO (chat demo)", ["id", "azienda mittente", "testo", "dall'azienda (sì/no)", "data invio"])

# --- Associazioni -------------------------------------------------------------------------------------
# POSSIEDE: azienda (0,N) — test (0,1)
rel(720, 330, "POSSIEDE")
line((300, 700), (300, 330), (620, 330)); line((820, 330), (1000, 330))
card(318, 670, "(0,N)"); card(930, 305, "(0,1)")

# DERIVA DA: test copiato (0,1) — test del catalogo (0,N)
rel(1225, 170, "DERIVA DA", w=190, h=80)
line((1060, 230), (1060, 170), (1130, 170)); line((1320, 170), (1390, 170), (1390, 230))
card(1048, 205, "copia (0,1)", ha="right"); card(1402, 205, "catalogo (0,N)")

# CONTIENE: test (1,N) — domanda (1,1)
rel(1715, 330, "CONTIENE")
line((1450, 330), (1615, 330)); line((1815, 330), (1980, 330))
card(1462, 305, "(1,N)"); card(1918, 305, "(1,1)")

# USA: test (0,N) — posizione (1,1)
test_bottom = test[1] + test[3]
rel(1110, 760, "USA")
line((1110, test_bottom), (1110, 707)); line((1110, 813), (1110, 1060))
card(1124, test_bottom + 28, "(0,N)"); card(1124, 1032, "(1,1)")

# ACCETTA (boost): posizione (0,N) — test del catalogo (0,N)
rel(1345, 860, "ACCETTA", w=180)
line((1345, test_bottom), (1345, 807)); line((1345, 913), (1345, 1060))
card(1359, test_bottom + 28, "(0,N)"); card(1359, 1032, "(0,N)")
ax.text(1450, 860, "boost accettati\ncome idonei", fontsize=13, style="italic", color=INK, va="center")

# APRE: azienda (0,N) — posizione (1,1)
az_bottom = az[1] + az[3]
rel(720, 1160, "APRE")
line((300, az_bottom), (300, 1160), (620, 1160)); line((820, 1160), (1000, 1160))
card(318, az_bottom + 28, "(0,N)"); card(930, 1135, "(1,1)")

# RICEVE: posizione (0,N) — tentativo (1,1)
rel(1715, 1160, "RICEVE")
line((1450, 1160), (1615, 1160)); line((1815, 1160), (1980, 1160))
card(1462, 1135, "(0,N)"); card(1918, 1135, "(1,1)")

# RISPONDE: domanda (0,N) — tentativo (0,N), con attributi
dom_bottom = dom[1] + dom[3]
rel(2280, 740, "RISPONDE")
line((2280, dom_bottom), (2280, 687)); line((2280, 793), (2280, 960))
card(2296, dom_bottom + 28, "(0,N)"); card(2296, 932, "(0,N)")
attr_oval(2600, 700, "risposta data", 2380, 740)
attr_oval(2600, 790, "tempo impiegato (ms)", 2380, 740)

# RIGUARDA: richiesta (1,1) — posizione (0,N)
pos_bottom = pos[1] + pos[3]
rel(1225, 1450, "RIGUARDA")
line((1225, pos_bottom), (1225, 1397)); line((1225, 1503), (1225, 1600))
card(1240, pos_bottom + 28, "(0,N)"); card(1240, 1572, "(1,1)")

# USA BOOST: richiesta (0,N) — tentativo superato (0,N)... per richiesta un solo boost (1,1)
ten_bottom = ten[1] + ten[3]
rel(1715, 1700, "USA BOOST")
line((1450, 1700), (1615, 1700)); line((1815, 1700), (1880, 1700), (1880, ten_bottom - 40), (1980, ten_bottom - 40))
card(1462, 1675, "(1,1)"); card(1900, ten_bottom - 66, "(0,N)")

# RICEVE MSG: tentativo/boost (0,N) — messaggio (1,1)
rel(2280, 1610, "SCRIVE A", w=180, h=90)
line((2280, ten_bottom), (2280, 1565)); line((2280, 1655), (2280, 1790))
card(2296, ten_bottom + 28, "(0,N)"); card(2296, 1762, "(1,1)")

# --- DB energia locale, separato ----------------------------------------------------------------------
ax.add_patch(Rectangle((40, 1440), 760, 470, fc="none", ec=G, lw=2.5, ls="--", zorder=1))
ax.text(420, 1475, "DB LOCALE ENERGIA – SQLite sul server", ha="center", va="center", fontsize=16, weight="bold", color=G)
ax.text(420, 1505, "separato da Supabase · nessun legame con le altre entità", ha="center", va="center", fontsize=13, style="italic", color=INK)
entity(140, 1540, 560, "LETTURA ENERGIA", ["istante", "produzione FV (W)", "batteria (%)", "consumo (W)", "modalità {SOLAR, ECO, FAILOVER}"], key=("istante",))
ax.text(420, 1880, "scritta dal collector ogni 30 s · conservata 30 giorni", ha="center", va="center", fontsize=13, style="italic", color=INK)

# --- Legenda -------------------------------------------------------------------------------------------
ax.text(W / 2, 2085, "Legenda:  rettangolo = entità    rombo = associazione    sottolineato = identificatore    (min,max) = cardinalità",
        ha="center", va="center", fontsize=15, color=INK)
ax.text(W / 2, 2135, "Implementazione: DOMANDA → tests.questions (jsonb); RISPONDE → attempts.answers (jsonb); catalogo = TEST senza azienda; "
        "acquisto = copia del test (DERIVA DA → tests.source_id); ACCETTA → positions.accepted_boosts (uuid[]); BOOST = tentativo superato",
        ha="center", va="center", fontsize=13, style="italic", color=INK)

out = Path(__file__).resolve().parent.parent / "docs" / "schema-concettuale-db.png"
fig.savefig(out, dpi=100)
print(out)
