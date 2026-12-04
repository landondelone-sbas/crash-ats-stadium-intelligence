import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from refresh_nfl import extract_odds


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


if __name__ == '__main__':
    unittest.main()
