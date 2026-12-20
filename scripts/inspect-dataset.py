#!/usr/bin/env python3
"""Print report boundary and duplicate-ID counts for supplied weekly TXT files."""
import re, sys
from pathlib import Path
for name in sys.argv[1:]:
    text = Path(name).read_text(encoding='utf-8', errors='replace')
    ids = re.findall(r'(?m)^===\s*report\s+(.+?)\s*===\s*$', text)
    print(f'{name}: headers={len(ids)} unique_ids={len(set(ids))} duplicate_occurrences={len(ids)-len(set(ids))}')
