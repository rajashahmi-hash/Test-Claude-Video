"""Subtitle word alignment: time corrected subtitle words from Whisper word timestamps.

Used by scripts/build_product.py when a product sets style.subtitleTiming = "aligned".
The legacy timing in scripts/build_edl2.py is untouched and remains the default.

Algorithm
---------
1. Tokens. Subtitle words come from `caption.split()` (display text is never changed).
   Whisper tokens that start with "-" (Whisper splits "X-T3" into "X" + "-T3",
   "jalan-jalan" into "jalan" + "-jalan") are joined to the previous token.
2. Normalisation (matching only): lowercase, drop every non-alphanumeric character.
3. Alignment: longest common subsequence (dynamic programming) over normalised tokens.
   Order is preserved by construction, each Whisper token is used at most once, and a
   subtitle word can only match an occurrence that keeps every other match in order —
   so a repeated word ("kau", "boleh", "so") cannot jump to an unrelated occurrence.
4. Ambiguity: forward/backward LCS tables give, for each subtitle word, every Whisper
   index it could match in *some* optimal alignment. More than one -> AMBIGUOUS
   (the chosen timestamp is still a real Whisper timestamp, but flagged).
5. Timing (output frames, via the segment's own source->output mapping `s2o`):
   MATCHED     real Whisper start/end of the matched token(s).
   ESTIMATED   unmatched subtitle words, only inside the gap between the neighbouring
               matched words (or segment edges):
                 - if the gap contains unmatched Whisper words (a substitution such as
                   "berbalu" -> "berbaloi"), the estimate covers that speech; with equal
                   counts each word takes its counterpart's span;
                 - otherwise (an added word nobody spoke) it is placed in the pause.
   MANUAL_REVIEW  an estimate with too little room (< 2 frames per word over substituted
               speech, < 6 frames per word for a word nobody spoke), or a matched word
               whose speech was removed by the pause cut (its time is snapped to the
               nearest kept audio).
   Matched words are never moved to make room for estimated ones.
"""
import re

MIN_FRAMES_PER_WORD = 2          # estimate laid over real (substituted) speech
MIN_FRAMES_PER_ADDED_WORD = 6    # word with no matching speech at all: needs ≥0.2 s of pause

MATCHED, AMBIGUOUS, ESTIMATED, MANUAL = "MATCHED", "AMBIGUOUS", "ESTIMATED", "MANUAL_REVIEW"


def norm(w):
    return re.sub(r"[^0-9a-z]", "", w.lower())


def merge_whisper(words):
    """Join Whisper continuation tokens ('-T3', '-jalan.') onto the previous token."""
    out = []
    for w in words:
        t = w["w"].strip()
        if out and t.startswith("-"):
            prev = out[-1]
            prev["w"] += t
            prev["e"] = w["e"]
            prev["p"] = min(prev["p"], w.get("p", 1.0))
            prev["n"] += 1
        else:
            out.append({"w": t, "s": w["s"], "e": w["e"], "p": w.get("p", 1.0), "n": 1})
    return out


def lcs_align(a, b):
    """a, b: lists of normalised tokens. Returns (pairs, candidates).

    pairs: list of (i, j) in one optimal alignment (empty tokens never match).
    candidates: {i: set(j)} — every j that i can match in some optimal alignment."""
    n, m = len(a), len(b)
    F = [[0] * (m + 1) for _ in range(n + 1)]  # LCS of a[:i], b[:j]
    for i in range(n):
        for j in range(m):
            F[i + 1][j + 1] = F[i][j] + 1 if a[i] and a[i] == b[j] else max(F[i][j + 1], F[i + 1][j])
    B = [[0] * (m + 1) for _ in range(n + 1)]  # LCS of a[i:], b[j:]
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            B[i][j] = B[i + 1][j + 1] + 1 if a[i] and a[i] == b[j] else max(B[i + 1][j], B[i][j + 1])
    best = F[n][m]
    candidates = {}
    for i in range(n):
        for j in range(m):
            if a[i] and a[i] == b[j] and F[i][j] + 1 + B[i + 1][j + 1] == best:
                candidates.setdefault(i, set()).add(j)
    # Backtrack (prefer the earliest Whisper occurrence on ties).
    pairs, i, j = [], 0, 0
    while i < n and j < m:
        if a[i] and a[i] == b[j] and 1 + B[i + 1][j + 1] == B[i][j]:
            pairs.append((i, j)); i += 1; j += 1
        elif B[i + 1][j] >= B[i][j + 1]:
            i += 1
        else:
            j += 1
    return pairs, candidates


