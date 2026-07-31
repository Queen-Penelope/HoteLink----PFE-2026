from groq import Groq
import os, json, io
from datetime import datetime
from dotenv import load_dotenv
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
)
from reportlab.graphics.shapes import Drawing, Rect, String
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.charts.piecharts import Pie
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

load_dotenv()

W, H = A4

C_RED       = colors.HexColor('#8C0327')
C_BLACK     = colors.HexColor('#1A1A1A')
C_GRAY      = colors.HexColor('#6B6B6B')
C_LIGHTGRAY = colors.HexColor('#F0F0F0')
C_WHITE     = colors.white
C_GREEN     = colors.HexColor('#2E7D32')
C_ORANGE    = colors.HexColor('#E65100')
C_GREEN_LT  = colors.HexColor('#F0FDF4')

PIE_COLORS = [
    colors.HexColor('#8C0327'), colors.HexColor('#D85251'),
    colors.HexColor('#D2691E'), colors.HexColor('#A0522D'),
    colors.HexColor('#C49A6C'), colors.HexColor('#6B3A2A'),
    colors.HexColor('#E8A87C'),
]


# ══════════════════════════════════════════════════════════════════════
# AI ANALYSIS — with fallback on failure
# ══════════════════════════════════════════════════════════════════════
def get_ai_analysis(data: dict) -> dict:
    fallback = {
        "resume_executif": "Analyse non disponible — données insuffisantes ou erreur de connexion.",
        "performance_revenus": {
            "analyse": "Analyse indisponible.",
            "points_forts": [],
            "points_faibles": [],
        },
        "performance_reservations": {
            "analyse": "Analyse indisponible.",
            "taux_conversion": "Analyse indisponible.",
            "recommandations": [],
        },
        "analyse_hotels": {
            "analyse": "Analyse indisponible.",
            "hotel_star": "N/A",
            "hotel_attention": "N/A",
            "recommandations": [],
        },
        "problemes_detectes": [],
        "opportunites": [],
        "conclusion": "Rapport généré sans analyse IA — veuillez vérifier la configuration GROQ_API_KEY.",
        "score_global": 50,
    }

    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        print("[report] GROQ_API_KEY not set — skipping AI analysis")
        return fallback

    period_from = data.get("periodFrom", "")
    period_to   = data.get("periodTo", "")
    is_filtered = bool(period_from or period_to)

    if is_filtered:
        period_str = f"Période analysée : du {period_from} au {period_to}. Toutes les stats concernent UNIQUEMENT cette période."
    else:
        period_str = "Période : toutes les données disponibles depuis le début du contrat (rapport général)."

    try:
        client = Groq(api_key=api_key)
        prompt = f"""
Tu es un analyste BI specialise dans l'hotellerie. Genere une analyse detaillee en francais pour une agence hoteliere.
Utilise toujours TND comme unite monetaire dans tes analyses.
{period_str}

Donnees de l'agence :
{json.dumps(data, ensure_ascii=False, indent=2)}

Reponds UNIQUEMENT en JSON valide avec cette structure exacte :
{{
  "resume_executif": "3-4 phrases resumant la situation globale sur la periode analysee",
  "performance_revenus": {{
    "analyse": "analyse detaillee des revenus en TND (4-5 phrases)",
    "points_forts": ["point 1", "point 2", "point 3"],
    "points_faibles": ["point 1", "point 2"]
  }},
  "performance_reservations": {{
    "analyse": "analyse des reservations sur la periode (4-5 phrases)",
    "taux_conversion": "commentaire sur le taux pending/approved",
    "recommandations": ["rec 1", "rec 2", "rec 3"]
  }},
  "analyse_hotels": {{
    "analyse": "analyse de la performance par hotel (3-4 phrases)",
    "hotel_star": "nom du meilleur hotel ou N/A",
    "hotel_attention": "hotel necessitant attention ou N/A",
    "recommandations": ["rec 1", "rec 2"]
  }},
  "problemes_detectes": [
    {{
      "titre": "Titre du probleme",
      "description": "Description detaillee",
      "severite": "haute|moyenne|faible",
      "solution": "Solution proposee ou Contactez l administration de la plateforme pour un rendez-vous"
    }}
  ],
  "opportunites": ["opportunite 1", "opportunite 2", "opportunite 3"],
  "conclusion": "Conclusion generale de 3-4 phrases avec orientation strategique",
  "score_global": 75
}}
"""
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=2500,
            temperature=0.3,
            response_format={"type": "json_object"},
        )
        result = json.loads(response.choices[0].message.content.strip())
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


