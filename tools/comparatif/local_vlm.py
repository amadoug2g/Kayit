import json, sys, time, torch
from pathlib import Path
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import bench
from transformers import AutoProcessor, AutoModelForImageTextToText
MID = sys.argv[1] if len(sys.argv) > 1 else 'Qwen/Qwen2.5-VL-3B-Instruct'
nom = MID.split('/')[-1].lower() + '-local-cpu'
torch.set_num_threads(4)
proc = AutoProcessor.from_pretrained(MID, min_pixels=256*28*28, max_pixels=1280*28*28)
model = AutoModelForImageTextToText.from_pretrained(MID, torch_dtype=torch.bfloat16).eval()
for doc in bench.DOCS:
    dest = bench.RES / f'{nom}__{doc}.json'
    if dest.exists(): continue
    im = Image.open(bench.PAPIERS / doc).convert('RGB'); im.thumbnail((1600, 1600))
    msgs = [{'role': 'user', 'content': [{'type': 'image', 'image': im}, {'type': 'text', 'text': bench.CONSIGNE}]}]
    inputs = proc.apply_chat_template(msgs, add_generation_prompt=True, tokenize=True, return_dict=True, return_tensors='pt')
    t = time.time()
    with torch.no_grad():
        out = model.generate(**inputs, max_new_tokens=1500, do_sample=False)
    txt = proc.batch_decode(out[:, inputs['input_ids'].shape[1]:], skip_special_tokens=True)[0]
    dest.write_text(json.dumps({'sortie': bench.lire_json(txt), 'duree_s': round(time.time() - t, 1)}, ensure_ascii=False, indent=1))
    print(nom, doc, round(time.time() - t), 's', flush=True)
