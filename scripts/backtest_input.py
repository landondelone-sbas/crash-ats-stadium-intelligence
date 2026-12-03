"""Stream the pinned 2021–25 NFL final-score archive as JSON for backtest.mjs."""
import csv
import io
import json
from datetime import datetime
from urllib.request import urlopen
from zoneinfo import ZoneInfo
from import_schedule import URL

def load():
    with urlopen(URL, timeout=40) as response:
        records = csv.DictReader(io.StringIO(response.read().decode()))
        games = []
        for r in records:
            if r['season'] not in {'2021','2022','2023','2024','2025'} or r['game_type'] != 'REG':
                continue
            if not (r['away_score'] and r['home_score']):
                continue
            kickoff = datetime.fromisoformat(r['gameday']+'T'+r['gametime']).replace(tzinfo=ZoneInfo('America/New_York'))
            games.append(dict(id=r['game_id'],season=int(r['season']),date=r['gameday'],kickoff=kickoff.isoformat(),
                              home=r['home_team'],away=r['away_team'],site=r['location']=='Neutral',
                              final=[int(r['away_score']),int(r['home_score'])]))
    return sorted(games,key=lambda g:(g['kickoff'],g['id']))

if __name__ == '__main__':
    print(json.dumps(load()))
