#!/usr/bin/env python3
"""Writes vocab.json from the code that draws. Run it after adding a place, animal, vehicle, action, hat ..."""
import json; from pathlib import Path; import engine
v = engine.ask(dict(dev="vocab"), 60, quiet=True); p = Path(__file__).with_name("vocab.json"); p.write_text(json.dumps(v, ensure_ascii=False).replace('], "', '],\n"').replace('}, "height"', '},\n"height"') + "\n", encoding="utf-8"); print(p.name, {k: len(x) for k, x in v.items()})
