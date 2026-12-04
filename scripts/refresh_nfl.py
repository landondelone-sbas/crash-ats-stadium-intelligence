"""Refresh kickoff decisions and completed scores as one validated, atomic snapshot."""
import json, math, os, re, tempfile
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from urllib.request import urlopen
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
ET = ZoneInfo('America/New_York')
aliases = {'LAR':'LA','WSH':'WAS'}
VENUE_IDS=json.loads((ROOT/'data/espn-venue-map.json').read_text())

def resolve_venue(venue):
    return VENUE_IDS.get(str((venue or {}).get('id')))

def append_revisions(ledger,rows,checked):
    """Append a dated revision only when a game's schedule, status, venue or final changes."""
    fields=('kickoff','date','status','venueId','final')
    for game_id,row in rows.items():
        versions=ledger.setdefault(game_id,[])
        current={field:row.get(field) for field in fields}
        if versions and all(versions[-1].get(field)==current[field] for field in fields):
            row['revision']=versions[-1]['revision']
            row['revisedAt']=versions[-1]['retrievedAt']
            continue
        revision={'revision':len(versions)+1,'retrievedAt':checked,**current}
        versions.append(revision)
        row['revision']=revision['revision']
        row['revisedAt']=checked
    return ledger

def extract_odds(competition):
    """Keep only sourced, close home spread and total; never infer a sign from 'details'."""
    for market in competition.get('odds') or []:
        if not isinstance(market,dict): continue
        spread=market.get('pointSpread') or {}
        home=spread.get('home') or {}
        close=home.get('close') or {}
        line=close.get('line')
        home_spread=None
        if isinstance(line,str):
            line=line.strip().upper()
            if line in ('PK','PICK','EVEN'):
                home_spread=0.0
            elif re.fullmatch(r'[+-]?\d+(?:\.5)?',line):
                home_spread=float(line)
                if abs(home_spread)>50: home_spread=None
        total=market.get('overUnder')
        if isinstance(total,bool) or not isinstance(total,(int,float)) or not math.isfinite(total) or not 0<total<150:
            total=None
        if home_spread is None and total is None:
            continue
        provider=market.get('provider') or {}
        if not isinstance(provider,dict): provider={}
        name=provider.get('displayName') or provider.get('name') or 'ESPN-listed market'
        return {'homeSpread':home_spread,'total':total,'provider':name}
    return None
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
        state={'STATUS_FINAL':'final','STATUS_POSTPONED':'postponed','STATUS_CANCELED':'cancelled',
               'STATUS_DELAYED':'delayed'}.get(status['name'],'in_progress' if status.get('state')=='in' else
               'scheduled' if verified else 'time_tbd')
        provider_venue=c.get('venue') or {}
        rows[key]=dict(kickoff=kickoff.isoformat().replace('+00:00','Z') if kickoff else None,
                       date=kickoff.astimezone(ET).date().isoformat() if kickoff else None,
                       final=[int(teams[s]['score']) for s in ('away','home')] if status['completed'] and status['name']=='STATUS_FINAL' else None,
                       status=state,venueId=resolve_venue(provider_venue),
                       providerVenueName=provider_venue.get('fullName'),odds=extract_odds(c))
    return rows
def main():
    base=json.loads((ROOT/'data/games.json').read_text())
    with ThreadPoolExecutor(max_workers=4) as pool:
        rows={k:v for group in pool.map(fetch_week,range(1,19)) for k,v in group.items()}
    if set(rows)!={g['id'] for g in base}: raise ValueError('Incomplete or changed matchups. Prior snapshot retained.')
    checked=datetime.now(timezone.utc).isoformat()
    ledger_path=ROOT/'data/schedule-revisions.json'
    ledger=json.loads(ledger_path.read_text()) if ledger_path.exists() else {}
    append_revisions(ledger,rows,checked)
    output={'checked':checked,'games':rows}
    for folder in [ROOT/'data',ROOT/'dist/data']:
        if folder.exists():
            with tempfile.NamedTemporaryFile('w',dir=folder,delete=False) as tmp:
                json.dump(output,tmp,separators=(',',':'))
            os.replace(tmp.name,folder/'schedule-update.json')
    with tempfile.NamedTemporaryFile('w',dir=ledger_path.parent,delete=False,encoding='utf-8') as tmp:
        json.dump(ledger,tmp,separators=(',',':'))
    os.replace(tmp.name,ledger_path)
    print(len(rows),'games;',sum(not r['kickoff'] for r in rows.values()),'pending;',sum(r['final'] is not None for r in rows.values()),'finals.')
if __name__=='__main__': main()
