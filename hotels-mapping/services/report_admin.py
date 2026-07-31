from groq import Groq
import os, json, io
from datetime import datetime
from dotenv import load_dotenv
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, PageBreak, KeepTogether
)
from reportlab.graphics.shapes import Drawing, Rect, String, Circle
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.charts.piecharts import Pie
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

load_dotenv()

W, H = A4

# ── Palette ────────────────────────────────────────────────────────────
C_INDIGO    = colors.HexColor('#6366f1')
C_INDIGO_LT = colors.HexColor('#EEF2FF')
C_BLACK     = colors.HexColor('#1A1A1A')
C_GRAY      = colors.HexColor('#6B6B6B')
C_LIGHTGRAY = colors.HexColor('#F4F4F6')
C_WHITE     = colors.white
C_GREEN     = colors.HexColor('#22c55e')
C_GREEN_LT  = colors.HexColor('#F0FDF4')
C_ORANGE    = colors.HexColor('#f97316')
C_RED       = colors.HexColor('#ef4444')
C_TEAL      = colors.HexColor('#14b8a6')
C_TEAL_LT   = colors.HexColor('#F0FDFA')
C_AMBER     = colors.HexColor('#f59e0b')

PIE_COLORS = [
    colors.HexColor('#6366f1'), colors.HexColor('#f59e0b'),
    colors.HexColor('#22c55e'), colors.HexColor('#ec4899'),
    colors.HexColor('#14b8a6'), colors.HexColor('#f97316'),
    colors.HexColor('#8b5cf6'),
]

BAR_COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ec4899', '#14b8a6']

CONTENT_W = W - 4 * cm


# ══════════════════════════════════════════════════════════════════════
# AI ANALYSIS — with fallback on failure
# ══════════════════════════════════════════════════════════════════════
def get_ai_analysis_admin(data: dict) -> dict:
    """Call Groq for AI analysis. Returns a safe fallback dict on any failure."""
    fallback = {
        "resume_executif": "Analyse non disponible — données insuffisantes ou erreur de connexion.",
        "analyse_hotels": {
            "vue_globale": "Analyse indisponible.",
            "hotel_star": "N/A",
            "hotel_alerte": "N/A",
            "points_forts": [],
            "points_faibles": [],
            "recommandations": [],
            "conclusion_hotels": "Analyse indisponible.",
        },
        "analyse_agences": {
            "vue_globale": "Analyse indisponible.",
            "agence_star": "N/A",
            "agence_alerte": "N/A",
            "points_forts": [],
            "points_faibles": [],
            "recommandations": [],
            "analyse_conversion": "Analyse indisponible.",
            "conclusion_agences": "Analyse indisponible.",
        },
        "problemes_detectes": [],
        "opportunites_strategiques": [],
        "kpis_cles": {
            "taux_occupation_moyen": "N/A",
            "taux_conversion_plateforme": "N/A",
            "agence_plus_rentable": "N/A",
            "hotel_plus_rentable": "N/A",
        },
        "conclusion_generale": "Rapport généré sans analyse IA — veuillez vérifier la configuration GROQ_API_KEY_ADMIN.",
        "score_plateforme": 50,
    }

    api_key = os.getenv("GROQ_API_KEY_ADMIN")
    if not api_key:
        print("[report] GROQ_API_KEY_ADMIN not set — skipping AI analysis")
        return fallback

    safe_data = {
        "summary":        data.get("summary", {}),
        "period":         data.get("period", {}),
        "monthly_revenue": (data.get("monthly_revenue") or [])[:12],
        "rooms_breakdown": (data.get("rooms_breakdown") or [])[:10],
        "hotels":  [
            {k: v for k, v in h.items() if k != "monthlyRevenue"}
            for h in (data.get("hotels") or [])[:10]
        ],
        "agencies": [
            {k: v for k, v in a.items() if k != "monthlyRevenue"}
            for a in (data.get("agencies") or [])[:10]
        ],
    }

    period = data.get("period", {})
    if period.get("startDate") or period.get("endDate"):
        period_str = f"Période analysée : du {period.get('startDate', '?')} au {period.get('endDate', '?')}. Toutes les stats concernent UNIQUEMENT cette période."
    else:
        period_str = "Période : toutes les données disponibles (rapport général)."

    prompt = f"""
Tu es un directeur BI et stratège pour une plateforme hôtelière multi-agences.
Génère une analyse de direction complète en FRANÇAIS pour l'administrateur de la plateforme.
Utilise toujours TND comme unité monétaire. Sois précis, factuel, orienté décision.
{period_str}

Données complètes de la plateforme :
{json.dumps(safe_data, ensure_ascii=False, indent=2)}

Réponds UNIQUEMENT en JSON valide avec cette structure exacte (sans backticks, sans commentaires) :
{{
  "resume_executif": "4-5 phrases résumant la santé globale de la plateforme sur la période, chiffres clés, tendances",
  "analyse_hotels": {{
    "vue_globale": "4-5 phrases sur la performance globale du parc hôtelier sur la période",
    "hotel_star": "nom du meilleur hôtel (revenus + occupation)",
    "hotel_alerte": "hôtel avec la plus faible performance ou N/A",
    "points_forts": ["point 1", "point 2", "point 3"],
    "points_faibles": ["point 1", "point 2"],
    "recommandations": ["rec 1", "rec 2", "rec 3"],
    "conclusion_hotels": "2-3 phrases de conclusion stratégique sur les hôtels"
  }},
  "analyse_agences": {{
    "vue_globale": "4-5 phrases sur la performance globale des agences partenaires sur la période",
    "agence_star": "nom de la meilleure agence",
    "agence_alerte": "agence sous-performante ou nécessitant un suivi ou N/A",
    "points_forts": ["point 1", "point 2", "point 3"],
    "points_faibles": ["point 1", "point 2"],
    "recommandations": ["rec 1", "rec 2", "rec 3"],
    "analyse_conversion": "commentaire sur les taux de conversion des agences",
    "conclusion_agences": "2-3 phrases de conclusion sur les agences"
  }},
  "problemes_detectes": [
    {{
      "titre": "Titre du problème",
      "description": "Description détaillée avec chiffres si possible",
      "severite": "haute|moyenne|faible",
      "solution": "Solution concrète et actionnable"
    }}
  ],
  "opportunites_strategiques": [
    {{
      "titre": "Titre de l'opportunité",
      "description": "Description et impact estimé",
      "priorite": "haute|moyenne|faible"
    }}
  ],
  "kpis_cles": {{
    "taux_occupation_moyen": "X%",
    "taux_conversion_plateforme": "X%",
    "agence_plus_rentable": "nom",
    "hotel_plus_rentable": "nom"
  }},
  "conclusion_generale": "4-5 phrases de conclusion avec orientation stratégique et recommandations prioritaires",
  "score_plateforme": 75
}}
"""
    try:
        client = Groq(api_key=api_key)
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=3500,
            temperature=0.3,
            response_format={"type": "json_object"},
        )
        raw = response.choices[0].message.content.strip()
        result = json.loads(raw)
        for key, val in fallback.items():
            if key not in result:
                result[key] = val
            elif isinstance(val, dict):
                for subkey, subval in val.items():
                    if subkey not in result[key]:
                        result[key][subkey] = subval
        return result
    except Exception as exc:
        print(f"[report] Groq AI analysis failed: {exc}")
        return fallback


