"""Design mockups for Modules 7-12 (and the admin dashboard) in the same visual style as the
built mobile app: light grey background, white cards, green #078a55 primary, red accent icons,
white header with a green title, bottom tab bar.

Writes one HTML file per screen to ./mockups-html/. render_mockups.cjs turns them into PNGs in
../screens/ at 390x844 (2x).  Run:  python3 mockups.py && node render_mockups.cjs
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'mockups-html')
ICON_DIR = os.path.join(HERE, '..', '..', '..', 'mobile', 'node_modules', '@expo', 'vector-icons',
                        'build', 'vendor', 'react-native-vector-icons')
GLYPHS = json.load(open(os.path.join(ICON_DIR, 'glyphmaps', 'Ionicons.json')))
FONT = os.path.abspath(os.path.join(ICON_DIR, 'Fonts', 'Ionicons.ttf'))

CSS = """
@font-face { font-family: Ion; src: url('file://%s'); }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { width: 390px; height: 844px; overflow: hidden; background: #f3f6f4; color: #17261f;
  font-family: -apple-system, system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; font-size: 13px; }
.screen { position: relative; width: 390px; height: 844px; display: flex; flex-direction: column; }
.content { flex: 1; overflow: hidden; padding: 0 12px 12px; }
.i { font-family: Ion; font-style: normal; line-height: 1; display: inline-block; }
.hdr { background: #fff; height: 58px; display: flex; align-items: center; padding: 0 14px; gap: 10px;
  border-bottom: 1px solid #e3e9e5; margin-bottom: 12px; }
.hdr .t { color: #078a55; font-weight: 700; font-size: 17px; flex: 1; }
.hdr .i { color: #078a55; font-size: 22px; }
.big { padding: 16px 0 10px; }
.big h1 { font-size: 26px; font-weight: 800; letter-spacing: -0.3px; }
.big p { color: #65736b; font-size: 13px; margin-top: 4px; line-height: 1.35; }
.card { background: #fff; border-radius: 14px; border: 1px solid #e3e9e5; padding: 12px;
  box-shadow: 0 3px 10px rgba(23,38,31,.06); margin-bottom: 10px; }
.lbl { color: #65736b; font-size: 11px; font-weight: 700; letter-spacing: .8px; text-transform: uppercase;
  margin: 12px 0 7px; display: flex; justify-content: space-between; align-items: center; }
.lbl a { color: #078a55; text-transform: none; letter-spacing: 0; font-size: 12px; }
.row { display: flex; align-items: center; gap: 8px; }
.between { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.wrap { flex-wrap: wrap; }
.chip { border: 1px solid #cbd6cf; color: #078a55; background: #fff; border-radius: 16px; padding: 6px 12px;
  font-size: 12px; font-weight: 600; white-space: nowrap; display: inline-flex; align-items: center; gap: 5px; }
.chip.on { background: #078a55; border-color: #078a55; color: #fff; }
.btn { background: linear-gradient(#0a9b60, #067a4a); color: #fff; border-radius: 10px; padding: 12px;
  text-align: center; font-weight: 700; font-size: 14px; display: flex; justify-content: center; align-items: center; gap: 7px; }
.btn.out { background: #fff; color: #078a55; border: 1px solid #cbd6cf; }
.btn.red { background: #dc2626; }
.btn.sm { padding: 8px 10px; font-size: 12px; border-radius: 9px; }
.pill { border-radius: 10px; padding: 3px 8px; font-size: 11px; font-weight: 700; display: inline-flex; gap: 4px; align-items: center; white-space: nowrap; }
.g { background: #e2f4eb; color: #078a55; } .r { background: #fdecea; color: #b91c1c; }
.a { background: #fef3c7; color: #b45309; } .s { background: #edf1ee; color: #3b4a42; }
.muted { color: #65736b; } .faint { color: #98a59d; } .small { font-size: 11px; } .b { font-weight: 700; }
.t15 { font-size: 15px; font-weight: 700; } .t18 { font-size: 18px; font-weight: 800; } .t24 { font-size: 24px; font-weight: 800; }
.green { color: #078a55; } .redt { color: #dc2626; } .amber { color: #b45309; }
.ico { width: 40px; height: 40px; border-radius: 12px; background: #fdecea; color: #e1251b; display: flex;
  align-items: center; justify-content: center; font-size: 21px; flex-shrink: 0; }
.ico.gr { background: #e2f4eb; color: #078a55; } .ico.am { background: #fef3c7; color: #b45309; } .ico.sl { background: #edf1ee; color: #3b4a42; }
.input { border-bottom: 1px solid #cbd6cf; padding: 7px 0; font-size: 14px; margin-bottom: 10px; }
.input .k { color: #65736b; font-size: 11px; display: block; margin-bottom: 3px; }
.kv { display: flex; padding: 6px 0; } .kv span:first-child { width: 42%%; color: #65736b; } .kv span:last-child { flex: 1; font-weight: 600; }
.bar { height: 7px; background: #edf1ee; border-radius: 4px; overflow: hidden; } .bar div { height: 100%%; background: #078a55; border-radius: 4px; }
.sw { width: 36px; height: 20px; border-radius: 10px; background: #cbd6cf; position: relative; flex-shrink: 0; }
.sw::after { content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 8px; background: #fff; }
.sw.on { background: #078a55; } .sw.on::after { left: 18px; }
.stat { flex: 1; background: #fff; border: 1px solid #e3e9e5; border-radius: 12px; padding: 10px; }
.stat .v { font-size: 18px; font-weight: 800; } .stat .k { font-size: 11px; color: #65736b; margin-top: 2px; }
.dot { width: 8px; height: 8px; border-radius: 4px; background: #dc2626; flex-shrink: 0; }
.hr { height: 1px; background: #e3e9e5; margin: 8px 0; }
.seg { display: flex; background: #edf1ee; border-radius: 10px; padding: 3px; gap: 3px; }
.seg div { flex: 1; text-align: center; padding: 7px 0; border-radius: 8px; font-weight: 600; font-size: 12px; color: #3b4a42; }
.seg div.on { background: #fff; color: #078a55; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
.tabs { height: 58px; background: #fff; border-top: 1px solid #e3e9e5; display: flex; }
.tabs div { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; color: #98a59d; font-size: 10px; }
.tabs div .i { font-size: 22px; } .tabs div.on { color: #078a55; font-weight: 700; }
.chart { display: flex; align-items: flex-end; gap: 4px; height: 120px; padding-top: 6px; }
.chart div { flex: 1; border-radius: 4px 4px 0 0; background: #078a55; }
.axis { display: flex; justify-content: space-between; color: #98a59d; font-size: 10px; margin-top: 4px; }
.ring { width: 54px; height: 54px; border-radius: 27px; display: flex; align-items: center; justify-content: center;
  font-weight: 800; font-size: 15px; flex-shrink: 0; }
.fab { position: absolute; right: 16px; bottom: 74px; width: 52px; height: 52px; border-radius: 26px;
  background: #078a55; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 26px; box-shadow: 0 4px 12px rgba(7,138,85,.35); }
table { width: 100%%; border-collapse: collapse; font-size: 12px; }
td, th { padding: 7px 4px; border-bottom: 1px solid #e3e9e5; text-align: left; vertical-align: top; }
th { color: #65736b; font-size: 11px; font-weight: 700; }
""" % FONT


def I(name, style=''):
    return '<span class="i" style="%s">&#%d;</span>' % (style, GLYPHS[name])


TABSETS = {
    'driver': [('home', 'Home'), ('map', 'Find Chargers'), ('calendar', 'Bookings'), ('car-sport', 'Vehicles'), ('person-circle', 'Profile')],
    'owner': [('home', 'Home'), ('flash', 'My Chargers'), ('business', 'Stations'), ('construct', 'Maintenance'), ('person-circle', 'Profile')],
    'admin': [('grid', 'Dashboard'), ('people', 'Users'), ('shield-checkmark', 'Verify'), ('flag', 'Disputes'), ('person-circle', 'Profile')],
}


def tabs(kind, active):
    cells = []
    for icon, label in TABSETS[kind]:
        on = label == active
        cells.append('<div class="%s">%s<span>%s</span></div>' % ('on' if on else '', I(icon if on else icon + '-outline'), label))
    return '<div class="tabs">%s</div>' % ''.join(cells)


def header(title, right=''):
    return '<div class="hdr">%s<div class="t">%s</div>%s</div>' % (I('arrow-back'), title, right)


def big(title, sub=''):
    return '<div class="big"><h1>%s</h1>%s</div>' % (title, '<p>%s</p>' % sub if sub else '')


def chips(items, on=0):
    return '<div class="row wrap" style="gap:6px">%s</div>' % ''.join(
        '<span class="chip%s">%s</span>' % (' on' if i == on or (isinstance(on, (set, list)) and i in on) else '', t) for i, t in enumerate(items))


def page(body, top='', bottom=''):
    return ('<!doctype html><html><head><meta charset="utf-8"><style>%s</style></head><body><div class="screen">'
            '%s<div class="content">%s</div>%s</div></body></html>') % (CSS, top, body, bottom)


def bars(values, colors=None, height=120, labels=None):
    out = []
    for n, v in enumerate(values):
        c = colors[n] if colors else '#078a55'
        out.append('<div style="height:%d%%;background:%s"></div>' % (v, c))
    ax = ''
    if labels:
        ax = '<div class="axis">%s</div>' % ''.join('<span>%s</span>' % l for l in labels)
    return '<div class="chart" style="height:%dpx">%s</div>%s' % (height, ''.join(out), ax)


S = {}  # name -> html

# ------------------------------------------------------------------ Module 7: Slot Optimizer
S['m07-01-optimizer-preferences'] = page(header('Smart slot finder') + """
<div class="card" style="background:linear-gradient(135deg,#078a55,#056b42);color:#fff;border:none">
  <div class="row">%s<div><div class="t15">Find the best time to charge</div>
  <div class="small" style="opacity:.85;margin-top:2px">AI demand prediction + your priorities rank every free slot nearby</div></div></div></div>
<div class="lbl">Vehicle</div>%s
<div class="lbl">Battery</div>
<div class="card"><div class="between"><div><div class="small muted">Current</div><div class="t18">30%%</div></div>
  %s<div style="text-align:right"><div class="small muted">Target</div><div class="t18 green">80%%</div></div></div>
  <div class="bar" style="margin-top:8px"><div style="width:80%%;background:linear-gradient(90deg,#078a55 37%%,#9fdcbf 37%%)"></div></div></div>
<div class="lbl">Time window</div>
<div class="card"><div class="row" style="gap:10px">
  <div style="flex:1" class="input"><span class="k">Earliest start</span>Today · 16:00</div>
  <div style="flex:1" class="input"><span class="k">Must finish by</span>Today · 22:00</div></div>
  %s</div>
<div class="lbl">What matters most <a>Reset</a></div>
<div class="card">%s</div>
<div class="row" style="gap:8px;margin-bottom:10px"><span class="small muted">Search within</span>%s</div>
<div class="btn">%s Find best slots</div>
""" % (I('sparkles', 'font-size:28px;margin-right:6px'), chips(['BYD Atto 3', 'MG ZS EV']),
       I('arrow-forward', 'color:#98a59d;font-size:18px'),
       chips(['Next 2 h', 'This evening', 'Tonight', 'Tomorrow'], 1),
       ''.join('<div class="between" style="margin:5px 0"><span style="width:92px">%s</span><div class="bar" style="flex:1"><div style="width:%d%%"></div></div><span class="b" style="width:30px;text-align:right">%d</span></div>' % (k, v * 20, v)
               for k, v in [('Lowest price', 5), ('Short wait', 4), ('Near me', 3), ('Fast charging', 2), ('Rating', 1)]),
       chips(['5 km', '10 km', '25 km'], 1), I('sparkles')), bottom=tabs('driver', 'Find Chargers'))


def option(rank, name, time, score, cost, wait, dist, kw, best=False, extra=''):
    return """<div class="card" style="%s">
  <div class="between"><div class="row"><div class="ring" style="width:30px;height:30px;font-size:13px;background:%s;color:%s">#%d</div>
  <div><div class="t15">%s</div><div class="small muted">%s</div></div></div>
  <div style="text-align:right"><div class="t18 green">%d</div><div class="small faint">score</div></div></div>
  %s
  <div class="row" style="margin-top:8px;gap:14px"><span>%s <b>Rs %s</b></span><span>%s %s min wait</span><span>%s %s km</span></div>
  <div class="row" style="margin-top:6px;gap:6px">%s</div></div>""" % (
        'border:1.5px solid #078a55' if best else '', '#078a55' if best else '#edf1ee', '#fff' if best else '#3b4a42', rank, name, time, score,
        '<div style="margin-top:6px"><span class="pill g">%s Best overall</span></div>' % I('ribbon') if best else '',
        I('cash-outline', 'color:#078a55'), cost, I('time-outline', 'color:#078a55'), wait, I('location-outline', 'color:#078a55'), dist, extra or '<span class="chip">%s kW</span>' % kw)


S['m07-02-recommendations'] = page(header('Best slots for you') + """
<div class="between" style="margin-bottom:8px"><span class="muted">BYD Atto 3 · 30%% → 80%% · 16:00–22:00</span><span class="green b">Edit</span></div>
<div class="card" style="background:#e2f4eb;border-color:#bfe5d2"><div class="row">%s<span class="small" style="color:#056b42">Demand near you peaks at <b>18:00–20:00</b>. Charging before 17:00 or after 21:00 saves up to Rs 860.</span></div></div>
%s%s%s
<div class="row" style="gap:8px"><div class="btn out" style="flex:1">%s Compare</div><div class="btn" style="flex:1.4">%s Book #1</div></div>
""" % (I('trending-up', 'font-size:20px;color:#078a55'),
       option(1, 'Centaurus Mall EV Point', 'Today · 16:30–17:00 · Bay 2 CCS2', 92, '3,120', 0, '2.1', 60, True,
              '<span class="chip">60 kW</span><span class="pill g">Off-peak</span><span class="pill s">Quiet: 25%% busy</span>'),
       option(2, 'Blue Area Supercharge Hub', 'Today · 21:00–21:30 · Bay 1 CCS2', 86, '3,451', 5, '3.4', 120, False,
              '<span class="chip">120 kW</span><span class="pill g">After peak</span>'),
       option(3, "Huzaifa's Home Charger", 'Today · 16:00–21:00 · Wallbox', 71, '2,010', 0, '5.8', 7, False,
              '<span class="chip">7 kW</span><span class="pill a">Slow · 5 h</span>'),
       I('swap-horizontal'), I('calendar')), bottom=tabs('driver', 'Find Chargers'))

S['m07-03-compare-options'] = page(header('Compare options') + """
<div class="muted" style="margin-bottom:10px">Side-by-side view of the top three slots. Green marks the best value in each row.</div>
<div class="card" style="padding:8px 10px"><table>
<tr><th></th><th>#1 Centaurus</th><th>#2 Blue Area</th><th>#3 Home</th></tr>
<tr><td class="muted">Start</td><td>16:30</td><td>21:00</td><td>16:00</td></tr>
<tr><td class="muted">Duration</td><td>27 min</td><td class="green b">14 min</td><td>5 h</td></tr>
<tr><td class="muted">Cost</td><td>Rs 3,120</td><td>Rs 3,451</td><td class="green b">Rs 2,010</td></tr>
<tr><td class="muted">Wait</td><td class="green b">0 min</td><td>5 min</td><td class="green b">0 min</td></tr>
<tr><td class="muted">Distance</td><td class="green b">2.1 km</td><td>3.4 km</td><td>5.8 km</td></tr>
<tr><td class="muted">Speed</td><td>60 kW</td><td class="green b">120 kW</td><td>7 kW</td></tr>
<tr><td class="muted">Rating</td><td>4.2 ★</td><td class="green b">4.6 ★</td><td>4.0 ★</td></tr>
<tr><td class="muted">Busy at start</td><td class="green b">25%%</td><td>40%%</td><td>—</td></tr>
<tr><td class="b">Score</td><td class="green b" style="font-size:15px">92</td><td class="b" style="font-size:15px">86</td><td class="b" style="font-size:15px">71</td></tr>
</table></div>
<div class="lbl">Why #1 ranks first</div>
<div class="card">%s</div>
<div class="btn">%s Book Centaurus Mall · 16:30</div>
""" % (''.join('<div class="between" style="margin:5px 0"><span style="width:100px">%s</span><div class="bar" style="flex:1"><div style="width:%d%%"></div></div><span class="small muted" style="width:46px;text-align:right">%s</span></div>' % (k, v, w)
               for k, v, w in [('Price', 82, '× 5'), ('Wait time', 100, '× 4'), ('Distance', 90, '× 3'), ('Speed', 50, '× 2'), ('Rating', 84, '× 1')]),
       I('calendar')), bottom=tabs('driver', 'Find Chargers'))

S['m07-04-demand-forecast'] = page(header('Demand forecast') + """
<div class="t15">Blue Area Supercharge Hub</div><div class="muted small" style="margin:2px 0 10px">Predicted occupancy for today · model updated 06:00</div>
%s
<div class="card" style="margin-top:10px"><div class="between"><span class="b">Expected occupancy by hour</span><span class="pill s">85%% confidence</span></div>
%s
<div class="row small" style="gap:12px;margin-top:8px"><span class="row" style="gap:4px"><span style="width:10px;height:10px;border-radius:3px;background:#078a55"></span>Quiet</span>
<span class="row" style="gap:4px"><span style="width:10px;height:10px;border-radius:3px;background:#f59e0b"></span>Busy</span>
<span class="row" style="gap:4px"><span style="width:10px;height:10px;border-radius:3px;background:#dc2626"></span>Very busy</span></div></div>
<div class="row" style="gap:8px"><div class="stat"><div class="v green">14:00</div><div class="k">Quietest hour</div></div>
<div class="stat"><div class="v redt">19:00</div><div class="k">Busiest hour</div></div><div class="stat"><div class="v">~12 min</div><div class="k">Wait at 19:00</div></div></div>
<div class="card" style="margin-top:10px;background:#e2f4eb;border-color:#bfe5d2"><div class="row">%s<span class="small" style="color:#056b42">Best window for you: <b>14:00–16:30</b> — low demand and off-peak price.</span></div></div>
<div class="btn">%s Find a slot in this window</div>
""" % (chips(['Today', 'Tomorrow', 'Sat', 'Sun']),
       bars([20, 15, 12, 18, 30, 45, 52, 40, 28, 25, 33, 55, 78, 92, 85, 60, 38],
            ['#078a55' if v < 45 else '#f59e0b' if v < 75 else '#dc2626' for v in [20, 15, 12, 18, 30, 45, 52, 40, 28, 25, 33, 55, 78, 92, 85, 60, 38]],
            130, ['06', '09', '12', '15', '18', '21', '22']),
       I('bulb', 'font-size:20px;color:#078a55'), I('sparkles')), bottom=tabs('driver', 'Find Chargers'))

# ------------------------------------------------------------------ Module 8: Owner Management
def station_row(name, area, status, cls, chargers, rev, occ):
    return """<div class="card"><div class="between"><div class="row"><div class="ico gr">%s</div><div><div class="t15">%s</div><div class="small muted">%s</div></div></div><span class="pill %s">● %s</span></div>
<div class="row" style="margin-top:10px;gap:6px"><div class="stat" style="padding:7px"><div class="v" style="font-size:15px">%s</div><div class="k">Chargers</div></div>
<div class="stat" style="padding:7px"><div class="v" style="font-size:15px">Rs %s</div><div class="k">This month</div></div>
<div class="stat" style="padding:7px"><div class="v" style="font-size:15px">%s%%</div><div class="k">Occupancy</div></div></div></div>""" % (
        I('business'), name, area, cls, status, chargers, rev, occ)


S['m08-01-owner-dashboard'] = page(big('My stations', 'Manage every station, its chargers and hours in one place') + """
<div class="row" style="gap:8px"><div class="stat"><div class="v">Rs 486k</div><div class="k">Revenue · Dec</div></div><div class="stat"><div class="v">1,284</div><div class="k">Sessions</div></div><div class="stat"><div class="v">4.5 ★</div><div class="k">Avg rating</div></div></div>
<div class="lbl">Stations (3) <a>Analytics ›</a></div>
%s%s%s
""" % (station_row('Blue Area Supercharge Hub', 'Jinnah Avenue, Islamabad · 4 chargers', 'Open', 'g', '4', '312k', 64),
       station_row('F-7 Markaz EV Point', 'F-7 Markaz, Islamabad · 2 chargers', 'Maintenance', 'a', '2', '98k', 41),
       station_row('Saddar Rapid Charge', 'Saddar, Rawalpindi · 3 chargers', 'Closed', 's', '3', '76k', 37)),
    bottom='<div class="fab">%s</div>' % I('add') + tabs('owner', 'Stations'))

S['m08-02-station-edit'] = page(header('Edit station', '<span class="green b">Save</span>') + """
<div class="lbl" style="margin-top:0">Status</div>
<div class="seg"><div class="on">Operational</div><div>Maintenance</div><div>Closed</div></div>
<div class="small muted" style="margin:6px 0 4px">Drivers can see and book this station.</div>
<div class="lbl">Station details</div>
<div class="card"><div class="input"><span class="k">Station name</span>Blue Area Supercharge Hub</div>
<div class="input"><span class="k">Address</span>Jinnah Avenue, Blue Area, Islamabad</div>
<div class="row" style="gap:10px"><div class="input" style="flex:1"><span class="k">Contact phone</span>051 2345678</div><div class="input" style="flex:1"><span class="k">Category</span>Public</div></div></div>
<div class="lbl">Operating hours <a>Edit</a></div>
<div class="card">%s</div>
<div class="lbl">Chargers (4) <a>+ Add charger</a></div>
<div class="card">%s</div>
""" % (''.join('<div class="between" style="padding:4px 0"><span class="b" style="width:44px">%s</span><span class="chip" style="flex:0">%s</span>%s</div>' % (d, h, I('create-outline', 'color:#078a55;font-size:18px'))
               for d, h in [('Mon–Fri', '07:00–23:00'), ('Sat', '08:00–23:00'), ('Sun', '10:00–20:00')]),
       '<div class="hr"></div>'.join('<div class="between"><div><span class="b">%s</span> <span class="green b">%s</span> · %s<div class="small muted">Rs %s/kWh</div></div><div class="row"><span class="pill %s">%s</span>%s</div></div>' % (
           b, c, k, p, cl, st, I('chevron-forward', 'color:#98a59d;font-size:18px')) for b, c, k, p, cl, st in [
           ('Bay 1', 'CCS2', '120 kW', 105, 'g', 'Operational'), ('Bay 2', 'CCS2', '120 kW', 105, 'g', 'Operational'),
           ('Bay 3', 'CHAdeMO', '50 kW', 98, 'a', 'Maintenance'), ('Bay 4', 'Type 2', '22 kW', 72, 'g', 'Operational')])),
    bottom=tabs('owner', 'Stations'))

S['m08-03-add-charger'] = page(header('Add charger') + """
<div class="card"><div class="input"><span class="k">Label</span>Bay 5</div>
<div class="lbl" style="margin-top:4px">Connector</div>%s
<div class="row" style="gap:10px;margin-top:12px"><div class="input" style="flex:1"><span class="k">Power (kW)</span>60</div><div class="input" style="flex:1"><span class="k">Current type</span>DC</div></div>
<div class="lbl" style="margin-top:2px">Pricing</div>%s
<div class="row" style="gap:10px;margin-top:12px"><div class="input" style="flex:1"><span class="k">Price (Rs per kWh)</span>95</div><div class="input" style="flex:1"><span class="k">Peak multiplier</span>× 1.25</div></div>
<div class="lbl" style="margin-top:2px">Initial status</div>%s
<div class="between" style="margin-top:14px"><div><div class="b">Bookable</div><div class="small muted">Drivers can reserve slots on this charger</div></div><div class="sw on"></div></div>
<div class="between" style="margin-top:12px"><div><div class="b">Join virtual queue</div><div class="small muted">Offer this charger to queued drivers</div></div><div class="sw on"></div></div></div>
<div class="btn">%s Add charger</div>
""" % (chips(['CCS2 · DC', 'CHAdeMO · DC', 'Type 2 · AC', 'GB/T'], 0), chips(['Per kWh', 'Per minute', 'Fixed'], 0),
       chips(['Operational', 'Maintenance', 'Offline'], 0), I('checkmark')), bottom=tabs('owner', 'Stations'))

S['m08-04-station-analytics'] = page(header('Station analytics') + """
%s
<div class="row" style="gap:8px;margin-top:10px"><div class="stat"><div class="v">Rs 312k</div><div class="k">Revenue <span class="green b">▲ 12%%</span></div></div>
<div class="stat"><div class="v">842</div><div class="k">Sessions <span class="green b">▲ 8%%</span></div></div><div class="stat"><div class="v">64%%</div><div class="k">Occupancy</div></div></div>
<div class="card" style="margin-top:10px"><div class="between"><span class="b">Daily revenue (Rs '000)</span><span class="small muted">1–17 Dec</span></div>%s</div>
<div class="card"><div class="b" style="margin-bottom:6px">Busy hours</div>%s</div>
<div class="card"><div class="b" style="margin-bottom:4px">Charger performance</div>%s</div>
""" % (chips(['Blue Area Hub', 'F-7 Markaz', 'Saddar', 'All'], 0) + '<div style="height:8px"></div>' + chips(['7 days', '30 days', 'This month', 'Custom'], 2),
       bars([55, 62, 48, 70, 75, 90, 82, 60, 58, 66, 72, 95, 88, 64, 61, 77, 84], None, 100, ['1', '5', '9', '13', '17']),
       bars([10, 8, 15, 35, 52, 48, 40, 45, 62, 85, 92, 70, 38], ['#9fdcbf'] * 9 + ['#078a55'] * 3 + ['#9fdcbf'], 60, ['8', '11', '14', '17', '20']),
       ''.join('<div class="between" style="margin:6px 0"><span style="width:110px">%s</span><div class="bar" style="flex:1"><div style="width:%d%%"></div></div><span class="small b" style="width:52px;text-align:right">%d%%</span></div>' % (k, v, v)
               for k, v in [('Bay 1 · CCS2', 78), ('Bay 2 · CCS2', 71), ('Bay 3 · CHAdeMO', 34), ('Bay 4 · Type 2', 52)])),
    bottom=tabs('owner', 'Stations'))

S['m08-05-revenue-export'] = page(header('Revenue report') + """
<div class="card"><div class="lbl" style="margin-top:0">Stations</div>%s
<div class="lbl">Period</div><div class="row" style="gap:10px"><div class="input" style="flex:1"><span class="k">From</span>01 Dec 2026</div><div class="input" style="flex:1"><span class="k">To</span>17 Dec 2026</div></div>
<div class="lbl" style="margin-top:2px">Format</div>%s</div>
<div class="lbl">Preview</div>
<div class="card">%s</div>
<div class="btn">%s Export report</div>
<div class="lbl">Previous reports</div>
<div class="card">%s</div>
""" % (chips(['All stations', 'Blue Area Hub', 'F-7 Markaz', 'Saddar'], 0), chips(['PDF', 'Excel', 'CSV'], 0),
       ''.join('<div class="kv"><span>%s</span><span>%s</span></div>' % kv for kv in [
           ('Sessions', '1,284'), ('Energy delivered', '41,630 kWh'), ('Gross revenue', 'Rs 486,240'), ('Cancellations', '37 (2.9%)'), ('Platform fee (5%)', 'Rs 24,312'), ('Net earnings', 'Rs 461,928')]),
       I('download-outline'),
       '<div class="hr"></div>'.join('<div class="between"><div class="row">%s<div><div class="b">%s</div><div class="small muted">%s</div></div></div>%s</div>' % (
           I('document-text-outline', 'font-size:22px;color:#e1251b'), t, s, I('cloud-download-outline', 'font-size:20px;color:#078a55')) for t, s in [
           ('November 2026 · All stations', 'PDF · generated 1 Dec'), ('October 2026 · Blue Area Hub', 'Excel · generated 2 Nov')])),
    bottom=tabs('owner', 'Stations'))

# ------------------------------------------------------------------ Module 9: Maintenance
S['m09-01-maintenance-overview'] = page(big('Maintenance', 'Schedules, charger health and service history') + """
<div class="card" style="border:1.5px solid #fca5a5;background:#fff"><div class="row">%s<div><div class="b redt">2 chargers overdue for service</div>
<div class="small muted">Bay 3 CHAdeMO (12 days) · Saddar Bay 1 (4 days)</div></div></div></div>
<div class="row" style="gap:8px"><div class="stat"><div class="v green">86</div><div class="k">Avg health</div></div><div class="stat"><div class="v">3</div><div class="k">Scheduled</div></div><div class="stat"><div class="v redt">2</div><div class="k">Overdue</div></div></div>
<div class="lbl">Upcoming <a>Calendar ›</a></div>
%s
<div class="lbl">Quick links</div>
<div class="row" style="gap:8px"><div class="card" style="flex:1;text-align:center"><div class="ico" style="margin:0 auto 6px">%s</div><div class="b small">Health scores</div></div>
<div class="card" style="flex:1;text-align:center"><div class="ico" style="margin:0 auto 6px">%s</div><div class="b small">History log</div></div></div>
""" % (I('warning', 'font-size:26px;color:#dc2626'),
       ''.join('<div class="card"><div class="between"><div class="row"><div class="ico %s">%s</div><div><div class="b">%s</div><div class="small muted">%s</div><div class="small" style="margin-top:2px">%s</div></div></div><span class="pill %s">%s</span></div></div>' % row for row in [
           ('am', I('construct'), 'Bay 3 · CHAdeMO 50 kW', 'Blue Area Hub · Repair', 'Today 14:00–17:00 · Ali Electric', 'a', 'In progress'),
           ('gr', I('build-outline'), 'Bay 1 · CCS2 120 kW', 'Blue Area Hub · Routine service', 'Mon 21 Dec 07:00–09:00', 'g', 'Scheduled'),
           ('sl', I('search'), 'All chargers', 'F-7 Markaz · Inspection', 'Thu 24 Dec 08:00–10:00 · monthly', 's', 'Recurring')]),
       I('pulse'), I('time-outline')),
    bottom='<div class="fab">%s</div>' % I('add') + tabs('owner', 'Maintenance'))

S['m09-02-schedule-maintenance'] = page(header('Schedule maintenance') + """
<div class="card"><div class="input"><span class="k">Charger</span>Blue Area Hub · Bay 1 · CCS2 120 kW</div>
<div class="input"><span class="k">Title</span>Quarterly cable and connector check</div>
<div class="lbl" style="margin-top:2px">Type</div>%s
<div class="row" style="gap:10px;margin-top:12px"><div class="input" style="flex:1"><span class="k">Starts</span>Mon 21 Dec · 07:00</div><div class="input" style="flex:1"><span class="k">Ends</span>09:00</div></div>
<div class="lbl" style="margin-top:2px">Repeat</div>%s
<div class="input" style="margin-top:12px"><span class="k">Technician</span>Ali Electric Services</div></div>
<div class="card"><div class="between"><div><div class="b">Mark charger unavailable</div><div class="small muted">Slots in this window are blocked automatically</div></div><div class="sw on"></div></div>
<div class="card" style="background:#fef3c7;border-color:#fde68a;margin:10px 0 0;box-shadow:none"><div class="row">%s<span class="small amber"><b>2 bookings</b> fall in this window. Drivers will be notified and offered another bay.</span></div></div></div>
<div class="btn">%s Save schedule</div>
""" % (chips(['Routine', 'Repair', 'Inspection', 'Upgrade'], 0), chips(['Once', 'Weekly', 'Monthly', 'Quarterly'], 3),
       I('alert-circle', 'font-size:20px;color:#b45309'), I('checkmark')), bottom=tabs('owner', 'Maintenance'))


def health(name, st, score, col, bg, up, faults, sess, last):
    return """<div class="card"><div class="row" style="gap:12px"><div class="ring" style="border:5px solid %s;color:%s">%d</div>
<div style="flex:1"><div class="between"><span class="b">%s</span><span class="small muted">%s</span></div>
<div class="row small muted" style="gap:10px;margin-top:4px;flex-wrap:wrap"><span>Uptime <b style="color:#17261f">%s%%</b></span><span>Faults (30 d) <b style="color:#17261f">%s</b></span><span>Sessions since service <b style="color:#17261f">%s</b></span></div>
<div class="small" style="margin-top:4px;color:%s">%s</div></div></div></div>""" % (col, col, score, name, st, up, faults, sess, col, last)


S['m09-03-charger-health'] = page(header('Charger health') + """
<div class="muted" style="margin-bottom:8px">Score from 0–100 based on uptime, faults, usage since last service and days to next service.</div>
%s
<div style="height:8px"></div>
%s%s%s%s
""" % (chips(['All stations', 'Blue Area Hub', 'F-7 Markaz', 'Saddar'], 1),
       health('Bay 1 · CCS2 120 kW', 'Blue Area Hub', 94, '#078a55', '', '99.6', 0, 212, 'Good · next service 21 Dec'),
       health('Bay 2 · CCS2 120 kW', 'Blue Area Hub', 81, '#078a55', '', '97.8', 2, 388, 'Good · next service 4 Jan'),
       health('Bay 4 · Type 2 22 kW', 'Blue Area Hub', 66, '#f59e0b', '', '93.1', 5, 540, 'Fair · service due in 3 days'),
       health('Bay 3 · CHAdeMO 50 kW', 'Blue Area Hub', 42, '#dc2626', '', '78.4', 11, 902, 'Poor · overdue by 12 days')),
    bottom=tabs('owner', 'Maintenance'))

S['m09-04-maintenance-history'] = page(header('Maintenance history') + """
%s<div style="height:10px"></div>
%s
<div class="btn out">%s Export log</div>
""" % (chips(['All', 'Routine', 'Repair', 'Inspection'], 0),
       ''.join('<div class="row" style="align-items:stretch;gap:10px"><div style="display:flex;flex-direction:column;align-items:center"><div class="ico %s" style="width:32px;height:32px;font-size:16px;border-radius:16px">%s</div><div style="flex:1;width:2px;background:#e3e9e5"></div></div>'
               '<div class="card" style="flex:1"><div class="between"><span class="b">%s</span><span class="small muted">%s</span></div><div class="small muted" style="margin-top:2px">%s</div><div style="margin-top:6px">%s</div>'
               '<div class="row small" style="gap:12px;margin-top:6px"><span class="muted">By <b style="color:#17261f">%s</b></span><span class="muted">Cost <b style="color:#17261f">Rs %s</b></span><span class="green b">Health → %s</span></div></div></div>' % r for r in [
           ('am', I('construct'), 'Repair · Bay 3 CHAdeMO', '17 Dec', '14:05–16:40 · 2 h 35 min offline', 'Replaced cooling fan and reset the power module.', 'Ali Electric', '18,500', 88),
           ('gr', I('build-outline'), 'Routine · Bay 1 CCS2', '21 Nov', '07:00–08:30', 'Cable inspection, connector cleaning, firmware 2.4.1.', 'Ali Electric', '6,000', 96),
           ('sl', I('search'), 'Inspection · all chargers', '24 Oct', '08:00–09:45', 'Monthly safety inspection. No issues found.', 'Station staff', '0', 92)]),
       I('download-outline')), bottom=tabs('owner', 'Maintenance'))

# ------------------------------------------------------------------ Module 10: Information Hub
def hubtabs(on):
    return '<div class="seg" style="margin-bottom:10px">%s</div>' % ''.join('<div class="%s">%s</div>' % ('on' if i == on else '', t) for i, t in enumerate(['Feed', 'Groups', 'Q&amp;A', 'Companies']))


S['m10-01-hub-feed'] = page(big('EV Hub', 'News, new stations and the driver community') + hubtabs(0) + """
<div class="card" style="background:linear-gradient(135deg,#078a55,#056b42);color:#fff;border:none">
<div class="row" style="gap:6px"><span class="pill" style="background:rgba(255,255,255,.2);color:#fff">%s New station</span><span class="small" style="opacity:.8">2 h ago</span></div>
<div class="t15" style="margin-top:6px">Centaurus Mall EV Point is now live</div><div class="small" style="opacity:.9;margin-top:3px">3 × CCS2 60 kW chargers in basement B2. Opening offer: Rs 75/kWh until 31 Dec.</div>
<div class="row" style="margin-top:10px;gap:8px"><span class="btn sm" style="background:#fff;color:#078a55">View station</span></div></div>
<div class="lbl">EV news</div>
%s
""" % (I('megaphone-outline'),
       ''.join('<div class="card"><div class="row" style="align-items:flex-start;gap:10px"><div style="width:72px;height:60px;border-radius:10px;background:%s;flex-shrink:0;display:flex;align-items:center;justify-content:center">%s</div>'
               '<div><div class="b">%s</div><div class="small muted" style="margin-top:3px">%s</div><div class="small faint" style="margin-top:4px">%s</div></div></div></div>' % (bg, I(ic, 'font-size:26px;color:%s' % c), t, s, src) for bg, ic, c, t, s, src in [
           ('#e2f4eb', 'newspaper-outline', '#078a55', 'Government cuts duty on imported EV chargers', 'New policy lowers the cost of setting up public charging stations.', 'Business Recorder · Today'),
           ('#fdecea', 'flash', '#e1251b', 'Motorway gets fast chargers every 100 km', 'Islamabad–Lahore M-2 rest areas to host DC fast chargers by mid-2027.', 'Dawn · Yesterday'),
           ('#fef3c7', 'car-sport-outline', '#b45309', 'Five tips to make your EV battery last longer', 'Keep daily charging between 20% and 80% and avoid heat.', 'EV Hub editorial · 2 days ago')])),
    bottom=tabs('driver', 'Home'))

S['m10-02-forum-groups'] = page(big('EV Hub', 'News, new stations and the driver community') + hubtabs(1) + """
<div class="card row" style="padding:9px 12px;gap:8px">%s<span class="faint">Search groups</span></div>
<div class="lbl">My groups</div>
%s
<div class="lbl">Suggested</div>
%s
""" % (I('search', 'color:#98a59d;font-size:17px'),
       ''.join('<div class="card"><div class="between"><div class="row"><div class="ico">%s</div><div><div class="b">%s</div><div class="small muted">%s</div></div></div>%s</div></div>' % (
           I(ic), n, d, '<span class="pill g">%d new</span>' % k if k else '') for ic, n, d, k in [
           ('people', 'Islamabad EV Owners', '1,240 members · 18 posts this week', 5), ('car-sport', 'BYD Atto 3 Pakistan', '860 members · 9 posts this week', 2)]),
       ''.join('<div class="card"><div class="between"><div class="row"><div class="ico sl">%s</div><div><div class="b">%s</div><div class="small muted">%s</div></div></div><span class="btn sm out">Join</span></div></div>' % (
           I(ic), n, d) for ic, n, d in [('home-outline', 'Home Charging Setup', '540 members · Islamabad'), ('map-outline', 'Road Trips by EV', '1,980 members · Pakistan'), ('storefront-outline', 'Charger Hosts Network', '210 members · hosts only')])),
    bottom='<div class="fab">%s</div>' % I('add') + tabs('driver', 'Home'))

S['m10-03-group-discussion'] = page(header('Islamabad EV Owners', I('ellipsis-vertical')) + """
<div class="card"><div class="row"><div class="ring" style="width:36px;height:36px;font-size:13px;background:#e2f4eb;color:#078a55">SA</div><div><div class="b">Saif Ali</div><div class="small muted">Discussion · 3 h ago</div></div></div>
<div class="t15" style="margin-top:10px">Is Blue Area hub busy on Friday evenings?</div>
<div style="margin-top:6px;line-height:1.45">Planning to charge after work around 6 pm. Last week I waited 20 minutes. Anyone know a quieter time or nearby option?</div>
<div class="row" style="gap:6px;margin-top:8px"><span class="pill s">#blue-area</span><span class="pill s">#waiting-time</span></div>
<div class="row muted small" style="gap:16px;margin-top:10px">%s 12 %s 4 replies %s Report</div></div>
<div class="lbl">Replies</div>
%s
<div style="position:absolute;left:0;right:0;bottom:58px;background:#fff;border-top:1px solid #e3e9e5;padding:10px 12px" class="row"><div style="flex:1;background:#f3f6f4;border-radius:18px;padding:9px 14px" class="faint">Write a reply…</div><div class="ico gr" style="border-radius:20px">%s</div></div>
""" % (I('thumbs-up-outline'), I('chatbubble-outline'), I('flag-outline'),
       ''.join('<div class="card"><div class="row"><div class="ring" style="width:30px;height:30px;font-size:11px;background:#edf1ee;color:#3b4a42">%s</div><div><div class="b">%s</div><div class="small muted">%s</div></div></div><div style="margin-top:6px;line-height:1.45">%s</div><div class="row muted small" style="gap:14px;margin-top:6px">%s %s · Reply</div></div>' % (
           a, n, t, b, I('thumbs-up-outline'), v) for a, n, t, b, v in [
           ('HA', 'Haider Ali', '2 h ago', 'Use the Smart slot finder — it showed 21:00 as nearly empty for me. Centaurus Mall is also quiet before 5 pm.', 8),
           ('UB', 'Usman B.', '1 h ago', 'Friday 6–8 pm is the peak. Join the virtual queue from home so you don\'t wait at the station.', 3)]), I('send')),
    bottom=tabs('driver', 'Home'))

S['m10-04-qa'] = page(big('EV Hub', 'News, new stations and the driver community') + hubtabs(2) + """
%s<div style="height:10px"></div>
%s
<div class="btn">%s Ask a question</div>
""" % (chips(['Latest', 'Unanswered', 'Solved', 'My questions'], 0),
       ''.join('<div class="card"><div class="between"><span class="b" style="flex:1">%s</span>%s</div><div class="small muted" style="margin-top:4px">%s</div><div class="row small muted" style="gap:12px;margin-top:8px"><span>%s %d answers</span><span>%s %d views</span><span>%s</span></div></div>' % (
           q, '<span class="pill g">%s Solved</span>' % I('checkmark-circle') if solved else '', d, I('chatbubble-outline'), a, I('eye-outline'), v, t) for q, solved, d, a, v, t in [
           ('Can I use a Type 2 AC charger with a CCS2 car?', True, 'Yes — the top half of a CCS2 inlet is Type 2, so AC charging works at your car\'s AC limit.', 6, 340, '2 d ago'),
           ('What does the 80% "DC slows down" mark mean?', True, 'Fast charging tapers above 80% to protect the battery, so the last 20% takes longer.', 4, 210, '4 d ago'),
           ('Best home charger for a 5 kW house connection?', False, 'Looking at 7 kW wallboxes but worried about my sanctioned load.', 1, 58, '6 h ago'),
           ('How is the slot score calculated?', False, 'Saw a 92 score on one option. What goes into it?', 0, 12, '1 h ago')]),
       I('help-circle-outline')), bottom=tabs('driver', 'Home'))

S['m10-05-company-directory'] = page(big('EV Hub', 'News, new stations and the driver community') + hubtabs(3) + """
%s<div style="height:10px"></div>
%s
""" % (chips(['All cities', 'Islamabad', 'Lahore', 'Karachi'], 0),
       ''.join('<div class="card"><div class="between"><div class="row"><div class="ico">%s</div><div><div class="row" style="gap:5px"><span class="b">%s</span>%s</div><div class="small muted">%s</div></div></div><span class="t15">%s<span class="small muted" style="font-weight:400"> stations</span></span></div>'
               '<div class="row" style="gap:6px;margin-top:8px">%s</div><div class="row small" style="gap:14px;margin-top:8px"><span class="green b">%s Website</span><span class="green b">%s Call</span><span class="green b">%s View stations</span></div></div>' % (
           I('business'), n, I('shield-checkmark', 'color:#078a55') if v else '', c, s, ''.join('<span class="pill s">%s</span>' % x for x in conn), I('globe-outline'), I('call-outline'), I('map-outline')) for n, v, c, s, conn in [
           ('GreenVolt Charging', True, 'Islamabad · Lahore · Karachi', 42, ['CCS2', 'CHAdeMO', 'Type 2']),
           ('PowerUp EV', True, 'Islamabad · Rawalpindi', 18, ['CCS2', 'Type 2']),
           ('Motorway E-Stations', True, 'M-2 · M-1 rest areas', 9, ['CCS2', 'GB/T']),
           ('CityPlug', False, 'Karachi', 6, ['Type 2'])])),
    bottom=tabs('driver', 'Home'))

# ------------------------------------------------------------------ Module 11: Admin Panel
S['m11-02-admin-dashboard'] = page(big('Admin dashboard', 'Platform health at a glance') + """
<div class="row" style="gap:8px"><div class="stat"><div class="v">12,480</div><div class="k">Users</div></div><div class="stat"><div class="v">186</div><div class="k">Stations</div></div><div class="stat"><div class="v">1,042</div><div class="k">Bookings today</div></div></div>
<div class="lbl">Needs attention</div>
%s
<div class="lbl">Bookings this week</div>
<div class="card">%s</div>
<div class="row" style="gap:8px"><div class="card" style="flex:1;text-align:center"><div class="ico" style="margin:0 auto 6px">%s</div><div class="b small">Bookings</div></div>
<div class="card" style="flex:1;text-align:center"><div class="ico" style="margin:0 auto 6px">%s</div><div class="b small">Stations</div></div>
<div class="card" style="flex:1;text-align:center"><div class="ico" style="margin:0 auto 6px">%s</div><div class="b small">Reports</div></div></div>
""" % (''.join('<div class="card" style="padding:10px 12px"><div class="between"><div class="row"><div class="ico %s" style="width:34px;height:34px;font-size:18px">%s</div><span class="b">%s</span></div><div class="row"><span class="pill %s">%s</span>%s</div></div></div>' % (
           c, I(ic), t, pc, n, I('chevron-forward', 'color:#98a59d;font-size:18px')) for c, ic, t, pc, n in [
           ('', 'shield-checkmark', 'Listings awaiting approval', 'a', '7'), ('', 'flag', 'Open disputes', 'r', '4'), ('am', 'chatbubbles-outline', 'Reported posts', 'a', '3')]),
       bars([62, 70, 66, 74, 81, 95, 88], None, 90, ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu']),
       I('calendar'), I('business'), I('stats-chart')), bottom=tabs('admin', 'Dashboard'))

S['m11-03-bookings-oversight'] = page(header('All bookings') + """
<div class="card row" style="padding:9px 12px;gap:8px">%s<span class="faint">Reference, user or station</span></div>
%s<div style="height:10px"></div>
%s
""" % (I('search', 'color:#98a59d;font-size:17px'), chips(['All', 'Confirmed', 'Charging', 'Overstay', 'Cancelled', 'No-show'], 0),
       ''.join('<div class="card"><div class="between"><span class="pill %s">%s</span><span class="small muted">%s</span></div><div class="b" style="margin-top:6px">%s</div><div class="small muted">%s</div><div class="between" style="margin-top:6px"><span class="small">%s</span><span class="b">Rs %s</span></div></div>' % r for r in [
           ('r', 'Overstay 18 min', 'EV-WMCN9P', 'Thu 17 Dec · 18:30–19:00', 'Blue Area Supercharge Hub · Bay 1', 'Haider A. · BYD Atto 3', '3,451'),
           ('g', 'Charging', 'EV-2HLKAX', 'Thu 17 Dec · 18:45–19:15', 'Centaurus Mall EV Point · Bay 2', 'Saif A. · MG ZS EV', '3,120'),
           ('s', 'Confirmed', 'EV-CUG6P4', 'Fri 18 Dec · 10:00–10:30', 'Blue Area Supercharge Hub · Bay 1', 'Huzaifa B. · BYD Atto 3', '3,451'),
           ('a', 'No-show', 'EV-K2P8QD', 'Thu 17 Dec · 09:00–09:30', 'F-7 Markaz EV Point · Bay 1', 'Usman B. · Hyundai Ioniq 5', '2,860')])),
    bottom=tabs('admin', 'Dashboard'))

S['m11-04-disputes'] = page(big('Disputes', 'Complaints raised on bookings') + chips(['Open', 'In review', 'Resolved', 'All'], 0) + '<div style="height:10px"></div>' + ''.join(
    '<div class="card"><div class="between"><span class="pill %s">%s</span><span class="small muted">%s</span></div><div class="b" style="margin-top:6px">%s</div><div class="small muted" style="margin-top:2px">%s</div><div class="between small" style="margin-top:8px"><span class="muted">%s</span><span class="green b">Review ›</span></div></div>' % r for r in [
        ('r', 'Charger fault', '2 h ago', 'Charger stopped at 45% but full slot was charged', 'EV-K9W2LM · Blue Area Hub · Bay 3', 'Raised by Haider A.'),
        ('a', 'Overcharged', '5 h ago', 'Peak price applied although I started at 21:55', 'EV-7HT3QA · Centaurus Mall · Bay 1', 'Raised by Saif A.'),
        ('s', 'Host no-show', '1 d ago', "Home host didn't open the gate", "EV-P4D8XC · Huzaifa's Home Charger", 'Raised by Usman B.'),
        ('a', 'Overstay fee', '2 d ago', 'Overstay alert came but car had already left', 'EV-WMCN9P · Blue Area Hub · Bay 1', 'Raised by Ali R.')]),
    bottom=tabs('admin', 'Disputes'))

S['m11-05-dispute-detail'] = page(header('Dispute #D-1042') + """
<div class="card"><div class="between"><span class="pill r">Charger fault</span><span class="pill a">Open</span></div>
<div class="t15" style="margin-top:8px">Charger stopped at 45%% but full slot was charged</div>
<div style="margin-top:6px;line-height:1.45" class="muted">"Session ended after 14 minutes with an error on the screen. I was charged Rs 3,451 for the whole slot."</div>
<div class="row" style="gap:6px;margin-top:8px"><span class="pill s">%s 2 photos</span><span class="small faint">Haider A. · 2 h ago</span></div></div>
<div class="card">%s</div>
<div class="lbl">Resolution</div>
<div class="card">%s
<div class="row" style="gap:10px;margin-top:12px"><div class="input" style="flex:1"><span class="k">Refund amount (Rs)</span>1,900</div></div>
<div class="input"><span class="k">Note to driver and host</span>Charger log confirms a fault at 14 min. Unused energy refunded.</div></div>
<div class="row" style="gap:8px"><div class="btn out" style="flex:1">Reject</div><div class="btn" style="flex:1.5">%s Resolve</div></div>
""" % (I('images-outline'),
       ''.join('<div class="kv"><span>%s</span><span>%s</span></div>' % kv for kv in [
           ('Booking', 'EV-K9W2LM'), ('Station', 'Blue Area Hub · Bay 3'), ('Host', 'GreenVolt Charging'), ('Energy', '9.4 of 32.9 kWh'), ('Charger log', 'Fault E-41 at 14:02'), ('Paid', 'Rs 3,451')]),
       chips(['Partial refund', 'Full refund', 'No refund', 'Warn host'], 0), I('checkmark')), bottom=tabs('admin', 'Disputes'))

S['m11-06-content-moderation'] = page(header('Content moderation') + chips(['Reported', 'Removed', 'All'], 0) + '<div style="height:10px"></div>' + ''.join(
    '<div class="card"><div class="between"><span class="pill %s">%s</span><span class="small muted">%s</span></div><div class="small muted" style="margin-top:6px">%s</div>'
    '<div style="margin-top:4px;padding:8px 10px;background:#f5f8f6;border-radius:8px;line-height:1.4">%s</div><div class="small muted" style="margin-top:6px">%s</div>'
    '<div class="row" style="gap:8px;margin-top:8px"><span class="btn sm out" style="flex:1">%s Keep</span><span class="btn sm red" style="flex:1">%s Remove</span></div></div>' % (
        c, reason, t, where, text, by, I('checkmark'), I('trash-outline')) for c, reason, t, where, text, by in [
        ('r', 'Spam', '30 min ago', 'Reply in Islamabad EV Owners', '"Cheap chargers for sale!!! WhatsApp 03xx-xxxxxxx for best price"', 'Reported by 4 users'),
        ('a', 'Misleading', '3 h ago', 'Q&amp;A answer', '"You can charge any EV with any plug, adapters are not needed."', 'Reported by Haider A.'),
        ('a', 'Abusive review', '1 d ago', "Review on Huzaifa's Home Charger", '"Worst host ever, total ****"', 'Reported by host')]),
    bottom=tabs('admin', 'Dashboard'))

S['m11-07-platform-reports'] = page(header('Platform reports') + """
%s
<div class="row" style="gap:8px;margin-top:10px"><div class="stat"><div class="v">Rs 9.8M</div><div class="k">Booking value</div></div><div class="stat"><div class="v">28.4k</div><div class="k">Sessions</div></div><div class="stat"><div class="v">612k</div><div class="k">kWh</div></div></div>
<div class="card" style="margin-top:10px"><div class="b">New users per week</div>%s</div>
<div class="card"><div class="b" style="margin-bottom:4px">Sessions by city</div>%s</div>
<div class="card"><div class="b" style="margin-bottom:4px">Station categories</div>%s</div>
<div class="btn">%s Export PDF / Excel</div>
""" % (chips(['This month', 'Last 3 months', 'This year'], 0),
       bars([40, 48, 55, 52, 63, 70, 74, 88], None, 80, ['W1', 'W3', 'W5', 'W8']),
       ''.join('<div class="between" style="margin:5px 0"><span style="width:84px">%s</span><div class="bar" style="flex:1"><div style="width:%d%%"></div></div><span class="small b" style="width:44px;text-align:right">%s</span></div>' % r for r in [
           ('Islamabad', 92, '11.2k'), ('Lahore', 70, '8.5k'), ('Karachi', 52, '6.3k'), ('Rawalpindi', 20, '2.4k')]),
       '<div class="row" style="gap:12px">%s</div>' % ''.join('<span class="row small" style="gap:4px"><span style="width:10px;height:10px;border-radius:3px;background:%s"></span>%s</span>' % c for c in [
           ('#078a55', 'Public 61%'), ('#e1251b', 'Business 27%'), ('#f59e0b', 'Home 12%')]) + '<div class="row" style="height:10px;border-radius:5px;overflow:hidden;margin-top:8px"><div style="width:61%;height:100%;background:#078a55"></div><div style="width:27%;height:100%;background:#e1251b"></div><div style="width:12%;height:100%;background:#f59e0b"></div></div>',
       I('download-outline')), bottom=tabs('admin', 'Dashboard'))

# ------------------------------------------------------------------ Module 12: Notification Center
def notif(icon, color, bg, title, body, time, unread=True):
    return '<div class="card" style="padding:10px 12px"><div class="row" style="align-items:flex-start;gap:10px"><div class="ico" style="width:34px;height:34px;font-size:18px;background:%s;color:%s">%s</div><div style="flex:1"><div class="between"><span class="b">%s</span>%s</div><div class="small muted" style="margin-top:2px;line-height:1.35">%s</div><div class="small faint" style="margin-top:3px">%s</div></div></div></div>' % (
        bg, color, I(icon), title, '<span class="dot"></span>' if unread else '', body, time)


S['m12-01-notification-center'] = page(big('Notifications', '<span class="between" style="display:flex"><span>4 unread</span><span class="green b">Mark all as read</span></span>') + chips(['All', 'Bookings', 'Charging', 'Maintenance', 'News'], 0) + """
<div class="lbl">Today</div>
%s%s%s
<div class="lbl">Earlier</div>
%s%s
""" % (notif('battery-charging', '#078a55', '#e2f4eb', 'Charging complete', 'Your BYD Atto 3 reached 80% at Blue Area Hub, Bay 1. Please unplug within 10 minutes.', '18:52'),
       notif('alert-circle', '#dc2626', '#fdecea', 'Overstay: 5 minutes over your slot', 'Another driver is waiting for Bay 1. Overstay fees apply after 10 minutes.', '19:05'),
       notif('checkmark-circle', '#078a55', '#e2f4eb', 'Booking confirmed · EV-CUG6P4', 'Fri 18 Dec, 10:00–10:30 at Blue Area Supercharge Hub, Bay 1.', '16:20'),
       notif('construct', '#b45309', '#fef3c7', 'Charger under maintenance', 'Bay 3 CHAdeMO at Blue Area Hub is offline today 14:00–17:00. Your booking moved to Bay 2.', 'Yesterday', True),
       notif('megaphone-outline', '#e1251b', '#fdecea', 'New station near you', 'Centaurus Mall EV Point is now live with 3 fast chargers.', 'Yesterday', False)),
    bottom=tabs('driver', 'Home'))

S['m12-02-notification-settings'] = page(header('Notification settings') + """
<div class="lbl" style="margin-top:0">Alert types</div>
<div class="card">%s</div>
<div class="lbl">Delivery</div>
<div class="card">%s</div>
<div class="lbl">Quiet hours</div>
<div class="card"><div class="between"><div><div class="b">Pause non-urgent alerts</div><div class="small muted">Charging and overstay alerts always come through</div></div><div class="sw on"></div></div>
<div class="row" style="gap:10px;margin-top:10px"><div class="input" style="flex:1"><span class="k">From</span>23:00</div><div class="input" style="flex:1"><span class="k">To</span>07:00</div></div></div>
""" % ('<div class="hr"></div>'.join('<div class="between"><div class="row"><div class="ico" style="width:34px;height:34px;font-size:18px">%s</div><div><div class="b">%s</div><div class="small muted">%s</div></div></div><div class="sw%s"></div></div>' % (
           I(ic), t, s, ' on' if on else '') for ic, t, s, on in [
           ('calendar', 'Bookings', 'Confirmations, reminders, cancellations', True), ('battery-charging', 'Charging', 'Charging complete, overstay, your turn in queue', True),
           ('construct', 'Maintenance', 'Status changes on chargers you booked', True), ('megaphone', 'Announcements', 'New stations and offers near you', False)]),
       '<div class="hr"></div>'.join('<div class="between"><div class="row">%s<span class="b">%s</span></div><div class="sw%s"></div></div>' % (
           I(ic, 'font-size:20px;color:#078a55;width:26px'), t, ' on' if on else '') for ic, t, on in [
           ('notifications-outline', 'In-app', True), ('phone-portrait-outline', 'Push notifications', True), ('mail-outline', 'Email', False)])),
    bottom=tabs('driver', 'Profile'))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        os.remove(os.path.join(OUT, f))
    for name, html in S.items():
        open(os.path.join(OUT, name + '.html'), 'w').write(html)
    print(len(S), 'mockups written to', OUT)
