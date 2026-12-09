"""Small synthetic diagnostic. Each question has one relevant paragraph."""
import json
import subprocess
from backend import rank

from pathlib import Path

data = json.loads((Path(__file__).parent / 'datasets/original-v1.json').read_text())
texts = {d['id']: d['text'] for d in data['documents']}
cases = [(q['query'], texts[q['target']]) for q in data['questions']]

if __name__ == '__main__':
    questions, corpus = zip(*cases)
    js = """import {search} from './research.js'
    const [qs,docs]=JSON.parse(process.argv[1])
    console.log(JSON.stringify(qs.map(q=>search(docs.map(text=>({text})),q).map(hit=>hit.index))))"""
    old = json.loads(subprocess.check_output(['node','--input-type=module','-e',js,json.dumps([questions,corpus])]))
    results = {name:[] for name in ['original','BM25','BGE','hybrid']}
    for target, question in enumerate(questions):
        for name, order in zip(results,[old[target], *rank(question,corpus)]):
            results[name].append(order.index(target)+1 if target in order else None)
    for name, ranks in results.items():
        print(name, 'top1', ranks.count(1), 'top3', sum(bool(r and r<=3) for r in ranks),
              'MRR', round(sum(1/r for r in ranks if r)/len(ranks),3), ranks)