# ══════════════════════════════════════════════════════════════════════
# STYLES
# ══════════════════════════════════════════════════════════════════════
def make_styles():
    base = getSampleStyleSheet()
    def s(name, **kw):
        return ParagraphStyle(name, parent=base['Normal'], **kw)
    return {
        'main_title':   s('mt',  fontSize=26, textColor=C_INDIGO,  leading=32, fontName='Helvetica-Bold'),
        'roman':        s('rm',  fontSize=18, textColor=C_INDIGO,  leading=24, fontName='Helvetica-Bold', spaceBefore=20, spaceAfter=6),
        'section':      s('sec', fontSize=13, textColor=C_INDIGO,  leading=18, fontName='Helvetica-Bold', spaceBefore=14, spaceAfter=4),
        'subsection':   s('sub', fontSize=11, textColor=C_BLACK,   leading=15, fontName='Helvetica-Bold', spaceBefore=10, spaceAfter=3),
        'body':         s('bd',  fontSize=9,  textColor=C_BLACK,   leading=14, spaceAfter=3),
        'alert':        s('al',  fontSize=9,  textColor=C_RED,     leading=14, fontName='Helvetica-BoldOblique', spaceAfter=3),
        'success':      s('sc',  fontSize=9,  textColor=C_GREEN,   leading=14, fontName='Helvetica-Bold', spaceAfter=3),
        'bullet':       s('bul', fontSize=9,  textColor=C_BLACK,   leading=13, leftIndent=14, spaceAfter=2),
        'alert_bullet': s('alb', fontSize=9,  textColor=C_RED,     leading=13, fontName='Helvetica-BoldOblique', leftIndent=14, spaceAfter=2),
        'caption':      s('cap', fontSize=8,  textColor=C_GRAY,    leading=11, alignment=TA_CENTER, spaceAfter=4),
        'kpi_label':    s('kl',  fontSize=8,  textColor=C_GRAY,    leading=11, alignment=TA_CENTER),
        'kpi_value':    s('kv',  fontSize=18, textColor=C_INDIGO,  leading=24, alignment=TA_CENTER, fontName='Helvetica-Bold'),
        'kpi_delta_p':  s('kdp', fontSize=8,  textColor=C_GREEN,   leading=11, alignment=TA_CENTER),
        'kpi_delta_n':  s('kdn', fontSize=8,  textColor=C_ORANGE,  leading=11, alignment=TA_CENTER),
        'footer':       s('ft',  fontSize=8,  textColor=C_GRAY,    leading=10, alignment=TA_CENTER),
        'subtitle':     s('stl', fontSize=10, textColor=C_GRAY,    leading=14),
        'tag_haute':    s('th',  fontSize=8,  textColor=C_RED,     fontName='Helvetica-Bold'),
        'tag_moyenne':  s('tm',  fontSize=8,  textColor=C_AMBER,   fontName='Helvetica-Bold'),
        'tag_faible':   s('tf',  fontSize=8,  textColor=C_GREEN,   fontName='Helvetica-Bold'),
        'tag_prio':     s('tp',  fontSize=8,  textColor=C_INDIGO,  fontName='Helvetica-Bold'),
    }


# ══════════════════════════════════════════════════════════════════════
# HELPERS
# ══════════════════════════════════════════════════════════════════════
def hr(story, color=None, thick=0.5):
    story.append(HRFlowable(width="100%", thickness=thick,
                             color=color or C_INDIGO, spaceAfter=6, spaceBefore=2))

def body(story, text, styles, alert=False, success=False):
    if alert:   story.append(Paragraph(text, styles['alert']))
    elif success: story.append(Paragraph(text, styles['success']))
    else:       story.append(Paragraph(text, styles['body']))

