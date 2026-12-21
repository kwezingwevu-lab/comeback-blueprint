import importlib.util
from pathlib import Path
import unittest

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "calendar_refresh.py"
SPEC = importlib.util.spec_from_file_location("calendar_refresh", MODULE_PATH)
calendar_refresh = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(calendar_refresh)


class CalendarRefreshTests(unittest.TestCase):
    def test_reads_existing_event_identity_and_status(self):
        source = r'''const RACES_12M=[
 {ym:"2027-02",d:"Sun 7 Feb 2027",name:"Joburg North City Marathon",co:[-26.15, 28.0],dist:"42 / 21 km",km:"~7 km",st:"confirmed",type:"road",note:"Listed."},
 {ym:"2027-03",d:"Mar 2027 (expected)",name:"A Runner\u2019s Race",co:null,dist:"10 km",km:"TBC",st:"expected",type:"road",note:"Expected."}
];'''
        events = calendar_refresh.parse_current_events(source.replace("];", "\n];"))
        self.assertEqual(len(events), 2)
        self.assertEqual(events[0]["name"], "Joburg North City Marathon")
        self.assertEqual(events[0]["co"], [-26.15, 28.0])
        self.assertEqual(events[0]["dist"], "42 / 21 km")
        self.assertEqual(events[1]["name"], "A Runner’s Race")
        self.assertEqual(events[1]["st"], "expected")
        self.assertEqual(events[1]["note"], "Expected.")

    def test_extracts_only_date_bearing_event_snippets(self):
        html = """<article><h2>Joburg North City Marathon</h2><p>Sunday 7 Feb 2027 · Entries open</p></article>
        <p>Privacy policy updated 2027</p><script>Another race on 9 Mar 2027</script>"""
        candidates = calendar_refresh.extract_candidate_snippets(html)
        self.assertEqual(len(candidates), 1)
        self.assertIn("Joburg North City Marathon", candidates[0]["snippet"])
        self.assertEqual(candidates[0]["dateEvidence"], "7 Feb")

    def test_review_is_explicitly_non_mutating_and_requires_approval(self):
        event = {"name": "City 10K", "ym": "2027-02", "d": "Feb 2027", "st": "expected"}
        candidates = calendar_refresh.extract_candidate_snippets("<p>City 10K 14 Feb 2027</p>")
        report = calendar_refresh.build_review([event], [{"name": "PeakTiming", "url": "https://example.test", "candidates": candidates}], "2026-12-21")
        self.assertTrue(report["reviewOnly"])
        self.assertFalse(report["productionFilesChanged"])
        self.assertTrue(candidates[0]["requiresHumanApproval"])
        self.assertIn("City 10K", candidates[0]["possibleExistingNames"])
        self.assertEqual(candidates[0]["matchStatus"], "possible-existing-match")

    def test_rejects_non_https_sources(self):
        with self.assertRaises(ValueError):
            calendar_refresh.fetch_source("RaceSpace", "http://example.test")


if __name__ == "__main__":
    unittest.main()
