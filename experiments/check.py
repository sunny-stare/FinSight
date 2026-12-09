"""Audit committed retrieval artifacts without downloading a model."""
import csv
import hashlib
import json
from pathlib import Path
from xml.etree import ElementTree

base = Path(__file__).parent
run = base/'run-v1'
meta = json.loads((run/'environment.json').read_text())
ElementTree.parse(run/'ranking.svg')
with (run/'metrics.csv').open() as f:
    metrics = list(csv.DictReader(f))
assert len(metrics) == 8
for metric in metrics:
    name, method = metric['dataset'], metric['method']
    path = base.parent/'datasets'/(name+'.json')
    lf = path.read_bytes().replace(b'\r\n', b'\n')
    assert meta['sha256'][path.name] in {hashlib.sha256(b).hexdigest() for b in (lf, lf.replace(b'\n', b'\r\n'))}
    data = json.loads(path.read_bytes())
    rows = [json.loads(s) for s in (run/(name+'.jsonl')).read_text().splitlines()]
    ids = {d['id'] for d in data['documents']}
    ranks, empty = [], []
    for q, row in zip(data['questions'], rows, strict=True):
        assert all(row[k] == v for k, v in q.items())
        order = row['orders'][method]
        assert set(order) <= ids and len(set(order)) == len(order)
        if method != 'keyword':
            assert set(order) == ids
        if q['target'] is None:
            empty.append(not order)
            continue
        r = order.index(q['target'])+1 if q['target'] in order else 0
        assert r == row['rank'][method]
        ranks.append(r)
    actual = [len(ranks), ranks.count(1), sum(0 < r <= 3 for r in ranks),
              round(sum(1/r for r in ranks if r)/len(ranks), 6), len(empty), sum(empty)]
    assert actual == [float(metric[k]) for k in ['n','top1','top3','mrr','absent','empty_on_absent']]
print('All eight retrieval summaries match the datasets and raw rankings.')
