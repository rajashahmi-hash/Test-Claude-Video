A, B, C, D, E, F, G = ("20261119_172004", "20261119_172145", "20261119_172528", "20261119_172603",
                       "20261119_172629", "20261119_172647", "20261119_172707")
PLAN = [
    # HOOK — car + new ALPHA battery on the floor
    dict(t="broll", clip=A, a=0.0, b=1.5, speed=1.0, tag="open"),
    dict(t="talk", clip=B, a=0.0, b=2.95, cap="Jom kita tukar bateri Viva.", video=dict(clip=A, a=1.5), tag="hook"),
    # STEP 1 — loosen old terminals
    dict(t="broll", clip=B, a=3.0, b=11.3, speed=2.0, tag="s1"),
    # STEP 2 — bracket off, old battery out
    dict(t="broll", clip=C, a=0.0, b=12.5, speed=3.0, tag="s2"),
    # STEP 3 — new battery in, red (+) first
    dict(t="talk", clip=C, a=13.9, b=18.0, cap="Kita masukkan yang merah dulu.", tag="s3"),
    dict(t="broll", clip=D, a=4.3, b=7.2, speed=1.0, tag="alpha"),
    # STEP 4 — tighten terminals
    dict(t="broll", clip=E, a=0.0, b=15.9, speed=4.0, tag="s4"),
    # DONE → try start
    dict(t="talk", clip=F, a=0.0, b=2.35, cap="Okay, dah siap. Jom kita try start!", tag="done"),
    dict(t="broll", clip=F, a=2.4, b=15.4, speed=5.0, tag="walk"),
    # PAYOFF — real crank + engine sound
    dict(t="broll", clip=G, a=0.9, b=2.5, speed=1.0, amb=True, tag="crank"),
    dict(t="broll", clip=G, a=2.5, b=7.4, speed=1.0, amb=True, tag="alive"),
]