def _in_pieces(src_frame, pieces):
    return any(pc["src"] <= src_frame <= pc["src"] + pc["dur"] for pc in pieces)


def align_segment(caption, whisper_words, s2o, pieces, seg_start, seg_end, fps=30):
    """Return (words, report).

    words:  [{"w", "s", "e"}] in output frames (ints) — same shape as legacy EDL words.
    report: one dict per subtitle word with status, source timestamps and notes."""
    cap = caption.split()
    if not cap:
        return [], []
    wt = merge_whisper(whisper_words)
    a = [norm(w) for w in cap]
    b = [norm(w["w"]) for w in wt]
    pairs, cands = lcs_align(a, b)
    match = dict(pairs)
    used_j = set(match.values())

    rows = [None] * len(cap)
    times = [None] * len(cap)
    for i, j in pairs:
        w = wt[j]
        s, e = s2o(w["s"]), s2o(w["e"])
        status = AMBIGUOUS if len(cands.get(i, ())) > 1 else MATCHED
        notes = []
        if status == AMBIGUOUS:
            notes.append("also matchable to Whisper #" + ",".join(str(x) for x in sorted(cands[i]) if x != j))
        if not _in_pieces(w["s"] * fps, pieces) and not _in_pieces(w["e"] * fps, pieces):
            status = MANUAL
            notes.append("speech removed by the pause cut; time snapped to kept audio")
        if w["p"] < 0.5:
            notes.append(f"low Whisper confidence p={w['p']:.2f}")
        times[i] = (s, e)
        rows[i] = dict(word=cap[i], status=status, whisper=w["w"], src_s=round(w["s"], 2), src_e=round(w["e"], 2), notes=notes)

    # Unmatched runs: estimate inside the neighbouring matched boundaries only.
    i = 0
    while i < len(cap):
        if i in match:
            i += 1
            continue
        k = i
        while k < len(cap) and k not in match:
            k += 1
        run = list(range(i, k))
        prev_i = i - 1 if i > 0 else None
        next_i = k if k < len(cap) else None
        lo = times[prev_i][1] if prev_i is not None else seg_start
        hi = times[next_i][0] if next_i is not None else seg_end
        j0 = match[prev_i] + 1 if prev_i is not None else 0
        j1 = match[next_i] if next_i is not None else len(wt)
        gap_w = [wt[j] for j in range(j0, j1) if j not in used_j]
        if gap_w:
            span_lo, span_hi = max(lo, s2o(gap_w[0]["s"])), min(hi, s2o(gap_w[-1]["e"]))
            basis = "covers unmatched speech: " + " ".join(w["w"] for w in gap_w)
        else:
            span_lo, span_hi = lo, hi
            basis = "no matching speech; placed in the pause between neighbours"
        if span_hi < span_lo:
            span_lo = span_hi = lo
        room = span_hi - span_lo
        if gap_w and len(gap_w) == len(run) and room > 0:
            slots = [(max(span_lo, s2o(w["s"])), min(span_hi, s2o(w["e"]))) for w in gap_w]
            basis = "1:1 substitution of Whisper '" + "', '".join(w["w"] for w in gap_w) + "'"
        else:
            lens = [len(norm(cap[x])) + 2 for x in run]
            tot, acc, slots = sum(lens), 0, []
            for L in lens:
                slots.append((span_lo + room * acc / tot, span_lo + room * (acc + L) / tot))
                acc += L
        need = (MIN_FRAMES_PER_WORD if gap_w else MIN_FRAMES_PER_ADDED_WORD) * len(run)
        status = ESTIMATED if room >= need else MANUAL
        for x, (s, e) in zip(run, slots):
            times[x] = (s, max(s, e))
            notes = [basis]
            if status == MANUAL:
                notes.append(f"only {room:.1f} frames available for {len(run)} word(s)")
            rows[x] = dict(word=cap[x], status=status, whisper=None, src_s=None, src_e=None, notes=notes)
        i = k

    # Integer frames, non-decreasing, never negative duration.
    words, prev_s = [], None
    for x, (s, e) in enumerate(times):
        s, e = round(s), round(e)
        if prev_s is not None and s < prev_s:
            s = prev_s
            rows[x]["notes"].append("start clamped to keep order")
        e = max(e, s)
        words.append(dict(w=cap[x], s=s, e=e))
        rows[x]["out_s"], rows[x]["out_e"] = s, e
        prev_s = s
    return words, rows
