"""Rebuild the Dec 3 schedule snapshot with Python 3.9+ and IANA tzdata."""
import csv
import io
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen
from zoneinfo import ZoneInfo

REVISION = "807a5c56ef0e8b3cac6d2dbff92c678165ecac81"
URL = f"https://raw.githubusercontent.com/nflverse/nfldata/{REVISION}/data/games.csv"
# NFL week 16/17 schedule pages still list these fixtures without dates.
PENDING = set("16_TB_ATL 16_CIN_IND 16_WAS_MIN 16_CAR_PIT 17_WAS_JAX 17_KC_LAC 17_DEN_NE 17_LA_TB".split())
INTERNATIONAL = {
    "Melbourne Cricket Ground": "melbourne", "Maracana Stadium": "rio",
    "Tottenham Hotspur Stadium": "tottenham", "Wembley Stadium": "wembley",
    "Stade de France": "paris", "Bernabeu": "madrid",
    "FC Bayern Munich Stadium": "munich", "Estadio Banorte": "mexico",
}

def main():
    with urlopen(URL, timeout=30) as response:
        rows = csv.DictReader(io.StringIO(response.read().decode()))
        games = []
        for row in rows:
            if row["season"] != "2026" or row["game_type"] != "REG":
                continue
            pending = row["week"] == "18" or row["game_id"][5:] in PENDING
            kickoff = None
            if not pending:
                eastern = datetime.fromisoformat(f'{row["gameday"]}T{row["gametime"]}').replace(tzinfo=ZoneInfo("America/New_York"))
                kickoff = eastern.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
            games.append(dict(id=row["game_id"], week=int(row["week"]),
                              date=None if pending else row["gameday"], kickoff=kickoff,
                              away=row["away_team"], home=row["home_team"],
                              site=INTERNATIONAL[row["stadium"]] if row["location"] == "Neutral" else None))
    assert len(games) == len({g["id"] for g in games}) == 272
    output = Path(__file__).resolve().parents[1] / "data/games.json"
    output.parent.mkdir(exist_ok=True)
    output.write_text("[\n" + ",\n".join("  " + json.dumps(g) for g in games) + "\n]\n", encoding="utf-8")
    print(f"Imported {len(games)} games from {REVISION}, {sum(g['kickoff'] is None for g in games)} pending.")

if __name__ == "__main__":
    main()
