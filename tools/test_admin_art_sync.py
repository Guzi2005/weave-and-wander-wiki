"""Offline regression checks. No production credentials or files required."""
import runpy
import sqlite3
import unittest
from pathlib import Path

sync = runpy.run_path(str(Path(__file__).with_name('sync-admin-art.py')))
decision = sync['decision']
save = sync['save']


class AdminArt(unittest.TestCase):
    def test_merge(self):
        self.assertEqual(decision(None, 'a', None), 'push')
        self.assertEqual(decision(None, None, 'a'), 'pull')
        self.assertEqual(decision('a', 'b', 'a'), 'push')
        self.assertEqual(decision('a', 'a', 'b'), 'pull')
        self.assertEqual(decision('a', 'b', 'b'), 'equal')
        for base in (None, 'old'):
            self.assertEqual(decision(base, 'a', 'b'), 'conflict')
        self.assertEqual(decision('a', 'a', None), 'conflict')

    def test_history_and_stale_write(self):
        db = sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        save.__globals__['db'] = db
        db.executescript("""
            CREATE TABLE section_edits(id PRIMARY KEY,revision,changes);
            CREATE TABLE section_edit_history(id,revision,changes,editor,savedAt,PRIMARY KEY(id,revision));
        """)
        save('k', 'first', None, True)
        save('k', 'second', {'revision': 1}, True)
        for stale in (None, {'revision': 1}):
            with self.assertRaises(RuntimeError):
                save('k', 'stale', stale, True)
        self.assertEqual(db.execute('SELECT changes FROM section_edits').fetchone(), ('second',))
        self.assertEqual(db.execute('SELECT changes FROM section_edit_history ORDER BY revision').fetchall(),
                         [('first',), ('second',)])


if __name__ == '__main__':
    unittest.main()
