import unittest
from unittest.mock import patch
from fastapi import HTTPException
from backend import Selection, chunks, lexical, retrieve


class RetrievalTests(unittest.TestCase):
    def test_chunk_boundaries(self):
        self.assertEqual(chunks("A.\nA.\nB."), ["A.", "B."])
        parts = chunks("x"*800+"y"*700)
        self.assertTrue(all(len(p)<=680 for p in parts))
        self.assertTrue(parts[-1].endswith('y'))

    def test_bm25(self):
        scores = lexical("interest", ["payments", "interest expense"])
        self.assertGreater(scores[1], scores[0])

    @patch.dict('os.environ', RETRIEVAL_TOKEN='test')
    def test_auth_and_source_order(self):
        selection = Selection(query='income', documents=['First','Second'])
        with self.assertRaises(HTTPException):
            retrieve(selection, 'other')
        self.assertEqual(retrieve(selection,'test')['passages'],selection.documents)


if __name__ == '__main__':
    unittest.main()
