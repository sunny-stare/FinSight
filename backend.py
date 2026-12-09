"""Loopback-only, stateless research service."""
import math
import os
import re
import secrets
from collections import Counter
from functools import lru_cache
from threading import Lock

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field, StringConstraints
from typing import Annotated

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
gate = Lock()
MODEL = "BAAI/bge-small-en-v1.5"
REVISION = "5c38ec7c405ec4b44b94cc5a9bb96e735b38267a"


@lru_cache(maxsize=1)
def encoder():
    from sentence_transformers import SentenceTransformer
    import torch
    torch.set_num_threads(2)
    return SentenceTransformer(MODEL, revision=REVISION, device="cpu", local_files_only=True)


def chunks(text):
    result = []
    for paragraph in re.split(r'\n+', text):
        block = ''
        for line in re.split(r'(?<=[.!?])\s+', paragraph.strip()):
            if len(block) + len(line) > 680 and block:
                result.append(block)
                block = ''
            while len(line) > 680:
                result.append(line[:680])
                line = line[600:]
            block = (block + ' ' + line).strip()
        if block:
            result.append(block)
    return list(dict.fromkeys(result))


def tokens(text):
    return re.findall(r'\w+', text.casefold())


def lexical(query, passages):
    counts = [Counter(tokens(p)) for p in passages]
    avg = max(1, sum(c.total() for c in counts) / len(counts))
    scores = [0.] * len(counts)
    for term in set(tokens(query)):
        df = sum(term in c for c in counts)
        idf = math.log(1 + (len(counts) - df + .5) / (df + .5))
        for i, c in enumerate(counts):
            scores[i] += idf * c[term] * 2.2 / (c[term] + 1.2 * (.25 + .75 * c.total() / avg))
    return scores


def rank(query, passages):
    bm = lexical(query, passages)
    vectors = encoder().encode(['Represent this sentence for searching relevant passages: ' + query, *passages],
                               normalize_embeddings=True, batch_size=16, show_progress_bar=False)
    semantic = vectors[1:] @ vectors[0]
    order = lambda scores: sorted(range(len(scores)), key=scores.__getitem__, reverse=True)
    fused = [0.] * len(passages)
    for scores in [semantic, bm]:
        for position, i in enumerate(order(scores), 1):
            if scores is semantic or bm[i] > 0:
                fused[i] += 1 / (60 + position)
    return order(bm), order(semantic), sorted(order(semantic), key=fused.__getitem__, reverse=True)


class Selection(BaseModel):
    query: str = Field(min_length=1, max_length=120)
    documents: list[Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60000)]] = Field(min_length=1, max_length=10)


@app.post('/retrieve')
def retrieve(data: Selection, x_internal: str = Header(default='')):
    token = os.getenv('RETRIEVAL_TOKEN')
    if not token or not secrets.compare_digest(token, x_internal):
        raise HTTPException(403)
    if not gate.acquire(blocking=False):
        raise HTTPException(429)
    try:
        output = []
        for text in data.documents:
            parts = chunks(text)
            if len(parts) > 96:
                scores = lexical(data.query, parts)
                parts = [parts[i] for i in sorted(range(len(parts)), key=scores.__getitem__, reverse=True)[:96]]
            order = rank(data.query, parts)[2] if len(parts) > 1 else [0]
            picked = []
            for i in order:
                if sum(map(len, picked)) + len(parts[i]) + len(picked) <= 1580:
                    picked.append(parts[i])
                if len(picked) == 5:
                    break
            output.append('\n'.join(picked))
        return {'passages': output}
    finally:
        gate.release()


if __name__ == '__main__':
    import socket
    import uvicorn
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        print(sock.getsockname()[1], flush=True)
        uvicorn.Server(uvicorn.Config(app, access_log=False)).run(sockets=[sock])
