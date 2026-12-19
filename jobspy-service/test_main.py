"""Run with: python -m unittest test_main (from jobspy-service, with requirements.txt installed)."""
import unittest
from unittest import mock

import pandas as pd
from fastapi.testclient import TestClient

import main


def frame(sites, count=20):
    # Same order as jobspy.scrape_jobs: sorted by site name, so "indeed" rows come before "linkedin" rows.
    return pd.DataFrame([
        {"id": f"{site[:2]}-{n}", "site": site, "title": f"Developer {n}", "company": "Acme", "job_url": f"https://x/{site}/{n}",
         "company_num_employees": "51 to 200" if site == "indeed" else None}
        for site in sorted(sites) for n in range(count)
    ])


class SearchTest(unittest.TestCase):
    def setUp(self):
        main._cache.clear()
        self.client = TestClient(main.app)

    def search(self, scrape, **body):
        with mock.patch.object(main.jobspy, "scrape_jobs", side_effect=scrape):
            return self.client.post("/search", json={"queries": ["developer"], **body})

    def test_linkedin_survives_the_cut(self):
        with mock.patch.object(main, "MAX_RESPONSE_JOBS", 20):
            jobs = self.search(lambda site_name, **_: frame(site_name)).json()["jobs"]
        sources = [j["source"] for j in jobs]
        self.assertEqual((sources.count("linkedin"), sources.count("indeed")), (10, 10))
        self.assertEqual(jobs[0]["companySize"], "51 to 200")

    def test_duplicates_across_queries_are_returned_once(self):
        jobs = self.search(lambda site_name, **_: frame(site_name, 3), queries=["a", "b"]).json()["jobs"]
        self.assertEqual(len(jobs), 6)

    def test_one_blocked_board_does_not_lose_the_other(self):
        def scrape(site_name, **_):
            if "linkedin" in site_name:
                raise RuntimeError("429")
            return frame(site_name, 2)
        response = self.search(scrape)
        self.assertEqual([j["source"] for j in response.json()["jobs"]], ["indeed", "indeed"])

    def test_all_boards_failing_is_an_error_and_frees_the_worker(self):
        def scrape(**_):
            raise RuntimeError("down")
        self.assertEqual(self.search(scrape).status_code, 502)
        self.assertEqual(self.search(lambda site_name, **_: frame(site_name, 1)).status_code, 200)


if __name__ == "__main__":
    unittest.main()
