import json, base64, gzip
data = base64.b64encode(gzip.compress(open('scripts/release/lines.json', 'rb').read())).decode()
code = base64.b64encode(gzip.compress(open('scripts/release/voice.py', 'rb').read())).decode()
def cell(src): return {'cell_type': 'code', 'metadata': {}, 'execution_count': None, 'outputs': [], 'source': src}
cells = [
    {'cell_type': 'markdown', 'metadata': {}, 'source': '# RizzTV voices\n1. Runtime > Change runtime type > **T4 GPU**\n2. Runtime > **Run all**\n3. Download the `voices-part*.zip` files and attach them in your chat with Claude.\n\nIf the runtime disconnects, Run all again. Allow Drive access so finished lines are kept.'},
    cell(f"import base64, gzip\nopen('/content/lines.json','wb').write(gzip.decompress(base64.b64decode('{data}')))\nopen('/content/voice.py','wb').write(gzip.decompress(base64.b64decode('{code}')))\nfrom google.colab import drive\ndrive.mount('/content/drive')"),
    cell("!apt-get -qq install -y espeak-ng ffmpeg > /dev/null\n!pip install -q uv\n!uv venv -q --seed --python 3.11 /content/tts\n!uv pip install -q -p /content/tts/bin/python chatterbox-tts==0.1.7 kokoro soundfile 'setuptools<81' https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"),
    cell("!/content/tts/bin/python /content/voice.py /content/lines.json /content/drive/MyDrive/rizztv-voices"),
    cell("import glob\nfrom google.colab import files\nfor z in sorted(glob.glob('/content/drive/MyDrive/rizztv-voices/voices-part*.zip')): files.download(z)"),
]
json.dump({'nbformat': 4, 'nbformat_minor': 5, 'metadata': {'accelerator': 'GPU', 'kernelspec': {'name': 'python3', 'display_name': 'Python 3'}}, 'cells': cells},
          open('scripts/release/rizztv-voices.ipynb', 'w'), indent=1)
