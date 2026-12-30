import json, subprocess, sys, os
D = os.path.dirname(os.path.abspath(__file__))
OUT = D + '/out'
FIN = D + '/final'
os.makedirs(FIN, exist_ok=True)

MODULES = [
    ('m4', 'Module 4', 'Cost Calculator', ['m4'], 1.0),
    ('m5', 'Module 5', 'Booking & Virtual Queue', ['m5'], 1.05),
    ('m6', 'Module 6', 'Charger Marketplace', ['m6a', 'm6b', 'm6c'], 1.22),
]
INTRO = 3.0
BG = '0xF2F6F4'

def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())

def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h}:{m:02d}:{s:05.2f}'

def ass(path, num, title, caps, total):
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Num,Inter,40,&H00548A0B,&H0,&H0,&H0,-1,0,0,0,100,100,2,0,1,0,0,7,140,0,0,1
Style: Title,Inter,76,&H00261A13,&H0,&H0,&H0,-1,0,0,0,100,100,0,0,1,0,0,7,140,0,0,1
Style: Cap,Inter,50,&H00261A13,&H0,&H0,&H0,0,0,0,0,100,100,0,0,1,0,0,7,140,0,0,1
Style: Big,Inter,120,&H00261A13,&H0,&H0,&H0,-1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1
Style: BigSub,Inter,64,&H00548A0B,&H0,&H0,&H0,-1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    ev.append(f'Dialogue: 0,{ts(0)},{ts(INTRO)},BigSub,,0,0,0,,{{\\pos(960,430)}}{num}')
    ev.append(f'Dialogue: 0,{ts(0)},{ts(INTRO)},Big,,0,0,0,,{{\\pos(960,570)}}{title}')
    ev.append(f'Dialogue: 0,{ts(INTRO)},{ts(total)},Num,,0,0,0,,{{\\pos(140,170)}}{num.upper()}')
    ev.append(f'Dialogue: 0,{ts(INTRO)},{ts(total)},Title,,0,0,0,,{{\\pos(140,225)}}{title}')
    for i, (t, text) in enumerate(caps):
        end = caps[i + 1][0] if i + 1 < len(caps) else total
        # wrap at ~30 chars
        words, lines, cur = text.split(), [], ''
        for w in words:
            if len(cur) + len(w) + 1 > 30 and cur: lines.append(cur); cur = w
            else: cur = (cur + ' ' + w).strip()
        lines.append(cur)
        body = '\\N'.join(lines)
        ev.append(f'Dialogue: 0,{ts(t)},{ts(end)},Cap,,0,0,0,,{{\\pos(132,466)\\fad(250,150)\\c&H00548A0B&\\b1}}▍')
        ev.append(f'Dialogue: 0,{ts(t)},{ts(end)},Cap,,0,0,0,,{{\\pos(185,470)\\fad(250,150)}}{body}')
    open(path, 'w').write(head + '\n'.join(ev) + '\n')

for key, num, title, scenes, speed in MODULES:
    caps, parts, t = [], [], INTRO
    for sc in scenes:
        marks = json.load(open(f'{OUT}/{sc}.json'))
        start = max(0, marks[0]['t'] - 0.4)
        end = dur(f'{OUT}/{sc}.webm') - 0.8
        parts.append((sc, start, end))
        for m in marks:
            caps.append((t + (m['t'] - start) / speed, m['text']))
        t += (end - start) / speed
    total = t
    ass(f'{FIN}/{key}.ass', num, title, caps, total)
    inputs, fl = [], []
    for i, (sc, s, e) in enumerate(parts):
        inputs += ['-i', f'{OUT}/{sc}.webm']
        fl.append(f'[{i}:v]trim={s:.2f}:{e:.2f},setpts=(PTS-STARTPTS)/{speed},fps=30,crop=430:932:0:0,scale=-2:980:flags=lanczos,setsar=1[v{i}]')
    n = len(parts)
    cat = ''.join(f'[v{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=0[ph]'
    fl.append(cat)
    fl.append(f'color=c={BG}:s=1920x1080:r=30:d={total:.2f}[bg]')
    fl.append(f'[bg]drawbox=x=1219:y=44:w=464:h=992:color=0x1E2A24:t=fill:enable=gte(t\\,{INTRO})[bg2]')
    fl.append(f'[ph]tpad=start_duration={INTRO}:color={BG}[ph2]')
    fl.append(f'[bg2][ph2]overlay=x=1225:y=50:shortest=0:enable=\'gte(t,{INTRO})\'[c]')
    fl.append(f"[c]subtitles={FIN}/{key}.ass:fontsdir=/usr/share/fonts[o]")
    cmd = ['ffmpeg', '-v', 'error', '-y'] + inputs + ['-filter_complex', ';'.join(fl), '-map', '[o]',
           '-t', f'{total:.2f}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', f'{FIN}/{key}.mp4']
    subprocess.run(cmd, check=True)
    print(key, round(total, 1), 's')
open(FIN + '/list.txt', 'w').write(''.join(f"file '{FIN}/{m[0]}.mp4'\n" for m in MODULES))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', FIN + '/list.txt', '-c', 'copy', FIN + '/demo-modules-4-5-6.mp4'], check=True)
