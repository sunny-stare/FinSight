"""Run from the repository root. Use a new directory for every run."""
import csv
import hashlib
import json
import math
import os
import platform
import statistics
import subprocess
import sys
from pathlib import Path
from time import perf_counter

from backend import MODEL, REVISION, rank

KEYWORD = """
import {search} from './research.js'
import {readFileSync} from 'node:fs'
const {questions,documents}=JSON.parse(readFileSync(0,'utf8'))
console.log(JSON.stringify(questions.map(q=>{
  const start=performance.now()
  const ids=[...new Set(search(documents,q.query).map(r=>documents[r.index].id))]
  return [ids,performance.now()-start]
})))
"""


def summarize(rows, method):
    ranks = [r['rank'][method] for r in rows if r['target']]
    negatives = [r for r in rows if not r['target']]
    return dict(n=len(ranks), top1=ranks.count(1),
                top3=sum(0 < n <= 3 for n in ranks),
                mrr=round(sum(1/n for n in ranks if n)/len(ranks), 6),
                absent=len(negatives),
                empty_on_absent=sum(not r['orders'][method] for r in negatives))


def run(path, out):
    data = json.loads(path.read_bytes())
    docs = data['documents']
    ids = [d['id'] for d in docs]
    corpus = [d['text'] for d in docs]
    queries = data['questions']
    assert len(set(ids)) == len(ids)
    assert len(set(q['id'] for q in queries)) == len(queries)
    keywords = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', KEYWORD], input=path.read_bytes()))
    rows = []
    for q, (hits, ms) in zip(queries, keywords, strict=True):
        target = q['target']
        assert target is None or target in ids
        start = perf_counter()
        ranked = rank(q['query'], corpus)
        elapsed = (perf_counter()-start)*1000
        orders = {'keyword': hits}
        for name, indices in zip(['BM25', 'BGE', 'hybrid'], ranked, strict=True):
            assert sorted(indices) == list(range(len(ids)))
            orders[name] = [ids[i] for i in indices]
        ranks = {k: v.index(target)+1 if target in v else 0 for k, v in orders.items()}
        rows.append(dict(**q, orders=orders, rank=ranks, keyword_ms=round(ms, 4),
                         combined_ms=round(elapsed, 3)))
    (out / (path.stem+'.jsonl')).write_text(''.join(json.dumps(r)+'\n' for r in rows))
    for key in ['keyword_ms', 'combined_ms']:
        times = sorted(r[key] for r in rows)
        print(path.stem, key, statistics.median(times), times[math.ceil(.95*len(times))-1])
    return [dict(dataset=path.stem, method=m, **summarize(rows, m)) for m in orders]


def chart(stats, out):
    svg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 390" font-family="sans-serif" fill="#173831">',
           '<rect width="720" height="390" fill="#fafbf8"/>',
           '<text x="24" y="32" font-size="21">Mean reciprocal rank · higher is better</text>']
    for i, row in enumerate(stats):
        y = 68 + i*37 + (15 if i >= 4 else 0)
        color = '#19765e' if i >= 4 else '#436397'
        svg.append(f'<text x="24" y="{y}">{row["dataset"]} / {row["method"]}</text>'
                   f'<rect x="235" y="{y-15}" width="{380*row["mrr"]}" height="18" fill="{color}"/>'
                   f'<text x="640" y="{y}">{row["mrr"]:.3f}</text>')
    (out/'ranking.svg').write_text(''.join(svg)+'</svg>', encoding='utf8')


if __name__ == '__main__':
    import torch
    torch.set_num_threads(4)
    out = Path(sys.argv[1])
    out.mkdir(parents=True)
    paths = [Path('datasets')/(name+'-v1.json') for name in ['original', 'contrast']]
    meta = dict(python=sys.version, platform=platform.platform(), cpu=platform.processor(),
                torch=torch.__version__, threads=torch.get_num_threads(), model=MODEL,
                revision=REVISION, hashseed=os.getenv('PYTHONHASHSEED'),
                node=subprocess.check_output(['node','-v'], text=True).strip(),
                commit=subprocess.check_output(['git','rev-parse','HEAD'], text=True).strip(),
                sha256={p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in paths})
    (out/'environment.json').write_text(json.dumps(meta, indent=2))
    rank('warm up', ['one', 'two'])
    stats = [s for p in paths for s in run(p, out)]
    with (out/'metrics.csv').open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=stats[0])
        writer.writeheader()
        writer.writerows(stats)
    chart(stats, out)
