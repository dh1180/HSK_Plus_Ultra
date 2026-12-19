import runpy
import unittest
from pathlib import Path


sync = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'scripts/sync-official-hsk.py'))
coverage = sync['editorial_coverage']


class EditorialCoverageTests(unittest.TestCase):
    def test_missing_and_pending_decisions_are_not_counted(self):
        rows = [{'id': 'a'}, {'id': 'b'}, {'id': 'c'}]
        entries = [{'id': 'a', 'decision': 'reviewed'}, {'id': 'b', 'decision': 'pending'}]
        result = coverage(rows, entries)
        self.assertEqual(result['reviewedEntries'], 1)
        self.assertEqual(result['totalEntries'], 3)

    def test_invalid_ids_cannot_inflate_coverage(self):
        rows = [{'id': 'a'}]
        for ids in (['a', 'a'], ['unknown']):
            with self.assertRaises(ValueError):
                coverage(rows, [{'id': key, 'decision': 'reviewed'} for key in ids])


if __name__ == '__main__':
    unittest.main()
