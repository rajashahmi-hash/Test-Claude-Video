"""Unit tests for scripts/word_align.py.   Run:  python3 -m unittest discover -s scripts/tests"""
import os
import sys
import unittest

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
import word_align as wa  # noqa: E402

FPS = 30


def W(text, s, e, p=1.0):
    return {"w": " " + text, "s": s, "e": e, "p": p}


def identity_ctx(words):
    """Whole range kept, output frame = source frame."""
    end = int(max(w["e"] for w in words) * FPS) + 10
    pieces = [{"src": 0, "dur": end, "start": 0}]
    return dict(s2o=lambda t: t * FPS, pieces=pieces, seg_start=0, seg_end=end)


def run(caption, words, **kw):
    ctx = identity_ctx(words)
    ctx.update(kw)
    return wa.align_segment(caption, words, ctx["s2o"], ctx["pieces"], ctx["seg_start"], ctx["seg_end"])


class Normalisation(unittest.TestCase):
    def test_case_and_punctuation(self):
        self.assertEqual(wa.norm("Badan."), "badan")
        self.assertEqual(wa.norm("So,"), "so")
        self.assertEqual(wa.norm("X-T3"), "xt3")

    def test_hyphen_tokens_are_merged(self):
        m = wa.merge_whisper([W("X", 1.0, 1.2), W("-T3", 1.2, 1.5), W("dan", 1.5, 1.7)])
        self.assertEqual([x["w"] for x in m], ["X-T3", "dan"])
        self.assertEqual((m[0]["s"], m[0]["e"]), (1.0, 1.5))


