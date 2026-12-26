"""Voice every line with Chatterbox-Turbo. All voices are synthetic: each character's
reference clip is generated with Kokoro, so no real person's voice is used.
Resumable: lines that already have a file are skipped."""
import json, os, re, subprocess, sys, zlib, zipfile
import numpy as np, soundfile as sf, torch
from kokoro import KPipeline
from huggingface_hub import snapshot_download
from chatterbox.tts_turbo import ChatterboxTurboTTS

OUT = sys.argv[2] if len(sys.argv) > 2 else '/content/voices'
lines = json.load(open(sys.argv[1]))

# Recurring leads keep one fixed voice everywhere.
FIXED = {'Narrator': ('bm_george', .95), 'Matthew': ('am_michael', 1.0), 'Kyle': ('am_puck', 1.05),
         'Mara Reed': ('af_heart', 1.0), 'Silas Vance': ('am_onyx', .9), 'Tomas Vega': ('am_eric', 1.02),
         'Dale Kovacs': ('am_santa', .95), 'Leo Lafenetre': ('bm_fable', 1.0)}
for alias, lead in {'Dr. Matthew': 'Matthew', 'Chef Matthew': 'Matthew', 'Mayor Matthew': 'Matthew', 'Coach Kyle': 'Kyle',
                    'Deputy Kyle': 'Kyle', 'Sous Chef Kyle': 'Kyle'}.items():
    FIXED[alias] = FIXED[lead]
WOMEN = re.compile(r"\b(Barb|Bea|Bex|Cora|Dana|Derya|Dot|Duchess|Ethel|Evelyn|Juno|Lady|Linda|Lorraine|Mabel|Mags|MAGS|DANA|Maude|MAUDE|Mo|Mrs|Ms|Nadine|Nana|Nora|Patricia|Patty|Pip|Sharon|Wen|Isolde|Marchetti|Reyes|Atty\. Linda)\b", re.I)
female = ['af_bella', 'af_nova', 'af_sarah', 'af_kore', 'af_jessica', 'af_aoede', 'af_river', 'af_sky', 'af_alloy', 'bf_emma', 'bf_isabella', 'bf_alice', 'bf_lily']
male = ['am_adam', 'am_echo', 'am_fenrir', 'am_liam', 'bm_daniel', 'bm_lewis', 'am_eric', 'am_onyx', 'bm_fable']

# Newer series say each speaker's gender and are cast per show, so namesakes in two shows stay separate.
def key(l):
    return f"{l['title']}/{l['who']}" if l.get('gender') and l['who'] not in FIXED else l['who']

cast, used = {}, {}
for who in sorted({key(l) for l in lines}):
    mine = [l for l in lines if key(l) == who]
    titles = {l['title'] for l in mine}
    if who in FIXED:
        cast[who] = FIXED[who]
    else:
        gender = mine[0].get('gender')
        pool = female if (gender == 'f' if gender else WOMEN.search(who)) else male
        start = zlib.crc32(who.encode())
        taken = set().union(*(used.get(t, set()) for t in titles))
        voice = next((pool[(start + n) % len(pool)] for n in range(len(pool)) if pool[(start + n) % len(pool)] not in taken), pool[start % len(pool)])
        cast[who] = (voice, [.94, 1.0, 1.06][start % 3])
    for t in titles:
        used.setdefault(t, set()).add(cast[who][0])

os.makedirs(f'{OUT}/refs', exist_ok=True)
REF_TEXT = ("Good evening, and thank you for joining us. I have been looking forward to this all week. "
            "There is quite a lot to get through, so let us take it one thing at a time.")
pipes = {}
def reference(voice, speed):
    path = f'{OUT}/refs/{voice}-{speed}.wav'
    if not os.path.exists(path):
        lang = voice[0]
        pipes.setdefault(lang, KPipeline(lang_code=lang))
        audio = np.concatenate([np.asarray(chunk.audio) for chunk in pipes[lang](REF_TEXT, voice=voice, speed=speed)])
        sf.write(path, audio, 24000)
    return path

if not torch.cuda.is_available():
    sys.exit('No GPU. In Colab: Runtime > Change runtime type > T4 GPU.')
model = ChatterboxTurboTTS.from_local(snapshot_download('ResembleAI/chatterbox-turbo', token=False,
    allow_patterns=['*.safetensors', '*.json', '*.txt', '*.pt', '*.model']), 'cuda')

failed, current = [], None
for n, line in enumerate(sorted(lines, key=lambda l: cast[key(l)])):
    path = f"{OUT}/lines/{line['title']}/{line['i']}.ogg"
    if os.path.exists(path):
        continue
    os.makedirs(os.path.dirname(path), exist_ok=True)
    try:
        if current != cast[key(line)]:
            current = cast[key(line)]
            model.prepare_conditionals(reference(*current))
        audio = model.generate(line['text']).squeeze().cpu().numpy()
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(model.sr), '-ac', '1', '-i', 'pipe:0',
                        '-c:a', 'libopus', '-b:a', '48k', path + '.part.ogg'], input=audio.astype('<f4').tobytes(), check=True)
        os.replace(path + '.part.ogg', path)
    except Exception as error:
        failed.append((line['title'], line['i'], str(error)[:200]))
    if n % 50 == 0:
        print(f'{n}/{len(lines)} lines', flush=True)

# Zips small enough to attach to a chat.
files = sorted(os.path.join(d, f) for d, _, fs in os.walk(f'{OUT}/lines') for f in fs if f.endswith('.ogg') and '.part' not in f)
part, size, archive = 0, 0, None
for f in files:
    if archive is None or size > 25e6:
        if archive: archive.close()
        part, size = part + 1, 0
        archive = zipfile.ZipFile(f'{OUT}/voices-part{part}.zip', 'w', zipfile.ZIP_STORED)
    archive.write(f, os.path.relpath(f, f'{OUT}/lines'))
    size += os.path.getsize(f)
if archive: archive.close()
json.dump(cast, open(f'{OUT}/cast.json', 'w'), indent=1)
print(f'Done: {len(files)} of {len(lines)} lines in {part} zip files. Failed: {len(failed)}', failed[:10])