# ── styles ─────────────────────────────────────────────────────────────
def make_styles():
    base = getSampleStyleSheet()
    def s(name, **kw):
        return ParagraphStyle(name, parent=base['Normal'], **kw)
    return {
        'title':        s('ti',  fontSize=22, textColor=C_RED,   leading=28, fontName='Helvetica-Bold'),
        'subtitle':     s('sub', fontSize=10, textColor=C_GRAY,  leading=14, fontName='Helvetica'),
        'period_badge': s('pb',  fontSize=10, textColor=C_GREEN, leading=14, fontName='Helvetica-Bold'),
        'section':      s('sec', fontSize=13, textColor=C_RED,   leading=18, fontName='Helvetica-Bold', spaceBefore=14, spaceAfter=4),
        'body':         s('bd',  fontSize=9,  textColor=C_BLACK, leading=14, spaceAfter=3),
        'alert':        s('al',  fontSize=9,  textColor=C_RED,   leading=14, fontName='Helvetica-BoldOblique', spaceAfter=3),
        'bullet':       s('bul', fontSize=9,  textColor=C_BLACK, leading=13, leftIndent=12, spaceAfter=2),
        'alert_bullet': s('alb', fontSize=9,  textColor=C_RED,   leading=13, fontName='Helvetica-BoldOblique', leftIndent=12, spaceAfter=2),
        'caption':      s('cap', fontSize=8,  textColor=C_GRAY,  leading=11, alignment=TA_CENTER, spaceAfter=4),
        'kpi_label':    s('kl',  fontSize=8,  textColor=C_GRAY,  leading=11, alignment=TA_CENTER),
        'kpi_value':    s('kv',  fontSize=20, textColor=C_RED,   leading=26, alignment=TA_CENTER, fontName='Helvetica-Bold'),
        'kpi_delta_p':  s('kdp', fontSize=8,  textColor=C_GREEN, leading=11, alignment=TA_CENTER),
        'kpi_delta_n':  s('kdn', fontSize=8,  textColor=C_ORANGE,leading=11, alignment=TA_CENTER),
        'footer':       s('ft',  fontSize=8,  textColor=C_GRAY,  leading=10, alignment=TA_CENTER),
        'pie_legend':   s('pl',  fontSize=8,  textColor=C_BLACK, leading=12, leftIndent=6, spaceAfter=2),
    }


# ── helpers ────────────────────────────────────────────────────────────
def section_hr(story):
    story.append(HRFlowable(width="100%", thickness=0.4, color=C_RED,
                             spaceAfter=5, spaceBefore=2))

def body_line(story, text, styles, alert=False):
    story.append(Paragraph(text, styles['alert'] if alert else styles['body']))

def bullet_list(story, items, styles, alert=False):
    style = styles['alert_bullet'] if alert else styles['bullet']
    for item in items:
        story.append(Paragraph(f"- {item}", style))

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


