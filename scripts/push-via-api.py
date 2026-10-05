#!/usr/bin/env python3
"""Upload the committed Git tree through GitHub's API when Git HTTPS is unavailable.
Uses gh's existing credentials without reading or printing their values.
Only works on an initialized repository. Updates main without force.
"""
import base64
from concurrent.futures import ThreadPoolExecutor
import json
import subprocess

REPO = 'ditrois/kunci-gitar-bali'

def api(path, body=None, method="POST"):
    cmd = ['gh', 'api', f'repos/{REPO}/{path}']
    if body is not None:
        cmd += ['--method', method, '--input', '-']
    result = subprocess.run(cmd, input=json.dumps(body) if body is not None else None,
                            text=True, capture_output=True, check=True)
    return json.loads(result.stdout)

parent = api('git/ref/heads/main')['object']['sha']
records = subprocess.check_output(['git', 'ls-tree', '-r', '-z', 'HEAD']).split(b'\0')

def upload(record):
    meta, path = record.split(b'\t', 1)
    mode, kind, sha = meta.decode().split()
    if kind != 'blob':
        raise ValueError('Only blob entries are supported')
    data = subprocess.check_output(['git', 'cat-file', 'blob', sha])
    blob = api('git/blobs', {'content': base64.b64encode(data).decode(), 'encoding': 'base64'})
    if blob['sha'] != sha:
        raise ValueError(f'Blob hash mismatch: {path.decode()}')
    return {'path': path.decode(), 'mode': mode, 'type': 'blob', 'sha': sha}

with ThreadPoolExecutor(max_workers=4) as pool:
    entries = list(pool.map(upload, [r for r in records if r]))
tree = api('git/trees', {'tree': entries})
local_tree = subprocess.check_output(['git', 'rev-parse', 'HEAD^{tree}'], text=True).strip()
if tree['sha'] != local_tree:
    raise ValueError('Remote tree does not match local committed tree')
message = subprocess.check_output(['git', 'log', '-1', '--format=%B'], text=True).strip()
commit = api('git/commits', {'message': message,
                            'tree': tree['sha'], 'parents': [parent]})
# GitHub rejects a non-fast-forward update if another writer moves the branch.
api('git/refs/heads/main', {'sha': commit['sha'], 'force': False}, method='PATCH')
print(json.dumps({'commit': commit['sha'], 'tree': tree['sha'], 'files': len(entries)}))
