import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from refresh_nfl import extract_odds, append_revisions, resolve_venue


class OddsTests(unittest.TestCase):
    def test_uses_home_close_line_and_total_with_provider(self):
        competition = {'odds': [{'provider': {'displayName': 'DraftKings'},
                                 'details': 'MIN -6', 'spread': 6,
                                 'pointSpread': {'home': {'close': {'line': '+6'}}},
                                 'overUnder': 39.5}]}
        self.assertEqual(extract_odds(competition),
                         {'homeSpread': 6.0, 'total': 39.5, 'provider': 'DraftKings'})

    def test_home_favorite_and_pick(self):
        for line, expected in [('-3.5', -3.5), ('PK', 0.0)]:
            with self.subTest(line=line):
                self.assertEqual(extract_odds({'odds': [{'pointSpread': {'home': {'close': {'line': line}}}}]})['homeSpread'], expected)

    def test_missing_or_invalid_market_is_not_invented(self):
        self.assertIsNone(extract_odds({'odds': []}))
        self.assertIsNone(extract_odds({'odds': [{'spread': 6, 'details': 'MIN -6'}]}))
        self.assertEqual(extract_odds({'odds': [{'overUnder': 44.5}]}),
                         {'homeSpread': None, 'total': 44.5, 'provider': 'ESPN-listed market'})
        self.assertEqual(extract_odds({'odds': [{'pointSpread': None, 'overUnder': 42}]}),
                         {'homeSpread': None, 'total': 42, 'provider': 'ESPN-listed market'})
        self.assertIsNone(extract_odds({'odds': [{'overUnder': 'NaN', 'pointSpread': {'home': {'close': {'line': 'bad'}}}}]}))


class RevisionTests(unittest.TestCase):
    def test_idempotent_refresh_then_move_and_cancel(self):
        initial={'kickoff':'2026-12-13T18:00:00Z','date':'2026-12-13','final':None,
                 'status':'scheduled','venueId':'ne'}
        ledger={}
        append_revisions(ledger,{'game':initial},'2026-12-01T00:00:00Z')
        append_revisions(ledger,{'game':initial},'2026-12-01T06:00:00Z')
        self.assertEqual(len(ledger['game']),1)
        moved={**initial,'kickoff':'2026-12-14T01:20:00Z','date':'2026-12-13','venueId':'inglewood'}
        append_revisions(ledger,{'game':moved},'2026-12-02T00:00:00Z')
        cancelled={**moved,'kickoff':None,'date':None,'status':'cancelled'}
        append_revisions(ledger,{'game':cancelled},'2026-12-03T00:00:00Z')
        self.assertEqual([r['revision'] for r in ledger['game']],[1,2,3])
        self.assertEqual(ledger['game'][0]['venueId'],'ne')
        self.assertEqual(ledger['game'][-1]['status'],'cancelled')

    def test_provider_venue_id_is_mapped_or_explicitly_unknown(self):
        self.assertEqual(resolve_venue({'id':'7065','fullName':'SoFi Stadium'}),'inglewood')
        self.assertIsNone(resolve_venue({'id':'unmapped','fullName':'Mystery Field'}))


if __name__ == '__main__':
    unittest.main()
