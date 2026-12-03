"""Refresh kickoff decisions and completed scores as one validated, atomic snapshot."""
import json, os, tempfile
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from urllib.request import urlopen
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
ET = ZoneInfo('America/New_York')
aliases = {'LAR':'LA','WSH':'WAS'}
def fetch_week(week):
    url=f'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?dates=2026&seasontype=2&week={week}'
    with urlopen(url,timeout=25) as res: events=json.load(res)['events']
    rows={}
    for event in events:
        c=event['competitions'][0]
        teams={t['homeAway']:t for t in c['competitors']}
        def code(side):
            abbr=teams[side]['team']['abbreviation']
            return aliases.get(abbr,abbr)
        key=f"2026_{week:02}_{code('away')}_{code('home')}"
        if key in rows: raise ValueError(key)
        status=c['status']['type']
        verified=c.get('timeValid') is True and status['name'] not in ('STATUS_POSTPONED','STATUS_CANCELED','STATUS_DELAYED')
        kickoff=datetime.fromisoformat(c['date'].replace('Z','+00:00')) if verified else None
        rows[key]=dict(kickoff=kickoff.isoformat().replace('+00:00','Z') if kickoff else None,
                       date=kickoff.astimezone(ET).date().isoformat() if kickoff else None,
                       final=[int(teams[s]['score']) for s in ('away','home')] if status['completed'] and status['name']=='STATUS_FINAL' else None)
    return rows
def main():
    base=json.loads((ROOT/'data/games.json').read_text())
    with ThreadPoolExecutor(max_workers=4) as pool:
        rows={k:v for group in pool.map(fetch_week,range(1,19)) for k,v in group.items()}
    if set(rows)!={g['id'] for g in base}: raise ValueError('Incomplete or changed matchups. Prior snapshot retained.')
    output={'checked':datetime.now(timezone.utc).isoformat(),'games':rows}
    for folder in [ROOT/'data',ROOT/'dist/data']:
        if folder.exists():
            with tempfile.NamedTemporaryFile('w',dir=folder,delete=False) as tmp:
                json.dump(output,tmp,separators=(',',':'))
            os.replace(tmp.name,folder/'schedule-update.json')
    print(len(rows),'games;',sum(not r['kickoff'] for r in rows.values()),'pending;',sum(r['final'] is not None for r in rows.values()),'finals.')
if __name__=='__main__': main()