# ── KPI table ──────────────────────────────────────────────────────────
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
    col_w = (W - 4*cm) / len(kpis)
    t = Table([row_labels, row_values, row_deltas],
              colWidths=[col_w]*len(kpis), rowHeights=[14, 30, 12])
    t.setStyle(TableStyle([
        ('BACKGROUND',    (0,0), (-1,-1), C_LIGHTGRAY),
        ('BOX',           (0,0), (-1,-1), 0.4, C_RED),
        ('INNERGRID',     (0,0), (-1,-1), 0.2, colors.HexColor('#CCCCCC')),
        ('ALIGN',         (0,0), (-1,-1), 'CENTER'),
        ('VALIGN',        (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING',    (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    return t


# ── bar chart ──────────────────────────────────────────────────────────
def make_bar_chart(revenue_data):
    d = Drawing(W - 4*cm, 140)
    if not revenue_data:
        return d
    values = [safe_float(r.get('net_revenue', 0)) for r in revenue_data]
    if not any(v > 0 for v in values):
        return d
    bc = VerticalBarChart()
    bc.x = 40; bc.y = 20
    bc.width  = W - 4*cm - 60
    bc.height = 100
    bc.data   = [values]
    bc.categoryAxis.categoryNames = [safe_str(r.get('label', ''))[:7] for r in revenue_data]
    bc.categoryAxis.labels.fontSize  = 8
    bc.categoryAxis.labels.fillColor = C_GRAY
    bc.valueAxis.labels.fontSize     = 8
    bc.valueAxis.labels.fillColor    = C_GRAY
    bc.valueAxis.valueMin            = 0
    bc.valueAxis.valueMax            = max(values) * 1.25
    bc.bars[0].fillColor   = C_RED
    bc.bars[0].strokeColor = None
    bc.groupSpacing = 10
    d.add(bc)
    return d


# ── pie chart ──────────────────────────────────────────────────────────
def make_pie_standalone(breakdown, content_width):
    items = [item for item in (breakdown or [])[:7] if safe_int(item.get('count', 0)) > 0]
    if not items:
        return None
    pie_size = 120
    legend_x = pie_size + 20
    legend_w = 180
    total_w  = legend_x + legend_w
    draw_h   = max(pie_size + 10, len(items) * 16 + 10)
    offset_x = max(0, (content_width - total_w) / 2)

    d = Drawing(content_width, draw_h)
    pie = Pie()
    pie.x = offset_x + 5
    pie.y = draw_h - pie_size - 5
    pie.width = pie.height = pie_size
    pie.data   = [safe_int(item['count']) for item in items]
    pie.labels = [''] * len(items)
    pie.startAngle = 90
    pie.direction  = 'clockwise'
    for i in range(len(items)):
        pie.slices[i].fillColor   = PIE_COLORS[i % len(PIE_COLORS)]
        pie.slices[i].strokeColor = C_WHITE
        pie.slices[i].strokeWidth = 1
    d.add(pie)

    for i, item in enumerate(items):
        y_pos = draw_h - 14 - i * 16
        d.add(Rect(offset_x + legend_x, y_pos, 9, 9,
                   fillColor=PIE_COLORS[i % len(PIE_COLORS)], strokeColor=None))
        label = f"{safe_str(item.get('type', ''))} — {safe_int(item.get('count', 0))} ({item.get('percentage', 0)}%)"
        d.add(String(offset_x + legend_x + 14, y_pos + 1,
                     label, fontSize=8, fillColor=C_BLACK))
    return d


# ── occupation bar ─────────────────────────────────────────────────────
def make_occupation_bar(reserved, total):
    d = Drawing(W - 4*cm, 30)
    bar_w = W - 4*cm - 100
    rate  = (reserved / total) if total > 0 else 0
    d.add(Rect(30, 8, bar_w, 10, fillColor=C_LIGHTGRAY, strokeColor=None, rx=5))
    if rate > 0:
        d.add(Rect(30, 8, max(bar_w * rate, 6), 10, fillColor=C_RED, strokeColor=None, rx=5))
    d.add(String(30 + bar_w + 6, 11,
                 f"{round(rate*100)}%  ({reserved} / {total})",
                 fontSize=8, fillColor=C_GRAY))
    return d


# ══════════════════════════════════════════════════════════════════════
# MAIN GENERATOR
# ══════════════════════════════════════════════════════════════════════
def generate_agency_report(data: dict) -> bytes:
    ai     = get_ai_analysis(data)
    buf    = io.BytesIO()
    styles = make_styles()
    now    = datetime.now()

    content_width = W - 4*cm

    # ── Period info ───────────────────────────────────────────────────
    period_from  = data.get("periodFrom", "")
    period_to    = data.get("periodTo", "")
    is_filtered  = bool(period_from or period_to)
    period_label = f"{period_from} au {period_to}" if is_filtered else ""

    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=2*cm, rightMargin=2*cm,
        topMargin=2.5*cm, bottomMargin=2*cm,
        title=f"Rapport - {data.get('agencyName', '')}",
        author="Systeme de la Plateforme"
    )
    story = []

    # ── Title block ───────────────────────────────────────────────────
    story.append(Paragraph("Rapport d'Analyse", styles['title']))
    story.append(Paragraph(safe_str(data.get('agencyName', 'Agence')), styles['body']))
    story.append(Spacer(1, 4))

    if is_filtered:
        story.append(Paragraph(
            f"Periode analysee : du {period_from} au {period_to}",
            styles['period_badge']
        ))
    else:
        story.append(Paragraph(
            f"Rapport general — toutes les donnees depuis le debut du contrat jusqu'au {now.strftime('%d/%m/%Y')}",
            styles['subtitle']
        ))

    story.append(Spacer(1, 4))
    story.append(HRFlowable(width="100%", thickness=1, color=C_RED, spaceAfter=10))

    # ── KPIs ──────────────────────────────────────────────────────────
    summary      = data.get('summary', {})
    revenue_list = data.get('revenue', [])
    rev_this     = safe_float(revenue_list[0].get('net_revenue', 0)) if revenue_list else 0
    rev_prev     = safe_float(revenue_list[1].get('net_revenue', 0)) if len(revenue_list) > 1 else 0
    rev_delta    = round(((rev_this - rev_prev) / rev_prev) * 100) if rev_prev else 0
    occ          = data.get('rooms', {})
    occ_rate     = round((safe_int(occ.get('reserved', 0)) / max(safe_int(occ.get('total', 1)), 1)) * 100)

    res_label = "Reservations periode" if is_filtered else "Reservations / mois"
    rev_label = "Revenus periode (TND)" if is_filtered else "Revenus (TND)/mois"

    kpis = [
        {'label': 'Hotels',       'value': safe_str(summary.get('total_hotels', 0)),      'delta': None},
        {'label': 'Chambres',     'value': safe_str(summary.get('total_rooms', 0)),        'delta': None},
        {'label': res_label,      'value': safe_str(summary.get('total_reservations', 0)), 'delta': None},
        {'label': 'Occupation',   'value': f"{occ_rate}%",                                 'delta': None},
        {'label': rev_label,
         'value': f"{rev_this:,.0f}",
         'delta': f"{'haut' if rev_delta >= 0 else 'bas'} {abs(rev_delta)}%" if rev_prev else None,
         'positive': rev_delta >= 0},
    ]
    story.append(make_kpi_table(kpis, styles))
    story.append(Spacer(1, 16))

    # ── 1. Resume ─────────────────────────────────────────────────────
    story.append(Paragraph("1. Resume Executif", styles['section']))
    section_hr(story)
    story.append(Paragraph(safe_str(ai.get('resume_executif')), styles['body']))
    story.append(Spacer(1, 12))

    # ── 2. Revenus ────────────────────────────────────────────────────
    story.append(Paragraph("2. Revenus", styles['section']))
    section_hr(story)
    if is_filtered:
        story.append(Paragraph(f"<b>Periode : {period_label}</b>", styles['body']))
        story.append(Spacer(1, 4))
    story.append(Paragraph(safe_str(ai['performance_revenus']['analyse']), styles['body']))
    story.append(Spacer(1, 6))

    if revenue_list:
        story.append(make_bar_chart(list(reversed(revenue_list))))
        chart_caption = (
            f"Evolution des revenus nets — {period_label}"
            if is_filtered else
            "Evolution des revenus nets mensuels (TND)"
        )
        story.append(Paragraph(chart_caption, styles['caption']))

    rev_rows = [['Mois', 'Revenus nets (TND)', 'Evolution']]
    for i, m in enumerate(revenue_list):
        prev = revenue_list[i+1] if i+1 < len(revenue_list) else None
        if prev and safe_float(prev.get('net_revenue', 0)) > 0:
            pct = round(((safe_float(m['net_revenue']) - safe_float(prev['net_revenue'])) / safe_float(prev['net_revenue'])) * 100)
            ev  = f"{'haut' if pct >= 0 else 'bas'} {abs(pct)}%"
        else:
            ev = '—'
        rev_rows.append([
            safe_str(m.get('label', m.get('month', ''))),
            f"{safe_float(m.get('net_revenue', 0)):,.2f} TND",
            ev
        ])

    if len(rev_rows) == 1:
        rev_rows.append(['—', '—', '—'])

    rt = Table(rev_rows, colWidths=[content_width*0.40, content_width*0.35, content_width*0.25])
    rt.setStyle(TableStyle([
        ('BACKGROUND',    (0,0),  (-1,0),  C_RED),
        ('TEXTCOLOR',     (0,0),  (-1,0),  C_WHITE),
        ('FONTNAME',      (0,0),  (-1,0),  'Helvetica-Bold'),
        ('FONTSIZE',      (0,0),  (-1,-1), 9),
        ('ROWBACKGROUNDS',(0,1),  (-1,-1), [C_WHITE, C_LIGHTGRAY]),
        ('ALIGN',         (1,0),  (-1,-1), 'RIGHT'),
        ('GRID',          (0,0),  (-1,-1), 0.2, colors.HexColor('#CCCCCC')),
        ('TOPPADDING',    (0,0),  (-1,-1), 4),
        ('BOTTOMPADDING', (0,0),  (-1,-1), 4),
        ('LEFTPADDING',   (0,0),  (-1,-1), 8),
    ]))
    story.append(rt)

    pf = ai['performance_revenus']
    if pf.get('points_forts'):
        story.append(Spacer(1, 8))
        bullet_list(story, pf['points_forts'], styles)
    if pf.get('points_faibles'):
        story.append(Spacer(1, 4))
        bullet_list(story, pf['points_faibles'], styles, alert=True)
    story.append(Spacer(1, 14))

    # ── 3. Reservations ───────────────────────────────────────────────
    story.append(Paragraph("3. Reservations", styles['section']))
    section_hr(story)
    if is_filtered:
        story.append(Paragraph(f"<b>Periode : {period_label}</b>", styles['body']))
        story.append(Spacer(1, 4))
    res = data.get('reservations', {})
    story.append(Paragraph(safe_str(ai['performance_reservations']['analyse']), styles['body']))
    story.append(Spacer(1, 8))

    total_res = max(safe_int(res.get('total', 1)), 1)
    res_rows = [
        ['Statut', 'Nombre', '%'],
        ['En attente', str(safe_int(res.get('pending', 0))),  f"{round(safe_int(res.get('pending',0))/total_res*100)}%"],
        ['Approuvees', str(safe_int(res.get('approved', 0))), f"{round(safe_int(res.get('approved',0))/total_res*100)}%"],
        ['Annulees',   str(safe_int(res.get('canceled', 0))), f"{round(safe_int(res.get('canceled',0))/total_res*100)}%"],
        ['Total',      str(safe_int(res.get('total', 0))),    '100%'],
    ]
    st = Table(res_rows, colWidths=[content_width*0.50, content_width*0.25, content_width*0.25])
    st.setStyle(TableStyle([
        ('BACKGROUND',    (0,0),  (-1,0),  C_RED),
        ('TEXTCOLOR',     (0,0),  (-1,0),  C_WHITE),
        ('FONTNAME',      (0,0),  (-1,0),  'Helvetica-Bold'),
        ('BACKGROUND',    (0,-1), (-1,-1), C_LIGHTGRAY),
        ('FONTNAME',      (0,-1), (-1,-1), 'Helvetica-Bold'),
        ('FONTSIZE',      (0,0),  (-1,-1), 9),
        ('ROWBACKGROUNDS',(0,1),  (-1,-2), [C_WHITE, colors.HexColor('#FAF0F2')]),
        ('GRID',          (0,0),  (-1,-1), 0.2, colors.HexColor('#CCCCCC')),
        ('ALIGN',         (1,0),  (-1,-1), 'CENTER'),
        ('TOPPADDING',    (0,0),  (-1,-1), 5),
        ('BOTTOMPADDING', (0,0),  (-1,-1), 5),
        ('LEFTPADDING',   (0,0),  (-1,-1), 10),
    ]))
    story.append(st)

    breakdown = res.get('room_type_breakdown', [])
    if breakdown:
        story.append(Spacer(1, 12))
        pie_drawing = make_pie_standalone(breakdown, content_width)
        if pie_drawing:
            story.append(pie_drawing)
            story.append(Paragraph(
                "Repartition des reservations approuvees par type de chambre",
                styles['caption']
            ))

    story.append(Spacer(1, 8))
    pr  = ai['performance_reservations']
    conv = safe_str(pr.get('taux_conversion', ''))
    is_alert = any(w in conv.lower() for w in ['faible','probleme','attention','insuffisant','bas'])
    body_line(story, conv, styles, alert=is_alert)
    if pr.get('recommandations'):
        story.append(Spacer(1, 4))
        bullet_list(story, pr['recommandations'], styles)
    story.append(Spacer(1, 14))

    # ── 4. Occupation ─────────────────────────────────────────────────
    story.append(Paragraph("4. Taux d'Occupation", styles['section']))
    section_hr(story)
    rooms_d = data.get('rooms', {})
    total_r = safe_int(rooms_d.get('total', 0))
    res_r   = safe_int(rooms_d.get('reserved', 0))
    avail_r = safe_int(rooms_d.get('available', 0))
    story.append(Paragraph(
        f"{total_r} chambres au total  —  <b>{res_r} reservees</b>  —  {avail_r} disponibles",
        styles['body']
    ))
    story.append(Spacer(1, 6))
    story.append(make_occupation_bar(res_r, total_r))
    story.append(Paragraph("Taux d'occupation actuel", styles['caption']))
    story.append(Spacer(1, 14))

    # ── 5. Hotels ─────────────────────────────────────────────────────
    story.append(Paragraph("5. Hotels", styles['section']))
    section_hr(story)
    ah = ai['analyse_hotels']
    story.append(Paragraph(safe_str(ah['analyse']), styles['body']))

    if ah.get('hotel_star') and ah['hotel_star'] != 'N/A':
        story.append(Paragraph(f"Meilleur performer : <b>{ah['hotel_star']}</b>", styles['body']))
    if ah.get('hotel_attention') and ah['hotel_attention'] != 'N/A':
        story.append(Paragraph(f"<b><i>A surveiller : {ah['hotel_attention']}</i></b>", styles['alert']))

    hotels_list = data.get('hotels', [])
    if hotels_list:
        story.append(Spacer(1, 6))
        h_rows = [['Hotel', 'Ajoute le']]
        for h in hotels_list[:10]:
            date_str = ''
            if h.get('created_at'):
                try:
                    date_str = datetime.fromisoformat(str(h['created_at'])[:10]).strftime('%d/%m/%Y')
                except:
                    date_str = str(h.get('created_at', ''))[:10]
            h_rows.append([safe_str(h.get('name', '')), date_str])
        ht = Table(h_rows, colWidths=[content_width*0.65, content_width*0.35])
        ht.setStyle(TableStyle([
            ('BACKGROUND',    (0,0), (-1,0),  C_RED),
            ('TEXTCOLOR',     (0,0), (-1,0),  C_WHITE),
            ('FONTNAME',      (0,0), (-1,0),  'Helvetica-Bold'),
            ('ROWBACKGROUNDS',(0,1), (-1,-1), [C_WHITE, C_LIGHTGRAY]),
            ('FONTSIZE',      (0,0), (-1,-1), 9),
            ('GRID',          (0,0), (-1,-1), 0.2, colors.HexColor('#CCCCCC')),
            ('TOPPADDING',    (0,0), (-1,-1), 4),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ('LEFTPADDING',   (0,0), (-1,-1), 8),
        ]))
        story.append(ht)

    if ah.get('recommandations'):
        story.append(Spacer(1, 6))
        bullet_list(story, ah['recommandations'], styles)
    story.append(Spacer(1, 14))

    # ── 6. Problemes ──────────────────────────────────────────────────
    problems = ai.get('problemes_detectes', [])
    if problems:
        story.append(Paragraph("6. Problemes et Solutions", styles['section']))
        section_hr(story)
        for prob in problems:
            sev      = prob.get('severite', 'faible')
            is_high  = sev == 'haute'
            story.append(Paragraph(
                f"<b><i>{safe_str(prob.get('titre'))}</i></b>" if is_high
                else f"<b>{safe_str(prob.get('titre'))}</b>",
                styles['alert'] if is_high else styles['body']
            ))
            story.append(Paragraph(safe_str(prob.get('description')), styles['body']))
            sol = safe_str(prob.get('solution'))
            needs_contact = 'plateforme' in sol.lower() or 'administration' in sol.lower()
            story.append(Paragraph(
                f"<b><i>{sol}</i></b>" if needs_contact else f"<b>Solution :</b> {sol}",
                styles['alert'] if needs_contact else styles['body']
            ))
            story.append(Spacer(1, 6))
        story.append(Spacer(1, 8))

    # ── 7. Opportunites ───────────────────────────────────────────────
    opps = ai.get('opportunites', [])
    if opps:
        story.append(Paragraph("7. Opportunites", styles['section']))
        section_hr(story)
        bullet_list(story, opps, styles)
        story.append(Spacer(1, 14))

    # ── 8. Conclusion ─────────────────────────────────────────────────
    story.append(Paragraph("8. Conclusion", styles['section']))
    section_hr(story)
    story.append(Paragraph(safe_str(ai.get('conclusion')), styles['body']))
    story.append(Spacer(1, 16))

    # ── Footer ────────────────────────────────────────────────────────
    story.append(HRFlowable(width="100%", thickness=0.4, color=C_GRAY, spaceAfter=6))
    footer_period = f" . Periode : {period_label}" if is_filtered else ""
    story.append(Paragraph(
        f"Genere par le systeme de la plateforme — {now.strftime('%d/%m/%Y a %H:%M')}"
        f"{footer_period}  .  Confidentiel — usage interne uniquement",
        styles['footer']
    ))

    doc.build(story)
    return buf.getvalue()