class Alignment(unittest.TestCase):
    def test_identical_text_uses_real_timestamps(self):
        ws = [W("satu", 0.0, 0.5), W("dua", 0.5, 1.0), W("tiga", 1.0, 1.5)]
        words, rows = run("Satu, dua tiga.", ws)
        self.assertEqual([r["status"] for r in rows], ["MATCHED"] * 3)
        self.assertEqual([(w["s"], w["e"]) for w in words], [(0, 15), (15, 30), (30, 45)])
        self.assertEqual([w["w"] for w in words], ["Satu,", "dua", "tiga."])  # display text untouched

    def test_omitted_words_do_not_shift_later_words(self):
        # subtitle drops "korang boleh" — "set" must keep its own timestamp
        ws = [W("pilih", 0.0, 0.4), W("dan", 0.4, 0.8), W("korang", 0.8, 1.2), W("boleh", 1.2, 1.6), W("set", 1.6, 2.0)]
        words, rows = run("pilih dan set", ws)
        self.assertEqual([r["status"] for r in rows], ["MATCHED"] * 3)
        self.assertEqual((words[2]["s"], words[2]["e"]), (48, 60))

    def test_repeated_words_keep_order(self):
        # "boleh" occurs three times; the subtitle's "boleh" sits between "kau" and "adjust"
        ws = [W("kau", 0, .2), W("boleh", .2, .4), W("sling", .4, .8), W("kat", .8, 1.), W("sini", 1., 1.2),
              W("kau", 1.2, 1.4), W("boleh", 1.4, 1.6), W("adjust", 1.6, 2.), W("boleh", 2.2, 2.5), W("buka", 2.5, 2.8)]
        words, rows = run("kau boleh sling kat sini boleh adjust", ws)
        self.assertTrue(all(r["status"] == "MATCHED" for r in rows))
        self.assertEqual(rows[5]["src_s"], 1.4)  # second "boleh", not the first or third

    def test_added_word_is_estimated_in_the_gap_only(self):
        ws = [W("beg", 0.0, 0.4), W("ni", 1.0, 1.3)]  # 0.6 s pause
        words, rows = run("beg baru ni", ws)
        self.assertEqual([r["status"] for r in rows], ["MATCHED", "ESTIMATED", "MATCHED"])
        self.assertGreaterEqual(words[1]["s"], words[0]["e"])
        self.assertLessEqual(words[1]["e"], words[2]["s"])
        self.assertEqual((words[0]["s"], words[2]["s"]), (0, 30))  # neighbours unchanged

    def test_added_word_with_tiny_pause_needs_manual_review(self):
        ws = [W("beg", 0.0, 0.4), W("ni", 0.47, 0.8)]  # 2-frame pause: too short for an unspoken word
        _, rows = run("beg baru ni", ws)
        self.assertEqual(rows[1]["status"], "MANUAL_REVIEW")

    def test_added_word_without_room_needs_manual_review(self):
        ws = [W("beg", 0.0, 0.4), W("ni", 0.4, 0.7)]
        _, rows = run("beg baru ni", ws)
        self.assertEqual(rows[1]["status"], "MANUAL_REVIEW")

    def test_substitution_takes_the_counterpart_span(self):
        ws = [W("ke", 0.0, 0.3), W("berbalu", 0.3, 0.9), W("lah", 0.9, 1.1)]
        words, rows = run("ke berbaloi lah", ws)
        self.assertEqual(rows[1]["status"], "ESTIMATED")
        self.assertIn("substitution", rows[1]["notes"][0])
        self.assertEqual((words[1]["s"], words[1]["e"]), (9, 27))

    def test_hyphenated_subtitle_matches_split_whisper(self):
        ws = [W("bodi", 0, .4), W("X", .4, .6), W("-T3", .6, .9), W("dan", .9, 1.1)]
        words, rows = run("bodi X-T3 dan", ws)
        self.assertEqual([r["status"] for r in rows], ["MATCHED"] * 3)
        self.assertEqual((words[1]["s"], words[1]["e"]), (12, 27))

    def test_ambiguous_match_is_flagged(self):
        # subtitle "ok" could be either Whisper "ok": both give an optimal alignment
        ws = [W("ok", 0, .3), W("guys", .3, .6), W("ok", .6, .9)]
        _, rows = run("ok", ws)
        self.assertEqual(rows[0]["status"], "AMBIGUOUS")

    def test_no_timestamp_is_reused(self):
        ws = [W("so", 0, .3), W("ok", .3, .6)]
        _, rows = run("so so ok", ws)
        matched = [r for r in rows if r["status"] in ("MATCHED", "AMBIGUOUS")]
        self.assertEqual(len(matched), 2)
        self.assertEqual(len({r["src_s"] for r in matched}), 2)

    def test_output_is_ordered_and_non_negative(self):
        ws = [W("a", 0, .2), W("b", .2, .4), W("c", .4, .6)]
        words, _ = run("x a y z b c q", ws)
        for w in words:
            self.assertGreaterEqual(w["e"], w["s"])
        self.assertEqual([w["s"] for w in words], sorted(w["s"] for w in words))

    def test_speech_inside_a_cut_is_flagged(self):
        ws = [W("satu", 0.0, 0.3), W("dua", 1.0, 1.3), W("tiga", 2.0, 2.3)]
        # keep 0-0.4 s and 1.9-2.4 s only; "dua" was cut out
        pieces = [{"src": 0, "dur": 12, "start": 0}, {"src": 57, "dur": 15, "start": 12}]

        def s2o(t):
            fr = t * FPS
            for pc in pieces:
                if pc["src"] <= fr <= pc["src"] + pc["dur"]:
                    return pc["start"] + fr - pc["src"]
            best = min(pieces, key=lambda pc: min(abs(fr - pc["src"]), abs(fr - pc["src"] - pc["dur"])))
            return best["start"] if fr < best["src"] else best["start"] + best["dur"]

        _, rows = run("satu dua tiga", ws, s2o=s2o, pieces=pieces, seg_end=27)
        self.assertEqual([r["status"] for r in rows], ["MATCHED", "MANUAL_REVIEW", "MATCHED"])

    def test_empty_caption(self):
        self.assertEqual(run("", [W("a", 0, .2)]), ([], []))


if __name__ == "__main__":
    unittest.main()