def bullets(story, items, styles, alert=False):
    sty = styles['alert_bullet'] if alert else styles['bullet']
    for item in items:
        story.append(Paragraph(f"-> {item}", sty))

def roman_header(story, number, title, styles):
    story.append(Spacer(1, 10))
    story.append(HRFlowable(width="100%", thickness=2, color=C_INDIGO, spaceAfter=8, spaceBefore=4))
    story.append(Paragraph(f"{number} — {title}", styles['roman']))
    story.append(HRFlowable(width="100%", thickness=0.5, color=C_INDIGO, spaceAfter=10, spaceBefore=2))

def safe_str(val, default='—'):
    if val is None:
        return default
    s = str(val).strip()
    return s if s else default

def safe_float(val, default=0.0):
    try:
        return float(val)
    except (TypeError, ValueError):
        return default

def safe_int(val, default=0):
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


# ══════════════════════════════════════════════════════════════════════
# PERIOD BANNER
# ══════════════════════════════════════════════════════════════════════
def make_period_banner(period: dict, styles):
    """Returns a Paragraph acting as a period info banner."""
    start = period.get("startDate", "")
    end   = period.get("endDate", "")
    is_filtered = bool(start or end)

    if is_filtered:
        text = f"Periode analysee : {start}  au  {end}"
        return Paragraph(f"<b>{text}</b>", styles['success'])
    else:
        return Paragraph("Rapport general — toutes les donnees disponibles", styles['body'])


