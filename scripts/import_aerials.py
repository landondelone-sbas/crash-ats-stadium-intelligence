"""Fetch RGB USDA NAIP cutouts from the Planetary Computer STAC collection."""
import json, math, re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from io import BytesIO
import requests
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
API = 'https://planetarycomputer.microsoft.com/api'
OUT = ROOT / 'data/aerials'
OUT.mkdir(exist_ok=True)
sites = [json.loads(s) for s in re.findall(r'^  (\{"id":.*?\})[,]?$', (ROOT / 'data/league.js').read_text(encoding='utf8'), re.M)][:30]

def get(site, radius=520, resolution=1024, output=OUT):
    lat, lon = site['lat'], site['lon']
    dy = radius / 111320
    dx = dy / math.cos(math.radians(lat))
    box = [lon-dx,lat-dy,lon+dx,lat+dy]
    coords = ','.join(f'{x:.7f}' for x in box)
    res = requests.get(f'{API}/stac/v1/search', params=dict(collections='naip',bbox=coords,limit=35,sortby='-properties.datetime'),timeout=30)
    res.raise_for_status()
    layers = []
    merged = Image.new('RGBA',(resolution,resolution))
    for item in res.json()['features']:
        url = f'{API}/data/v1/item/bbox/{coords}/{resolution}x{resolution}.png'
        r = requests.get(url,params={'collection':'naip','item':item['id'],'assets':'image','asset_bidx':'image|1,2,3'},timeout=50)
        r.raise_for_status()
        im = Image.open(BytesIO(r.content)).convert('RGBA')
        # Fill only holes in more recent imagery.
        merged = Image.alpha_composite(im,merged)
        layers.append([item['id'],item['properties']['datetime'][:10]])
        if merged.getchannel('A').getextrema()[0] == 255: break
    if not layers or merged.getchannel('A').getextrema()[0] != 255: raise ValueError('Incomplete coverage '+site['id'])
    merged.convert('RGB').save(output/(site['id']+'.jpg'),quality=94)
    print(site['id'], layers[0],flush=True)
    return site['id'],dict(box=box, layers=layers)

if __name__=='__main__':
    with ThreadPoolExecutor(max_workers=5) as pool:
        manifest = dict(pool.map(get,sites))
    (OUT/'index.json').write_text(json.dumps(manifest,indent=2))
