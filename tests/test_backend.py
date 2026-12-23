
import unittest

from backend.analyzer import analyze_resume
from backend.main import analyze, ResumeRequest
from fastapi import HTTPException


class TestResumeAnalyzer(unittest.TestCase):

    def test_identical_documents(self):
        text = "Python JavaScript React MongoDB SQL"

        result = analyze_resume(text, text)

        self.assertAlmostEqual(
            result["similarity_score"],
            100.0,
            places=2
        )

    def test_no_overlap(self):
        result = analyze_resume(
            "Python React MongoDB",
            "Accounting Finance Marketing"
        )

        self.assertEqual(result["similarity_score"], 0.0)

    def test_partial_overlap(self):
        result = analyze_resume(
            "Python React MongoDB",
            "Python Docker Kubernetes"
        )

        self.assertGreater(result["similarity_score"], 0)
        self.assertLess(result["similarity_score"], 100)

    def test_empty_input(self):
        with self.assertRaises(ValueError):
            analyze_resume("", "Python developer")

    def test_stop_words_only(self):
        with self.assertRaises(ValueError):
            analyze_resume("the and is", "Python developer")

    def test_api_validation(self):
        request = ResumeRequest(
            resume="Python",
            job_description="Developer"
        )

        with self.assertRaises(HTTPException) as error:
            analyze(request)

        self.assertEqual(error.exception.status_code, 422)


if __name__ == "__main__":
    unittest.main()