# ══════════════════════════════════════════════════════════════════════
# KPI TABLE
# ══════════════════════════════════════════════════════════════════════
def make_kpi_table(kpis, styles):
    row_labels, row_values, row_deltas = [], [], []
    for k in kpis:
        row_labels.append(Paragraph(k['label'], styles['kpi_label']))
        row_values.append(Paragraph(k['value'], styles['kpi_value']))
        if k.get('delta'):
            ds = styles['kpi_delta_p'] if k.get('positive', True) else styles['kpi_delta_n']
            row_deltas.append(Paragraph(k['delta'], ds))
        else:
            row_deltas.append(Paragraph('', styles['kpi_label']))
    col_w = CONTENT_W / len(kpis)
    t = Table([row_labels, row_values, row_deltas],
              colWidths=[col_w] * len(kpis), rowHeights=[14, 28, 12])
    t.setStyle(TableStyle([
        ('BACKGROUND',    (0, 0), (-1, -1), C_INDIGO_LT),
        ('BOX',           (0, 0), (-1, -1), 0.5, C_INDIGO),
        ('INNERGRID',     (0, 0), (-1, -1), 0.2, colors.HexColor('#C7D2FE')),
        ('ALIGN',         (0, 0), (-1, -1), 'CENTER'),
        ('VALIGN',        (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING',    (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    return t


# ══════════════════════════════════════════════════════════════════════
# BAR CHART — all months in data, no hardcoded cap
# ══════════════════════════════════════════════════════════════════════
def make_bar_chart(revenue_data, color=None):
    if not revenue_data:
        return Drawing(CONTENT_W, 130)
    values = [safe_float(r.get('net_revenue', 0)) for r in revenue_data]
    if not any(v > 0 for v in values):
        return Drawing(CONTENT_W, 130)
    chart_h = 130
    d = Drawing(CONTENT_W, chart_h)
    bc = VerticalBarChart()
    bc.x, bc.y = 40, 20
    bc.width    = CONTENT_W - 60
    bc.height   = 90
    bc.data     = [values]
    bc.categoryAxis.categoryNames = [safe_str(r.get('label', ''))[:7] for r in revenue_data]
    bc.categoryAxis.labels.fontSize   = 7
    bc.categoryAxis.labels.fillColor  = C_GRAY
    bc.valueAxis.labels.fontSize      = 7
    bc.valueAxis.labels.fillColor     = C_GRAY
    bc.valueAxis.valueMin             = 0
    bc.valueAxis.valueMax             = max(values) * 1.3
    bc.bars[0].fillColor   = color or C_INDIGO
    bc.bars[0].strokeColor = None
    bc.groupSpacing        = 8
    d.add(bc)
    return d


# ══════════════════════════════════════════════════════════════════════
# PIE CHART
# ══════════════════════════════════════════════════════════════════════
def make_pie(items_raw, content_width):
    items = [i for i in (items_raw or [])[:7] if safe_int(i.get('count', 0)) > 0]
    if not items:
        return None
    pie_size  = 100
    legend_x  = pie_size + 20
    legend_w  = 180
    draw_h    = max(pie_size + 10, len(items) * 15 + 10)
    offset_x  = max(0, (content_width - legend_x - legend_w) / 2)

    d = Drawing(content_width, draw_h)
    pie = Pie()
    pie.x, pie.y   = offset_x + 5, draw_h - pie_size - 5
    pie.width = pie.height = pie_size
    pie.data   = [safe_int(i['count']) for i in items]
    pie.labels = [''] * len(items)
    pie.startAngle = 90
    pie.direction  = 'clockwise'
    for i in range(len(items)):
        pie.slices[i].fillColor   = PIE_COLORS[i % len(PIE_COLORS)]
        pie.slices[i].strokeColor = C_WHITE
        pie.slices[i].strokeWidth = 1
    d.add(pie)

    for i, item in enumerate(items):
        y = draw_h - 13 - i * 15
        d.add(Rect(offset_x + legend_x, y, 8, 8,
                   fillColor=PIE_COLORS[i % len(PIE_COLORS)], strokeColor=None))
        pct = item.get('percentage', 0)
        lbl = f"{safe_str(item.get('type', item.get('name', '')))} — {safe_int(item.get('count', 0))} ({pct}%)"
        d.add(String(offset_x + legend_x + 12, y + 1, lbl, fontSize=7.5, fillColor=C_BLACK))
    return d


# ══════════════════════════════════════════════════════════════════════
# OCCUPATION BAR
# ══════════════════════════════════════════════════════════════════════
def make_occ_bar(reserved, total, color=None):
    d = Drawing(CONTENT_W, 28)
    bar_w = CONTENT_W - 90
    rate  = (reserved / total) if total > 0 else 0
    d.add(Rect(30, 8, bar_w, 10, fillColor=C_LIGHTGRAY, strokeColor=None, rx=4))
    if rate > 0:
        d.add(Rect(30, 8, max(bar_w * rate, 4), 10,
                   fillColor=color or C_TEAL, strokeColor=None, rx=4))
    d.add(String(30 + bar_w + 6, 11,
                 f"{round(rate*100)}%  ({reserved}/{total})",
                 fontSize=8, fillColor=C_GRAY))
    return d


# ══════════════════════════════════════════════════════════════════════
# SCORE BADGE
# ══════════════════════════════════════════════════════════════════════
def make_score_badge(score: int):
    d = Drawing(CONTENT_W, 50)
    cx = CONTENT_W / 2
    color = C_GREEN if score >= 70 else (C_AMBER if score >= 50 else C_RED)
    d.add(Rect(cx - 60, 5, 120, 40, fillColor=C_INDIGO_LT,
               strokeColor=C_INDIGO, strokeWidth=0.5, rx=8))
    d.add(String(cx - 38, 22, f"Score Plateforme :", fontSize=9, fillColor=C_GRAY))
    d.add(String(cx + 12, 18, f"{score}/100", fontSize=16,
                 fillColor=color, fontName='Helvetica-Bold'))
    return d


# ══════════════════════════════════════════════════════════════════════
# HOTEL TABLE
# ══════════════════════════════════════════════════════════════════════
def make_hotels_table(hotels, styles):
    rows = [['Hotel', 'Chambres', 'Reservations', 'Approuvees', 'Occupation', 'Revenus nets (TND)']]
    for h in (hotels or [])[:20]:
        rows.append([
            safe_str(h.get('name')),
            safe_str(h.get('totalRooms', 0)),
            safe_str(h.get('totalReservations', 0)),
            safe_str(h.get('approvedCount', 0)),
            f"{safe_int(h.get('occupationRate', 0))}%",
            f"{safe_float(h.get('netRevenue', 0)):,.2f}",
        ])
    if len(rows) == 1:
        rows.append(['Aucun hotel', '—', '—', '—', '—', '—'])
    cw = [CONTENT_W*0.30, CONTENT_W*0.10, CONTENT_W*0.13, CONTENT_W*0.13, CONTENT_W*0.12, CONTENT_W*0.22]
    t = Table(rows, colWidths=cw)
    t.setStyle(TableStyle([
        ('BACKGROUND',    (0, 0), (-1, 0),  C_INDIGO),
        ('TEXTCOLOR',     (0, 0), (-1, 0),  C_WHITE),
        ('FONTNAME',      (0, 0), (-1, 0),  'Helvetica-Bold'),
        ('FONTSIZE',      (0, 0), (-1, -1), 8),
        ('ROWBACKGROUNDS',(0, 1), (-1, -1), [C_WHITE, C_LIGHTGRAY]),
        ('ALIGN',         (1, 0), (-1, -1), 'CENTER'),
        ('ALIGN',         (5, 0), (5, -1),  'RIGHT'),
        ('GRID',          (0, 0), (-1, -1), 0.2, colors.HexColor('#CCCCCC')),
        ('TOPPADDING',    (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING',   (0, 0), (-1, -1), 6),
    ]))
    return t


# ══════════════════════════════════════════════════════════════════════
# AGENCY TABLE
# ══════════════════════════════════════════════════════════════════════
def make_agencies_table(agencies, styles):
    rows = [['Agence', 'Hotels', 'Chambres', 'Res.', 'Approuvees', 'Conv.', 'Rev. net (TND)', 'Rev. plateforme (TND)']]
    for a in (agencies or [])[:20]:
        rows.append([
            safe_str(a.get('name')),
            safe_str(a.get('totalHotels', 0)),
            safe_str(a.get('totalRooms', 0)),
            safe_str(a.get('totalReservations', 0)),
            safe_str(a.get('approvedCount', 0)),
            f"{safe_int(a.get('conversionRate', 0))}%",
            f"{safe_float(a.get('netRevenue', 0)):,.2f}",
            f"{safe_float(a.get('platformRevenue', 0)):,.2f}",
        ])
    if len(rows) == 1:
        rows.append(['Aucune agence', '—', '—', '—', '—', '—', '—', '—'])
    cw = [
        CONTENT_W*0.18, CONTENT_W*0.07, CONTENT_W*0.07,
        CONTENT_W*0.07, CONTENT_W*0.08, CONTENT_W*0.07,
        CONTENT_W*0.23, CONTENT_W*0.23,
    ]
    t = Table(rows, colWidths=cw)
    t.setStyle(TableStyle([
        ('BACKGROUND',    (0, 0), (-1, 0),  C_INDIGO),
        ('TEXTCOLOR',     (0, 0), (-1, 0),  C_WHITE),
        ('FONTNAME',      (0, 0), (-1, 0),  'Helvetica-Bold'),
        ('FONTSIZE',      (0, 0), (-1, -1), 7),
        ('ROWBACKGROUNDS',(0, 1), (-1, -1), [C_WHITE, C_LIGHTGRAY]),
        ('ALIGN',         (1, 0), (-1, -1), 'CENTER'),
        ('ALIGN',         (6, 0), (-1, -1), 'RIGHT'),
        ('GRID',          (0, 0), (-1, -1), 0.2, colors.HexColor('#CCCCCC')),
        ('TOPPADDING',    (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
        ('LEFTPADDING',   (0, 0), (-1, -1), 5),
    ]))
    return t


# ══════════════════════════════════════════════════════════════════════
# MONTHLY REVENUE TABLE
# ══════════════════════════════════════════════════════════════════════
def make_agency_monthly_table(monthly_revenue, styles):
    rows = [['Mois', 'Revenus nets (TND)', 'Evolution']]
    for i, m in enumerate(monthly_revenue or []):
        prev = monthly_revenue[i + 1] if i + 1 < len(monthly_revenue) else None
        prev_rev = safe_float(prev.get('net_revenue', 0)) if prev else 0
        curr_rev = safe_float(m.get('net_revenue', 0))
        if prev and prev_rev > 0:
            pct = round(((curr_rev - prev_rev) / prev_rev) * 100)
            ev = f"{'up' if pct >= 0 else 'dn'} {abs(pct)}%"
        else:
            ev = '—'
        rows.append([safe_str(m.get('label', m.get('month', ''))), f"{curr_rev:,.2f} TND", ev])
    if len(rows) == 1:
        rows.append(['—', '—', '—'])
    cw = [CONTENT_W * 0.40, CONTENT_W * 0.35, CONTENT_W * 0.25]
    t = Table(rows, colWidths=cw)
    t.setStyle(TableStyle([
        ('BACKGROUND',    (0, 0), (-1, 0),  C_INDIGO),
        ('TEXTCOLOR',     (0, 0), (-1, 0),  C_WHITE),
        ('FONTNAME',      (0, 0), (-1, 0),  'Helvetica-Bold'),
        ('FONTSIZE',      (0, 0), (-1, -1), 8),
        ('ROWBACKGROUNDS',(0, 1), (-1, -1), [C_WHITE, C_LIGHTGRAY]),
        ('ALIGN',         (1, 0), (-1, -1), 'RIGHT'),
        ('GRID',          (0, 0), (-1, -1), 0.2, colors.HexColor('#CCCCCC')),
        ('TOPPADDING',    (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING',   (0, 0), (-1, -1), 8),
    ]))
    return t


# ══════════════════════════════════════════════════════════════════════
# PROBLEMS & OPPORTUNITIES
# ══════════════════════════════════════════════════════════════════════
def render_problems(story, problems, styles):
    for prob in (problems or []):
        sev = prob.get('severite', 'faible')
        sev_style = {'haute': styles['alert'], 'moyenne': styles['body'], 'faible': styles['body']}.get(sev, styles['body'])
        sev_tag = {'haute': '[HAUTE]', 'moyenne': '[MOYENNE]', 'faible': '[FAIBLE]'}.get(sev, sev)
        story.append(Paragraph(f"<b>{safe_str(prob.get('titre'))}</b>  {sev_tag}", sev_style))
        story.append(Paragraph(safe_str(prob.get('description')), styles['body']))
        story.append(Paragraph(f"-> <b>Solution :</b> {safe_str(prob.get('solution'))}", styles['body']))
        story.append(Spacer(1, 6))


def render_opportunities(story, opps, styles):
    for opp in (opps or []):
        prio = opp.get('priorite', 'moyenne')
        prio_tag = {'haute': '[HAUTE]', 'moyenne': '[MOYENNE]', 'faible': '[FAIBLE]'}.get(prio, prio)
        story.append(Paragraph(f"<b>{safe_str(opp.get('titre'))}</b>  {prio_tag}", styles['body']))
        story.append(Paragraph(safe_str(opp.get('description')), styles['bullet']))
        story.append(Spacer(1, 4))


# ══════════════════════════════════════════════════════════════════════
# MAIN GENERATOR
# ══════════════════════════════════════════════════════════════════════
def generate_admin_report(data: dict) -> bytes:
    """
    data keys expected:
      - period: { startDate?: "YYYY-MM-DD", endDate?: "YYYY-MM-DD" }
                 Present for a filtered period report; absent/empty for general report.
      - summary: { reservations_last_30_days, pending_reservations, net_revenue_last_30_days,
                   total_agencies, total_hotels, top_room_type }
      - monthly_revenue: [ { month, label, net_revenue } ]  (newest first, ALL months in period)
      - rooms_breakdown: [ { type, count, percentage } ]
      - hotels: [ { id, name, totalRooms, totalReservations, approvedCount, pendingCount,
                    canceledCount, netRevenue, occupationRate, monthlyRevenue } ]
      - agencies: [ { id, name, email, platformFeePercent, totalHotels, totalRooms,
                       totalReservations, approvedCount, pendingCount, canceledCount,
                       conversionRate, netRevenue, platformRevenue, monthlyRevenue } ]
    """
    data = {
        "period":          data.get("period") or {},
        "summary":         data.get("summary") or {},
        "monthly_revenue": data.get("monthly_revenue") or [],
        "rooms_breakdown": data.get("rooms_breakdown") or [],
        "hotels":          data.get("hotels") or [],
        "agencies":        data.get("agencies") or [],
    }

    ai     = get_ai_analysis_admin(data)
    buf    = io.BytesIO()
    styles = make_styles()
    now    = datetime.now()

    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=2*cm, rightMargin=2*cm,
        topMargin=2.5*cm, bottomMargin=2*cm,
        title="Rapport Administrateur Plateforme",
        author="Systeme Plateforme",
    )
    story = []

    period    = data["period"]
    summary   = data["summary"]
    hotels    = data["hotels"]
    agencies  = data["agencies"]
    # ALL months for the period — no slicing/capping here
    rev_list  = data["monthly_revenue"]
    breakdown = data["rooms_breakdown"]

    is_filtered = bool(period.get("startDate") or period.get("endDate"))
    start_str   = period.get("startDate", "")
    end_str     = period.get("endDate", "")
    period_label = f"{start_str} au {end_str}" if is_filtered else ""

    rev_this  = safe_float(rev_list[0].get('net_revenue', 0)) if rev_list else 0
    rev_prev  = safe_float(rev_list[1].get('net_revenue', 0)) if len(rev_list) > 1 else 0
    rev_delta = round(((rev_this - rev_prev) / rev_prev) * 100) if rev_prev else 0

    total_platform_rev = sum(safe_float(a.get('platformRevenue', 0)) for a in agencies)
    total_occ = round(
        sum(safe_float(h.get('occupationRate', 0)) for h in hotels) / max(len(hotels), 1)
    ) if hotels else 0
    total_conv = round(
        sum(safe_float(a.get('conversionRate', 0)) for a in agencies) / max(len(agencies), 1)
    ) if agencies else 0

    # ── COVER PAGE ────────────────────────────────────────────────────
    story.append(Spacer(1, 30))
    story.append(Paragraph("RAPPORT DE DIRECTION", styles['main_title']))

    if is_filtered:
        story.append(Paragraph(f"Plateforme Hoteliere — Periode : {period_label}", styles['subtitle']))
    else:
        story.append(Paragraph("Plateforme Hoteliere — Analyse Complete", styles['subtitle']))

    story.append(Spacer(1, 6))
    story.append(HRFlowable(width="100%", thickness=2, color=C_INDIGO, spaceAfter=10))
    story.append(Paragraph(
        f"Genere le {now.strftime('%d/%m/%Y a %H:%M')}  .  "
        f"{len(hotels)} hotels  .  {len(agencies)} agences partenaires",
        styles['subtitle']
    ))
    story.append(Spacer(1, 10))

    # ── PERIOD BANNER ─────────────────────────────────────────────────
    story.append(make_period_banner(period, styles))
    story.append(Spacer(1, 10))

    # ── SCORE ─────────────────────────────────────────────────────────
    score = safe_int(ai.get('score_plateforme', 50))
    story.append(make_score_badge(score))
    story.append(Spacer(1, 12))

    # ── GLOBAL KPIs ───────────────────────────────────────────────────
    res_label = "Reservations periode" if is_filtered else "Reservations / 30j"
    rev_label = "Rev. periode (TND)" if is_filtered else "Rev. / mois (TND)"

    kpis = [
        {'label': res_label,        'value': safe_str(summary.get('reservations_last_30_days', 0)), 'delta': None},
        {'label': 'En attente',     'value': safe_str(summary.get('pending_reservations', 0)),      'delta': None},
        {'label': 'Hotels',         'value': str(len(hotels)),                                      'delta': None},
        {'label': 'Agences',        'value': str(len(agencies)),                                    'delta': None},
        {'label': 'Occupation moy.','value': f"{total_occ}%",                                       'delta': None},
        {'label': rev_label,
         'value': f"{rev_this:,.0f}",
         'delta': f"{'haut' if rev_delta >= 0 else 'bas'} {abs(rev_delta)}%" if rev_prev else None,
         'positive': rev_delta >= 0},
    ]
    story.append(make_kpi_table(kpis, styles))
    story.append(Spacer(1, 16))

    # ── RESUME EXECUTIF ───────────────────────────────────────────────
    story.append(Paragraph("Resume Executif", styles['section']))
    hr(story)
    story.append(Paragraph(safe_str(ai.get('resume_executif')), styles['body']))
    story.append(Spacer(1, 12))

    # ── Revenue chart — ALL months in the selected period, no cap ──────
    if rev_list:
        chart_title = (
            f"Revenus nets — {period_label}" if is_filtered
            else "Revenus nets mensuels — Vue plateforme"
        )
        story.append(Paragraph(chart_title, styles['subsection']))
        # rev_list is newest-first; reverse so chart reads oldest → newest
        story.append(make_bar_chart(list(reversed(rev_list))))
        story.append(Paragraph("Evolution des revenus nets de la plateforme (TND)", styles['caption']))
        story.append(Spacer(1, 8))

    # ── Room breakdown pie ─────────────────────────────────────────────
    if breakdown:
        story.append(Paragraph("Repartition par type de chambre", styles['subsection']))
        p = make_pie(breakdown, CONTENT_W)
        if p:
            story.append(p)
            story.append(Paragraph("Distribution des reservations approuvees par type", styles['caption']))
        story.append(Spacer(1, 10))

    # ══════════════════════════════════════════════════════════════════
    # I — HOTELS
    # ══════════════════════════════════════════════════════════════════
    story.append(PageBreak())
    roman_header(story, "I", "HOTELS DE LA PLATEFORME", styles)

    if is_filtered:
        story.append(Paragraph(
            f"<b>Donnees filtrees sur la periode : {period_label}</b>",
            styles['success']
        ))
        story.append(Spacer(1, 6))

    ah = ai.get('analyse_hotels', {})
    story.append(Paragraph(safe_str(ah.get('vue_globale')), styles['body']))
    story.append(Spacer(1, 8))

    star  = safe_str(ah.get('hotel_star', ''), '')
    alert_h = safe_str(ah.get('hotel_alerte', ''), '')
    if star and star != 'N/A':
        story.append(Paragraph(f"<b>Meilleur performer :</b> {star}", styles['success']))
    if alert_h and alert_h != 'N/A':
        story.append(Paragraph(f"<b>A surveiller :</b> {alert_h}", styles['alert']))
    story.append(Spacer(1, 6))

    story.append(Paragraph("I.1 — Tableau de synthese des hotels", styles['section']))
    hr(story)
    story.append(make_hotels_table(hotels, styles))
    story.append(Spacer(1, 12))

    story.append(Paragraph("I.2 — Taux d'occupation moyen", styles['section']))
    hr(story)
    total_rooms_all = sum(safe_int(h.get('totalRooms', 0)) for h in hotels)
    reserved_all    = sum(round(safe_float(h.get('occupationRate', 0)) / 100 * safe_int(h.get('totalRooms', 0))) for h in hotels)
    story.append(make_occ_bar(reserved_all, total_rooms_all, color=C_TEAL))
    story.append(Paragraph(
        f"Occupation globale : {total_occ}%  —  {reserved_all} chambres occupees / {total_rooms_all} total",
        styles['caption']
    ))
    story.append(Spacer(1, 10))

    story.append(Paragraph("I.3 — Revenus par hotel (top 5, tous les mois de la periode)", styles['section']))
    hr(story)
    top5_hotels = sorted(hotels, key=lambda h: safe_float(h.get('netRevenue', 0)), reverse=True)[:5]
    for hotel in top5_hotels:
        monthly = hotel.get('monthlyRevenue') or []
        if not monthly:
            continue
        story.append(Paragraph(
            f"<b>{safe_str(hotel.get('name'))}</b>  —  "
            f"Revenus nets : {safe_float(hotel.get('netRevenue', 0)):,.2f} TND  .  "
            f"Occupation : {safe_int(hotel.get('occupationRate', 0))}%",
            styles['subsection']
        ))
        story.append(make_agency_monthly_table(monthly, styles))
        story.append(Spacer(1, 8))

    story.append(Paragraph("I.4 — Analyse et Recommandations Hotels", styles['section']))
    hr(story)
    if ah.get('points_forts'):
        story.append(Paragraph("<b>Points forts :</b>", styles['body']))
        bullets(story, ah['points_forts'], styles)
    if ah.get('points_faibles'):
        story.append(Spacer(1, 4))
        story.append(Paragraph("<b>Points d'amelioration :</b>", styles['body']))
        bullets(story, ah['points_faibles'], styles, alert=True)
    if ah.get('recommandations'):
        story.append(Spacer(1, 6))
        story.append(Paragraph("<b>Recommandations :</b>", styles['body']))
        bullets(story, ah['recommandations'], styles)
    story.append(Spacer(1, 8))
    story.append(Paragraph(safe_str(ah.get('conclusion_hotels')), styles['body']))

    # ══════════════════════════════════════════════════════════════════
    # II — AGENCES
    # ══════════════════════════════════════════════════════════════════
    story.append(PageBreak())
    roman_header(story, "II", "AGENCES PARTENAIRES", styles)

    if is_filtered:
        story.append(Paragraph(
            f"<b>Donnees filtrees sur la periode : {period_label}</b>",
            styles['success']
        ))
        story.append(Spacer(1, 6))

    aa = ai.get('analyse_agences', {})
    story.append(Paragraph(safe_str(aa.get('vue_globale')), styles['body']))
    story.append(Spacer(1, 8))

    a_star  = safe_str(aa.get('agence_star', ''), '')
    a_alert = safe_str(aa.get('agence_alerte', ''), '')
    if a_star and a_star != 'N/A':
        story.append(Paragraph(f"<b>Meilleure agence :</b> {a_star}", styles['success']))
    if a_alert and a_alert != 'N/A':
        story.append(Paragraph(f"<b>Agence a surveiller :</b> {a_alert}", styles['alert']))
    story.append(Spacer(1, 6))

    story.append(Paragraph("II.1 — Tableau de synthese des agences", styles['section']))
    hr(story)
    story.append(make_agencies_table(agencies, styles))
    story.append(Spacer(1, 10))

    story.append(Paragraph(
        f"Revenue total genere pour la plateforme : <b>{total_platform_rev:,.2f} TND</b>  .  "
        f"Taux de conversion moyen : <b>{total_conv}%</b>",
        styles['body']
    ))
    story.append(Spacer(1, 12))

    story.append(Paragraph("II.2 — Detail par agence (tous les mois de la periode)", styles['section']))
    hr(story)
    for agency in (agencies or [])[:10]:
        monthly = agency.get('monthlyRevenue') or []
        story.append(Paragraph(
            f"<b>{safe_str(agency.get('name'))}</b>  .  "
            f"{safe_int(agency.get('totalHotels', 0))} hotels  .  "
            f"{safe_int(agency.get('totalRooms', 0))} chambres  .  "
            f"Commission plateforme : {safe_int(agency.get('platformFeePercent', 0))}%  .  "
            f"Rev. plateforme : {safe_float(agency.get('platformRevenue', 0)):,.2f} TND  .  "
            f"Conv. : {safe_int(agency.get('conversionRate', 0))}%",
            styles['subsection']
        ))
        if monthly:
            story.append(make_agency_monthly_table(monthly, styles))
        total_res = max(safe_int(agency.get('totalReservations', 0)), 1)
        approved  = safe_int(agency.get('approvedCount', 0))
        pending   = safe_int(agency.get('pendingCount', 0))
        canceled  = safe_int(agency.get('canceledCount', 0))
        res_rows = [
            ['Statut', 'Nb', '%'],
            ['Approuvees', str(approved),  f"{round(approved/total_res*100)}%"],
            ['En attente', str(pending),   f"{round(pending/total_res*100)}%"],
            ['Annulees',   str(canceled),  f"{round(canceled/total_res*100)}%"],
        ]
        rt = Table(res_rows, colWidths=[CONTENT_W*0.5, CONTENT_W*0.25, CONTENT_W*0.25])
        rt.setStyle(TableStyle([
            ('BACKGROUND',    (0, 0), (-1, 0),  C_INDIGO),
            ('TEXTCOLOR',     (0, 0), (-1, 0),  C_WHITE),
            ('FONTNAME',      (0, 0), (-1, 0),  'Helvetica-Bold'),
            ('FONTSIZE',      (0, 0), (-1, -1), 8),
            ('ROWBACKGROUNDS',(0, 1), (-1, -1), [C_WHITE, C_LIGHTGRAY]),
            ('ALIGN',         (1, 0), (-1, -1), 'CENTER'),
            ('GRID',          (0, 0), (-1, -1), 0.2, colors.HexColor('#CCCCCC')),
            ('TOPPADDING',    (0, 0), (-1, -1), 3),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
            ('LEFTPADDING',   (0, 0), (-1, -1), 8),
        ]))
        story.append(rt)
        story.append(Spacer(1, 12))

    story.append(Paragraph("II.3 — Analyse et Recommandations Agences", styles['section']))
    hr(story)
    story.append(Paragraph(safe_str(aa.get('analyse_conversion')), styles['body']))
    story.append(Spacer(1, 6))
    if aa.get('points_forts'):
        story.append(Paragraph("<b>Points forts :</b>", styles['body']))
        bullets(story, aa['points_forts'], styles)
    if aa.get('points_faibles'):
        story.append(Spacer(1, 4))
        story.append(Paragraph("<b>Points d'amelioration :</b>", styles['body']))
        bullets(story, aa['points_faibles'], styles, alert=True)
    if aa.get('recommandations'):
        story.append(Spacer(1, 6))
        story.append(Paragraph("<b>Recommandations :</b>", styles['body']))
        bullets(story, aa['recommandations'], styles)
    story.append(Spacer(1, 8))
    story.append(Paragraph(safe_str(aa.get('conclusion_agences')), styles['body']))

    # ── PROBLEMES ─────────────────────────────────────────────────────
    problems = ai.get('problemes_detectes') or []
    if problems:
        story.append(PageBreak())
        story.append(Paragraph("Problemes Detectes", styles['section']))
        hr(story, color=C_RED)
        render_problems(story, problems, styles)
        story.append(Spacer(1, 12))

    # ── OPPORTUNITES ──────────────────────────────────────────────────
    opps = ai.get('opportunites_strategiques') or []
    if opps:
        story.append(Paragraph("Opportunites Strategiques", styles['section']))
        hr(story, color=C_GREEN)
        render_opportunities(story, opps, styles)
        story.append(Spacer(1, 12))

    # ── CONCLUSION ────────────────────────────────────────────────────
    story.append(Paragraph("Conclusion Generale", styles['section']))
    hr(story)
    story.append(Paragraph(safe_str(ai.get('conclusion_generale')), styles['body']))
    story.append(Spacer(1, 16))

    kpis_ai = ai.get('kpis_cles') or {}
    if kpis_ai:
        kpi_rows = [
            ["Taux d'occupation moyen",       safe_str(kpis_ai.get('taux_occupation_moyen'))],
            ['Taux de conversion plateforme', safe_str(kpis_ai.get('taux_conversion_plateforme'))],
            ['Agence la plus rentable',       safe_str(kpis_ai.get('agence_plus_rentable'))],
            ['Hotel le plus rentable',        safe_str(kpis_ai.get('hotel_plus_rentable'))],
        ]
        kt = Table(kpi_rows, colWidths=[CONTENT_W*0.55, CONTENT_W*0.45])
        kt.setStyle(TableStyle([
            ('BACKGROUND',    (0, 0), (0, -1), C_INDIGO_LT),
            ('FONTNAME',      (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTSIZE',      (0, 0), (-1, -1), 9),
            ('GRID',          (0, 0), (-1, -1), 0.2, colors.HexColor('#CCCCCC')),
            ('TOPPADDING',    (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ('LEFTPADDING',   (0, 0), (-1, -1), 10),
        ]))
        story.append(kt)
        story.append(Spacer(1, 16))

    # ── FOOTER ────────────────────────────────────────────────────────
    story.append(HRFlowable(width="100%", thickness=0.4, color=C_GRAY, spaceAfter=6))
    footer_period = f" . Periode : {period_label}" if is_filtered else ""
    story.append(Paragraph(
        f"Rapport genere par le systeme de la plateforme — {now.strftime('%d/%m/%Y a %H:%M')}"
        f"{footer_period}  .  Confidentiel — usage interne uniquement",
        styles['footer']
    ))

    doc.build(story)
    return buf.getvalue()