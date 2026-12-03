from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json,time
from import_aerials import get,sites,OUT,ROOT

def build(site):
    results={}
    for label,radius in [('aerials',520),('surroundings',2000)]:
        output=ROOT/'data'/label
        output.mkdir(exist_ok=True)
        for attempt in range(3):
            try:
                _,meta=get(site,radius=radius,resolution=2048,output=output)
                results[label]=meta
                break
            except Exception:
                if attempt==2:raise
                time.sleep(2)
    return site['id'],results

if __name__=='__main__':
    with ThreadPoolExecutor(max_workers=4) as pool:
        rows=dict(pool.map(build,sites))
    for label in ['aerials','surroundings']:
        (ROOT/'data'/label/'index.json').write_text(json.dumps({k:v[label] for k,v in rows.items()},indent=2))
