"""Persist bounded generated files without overwriting previous executions."""
import base64
import os
import re
import uuid
from pathlib import Path
from .schema import valid_file_name

def persist_generated(files,title):
    configured=os.getenv('SPANDY_USER_FILES_DIR')
    if not configured or not files:return {}
    root=Path(configured).resolve()
    slug=re.sub(r'[^\w -]','',title,flags=re.UNICODE).strip()[:60] or 'Program'
    folder=root/(slug+'-'+uuid.uuid4().hex[:12])
    folder.mkdir(parents=True,exist_ok=False)
    saved={}
    for name,data in files.items():
        if not valid_file_name(name):raise ValueError('Invalid generated file name.')
        target=folder/name
        target.write_bytes(base64.b64decode(data,validate=True))
        saved[name]=str(target)
    return saved
