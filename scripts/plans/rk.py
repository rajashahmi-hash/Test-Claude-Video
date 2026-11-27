A, B, C, D, E, F, G, H = ("20261128_070943", "20261128_070954", "20261128_071048", "20261128_071135",
                          "20261128_071302", "20261128_071327", "20261128_071659", "20261128_071726")
PLAN = [
    # HOOK — his own line, screen reveal in shot
    dict(t="talk", clip=B, a=0.75, b=10.80, cap="Guys, keyboard ada skrin. Aku dapat dengan harga bawah RM300. Berbaloi ke?", tag="hook"),
    # TITLE over RGB slow-mo
    dict(t="broll", clip=A, a=0.0, b=5.0, speed=1.4, tag="title"),
    # TFT SCREEN
    dict(t="talk", clip=F, a=3.35, b=5.80, cap="Ini skrin dia guys. Cantik kan?", tag="screen"),
    dict(t="talk", clip=F, a=6.45, b=11.80, cap="Ada tunjuk bateri, percentage, ada tunjuk jam, hari dan masa.", tag="screen2"),
    # TRI-MODE
    dict(t="talk", clip=C, a=6.95, b=14.25, cap="Boleh pakai USB Bluetooth, pakai cable USB dan juga direct Bluetooth.", tag="tri"),
    dict(t="talk", clip=C, a=15.70, b=16.90, cap="So ada tiga mod.", tag="tri2"),
    # VOLUME KNOB
    dict(t="talk", clip=C, a=22.05, b=27.95, cap="Kita boleh adjust volume dekat sini tanpa perlu guna komputer.", tag="volume"),
    # ASMR TYPING
    dict(t="talk", clip=D, a=1.05, b=3.95, cap="Jom kita cuba menaip sikit. Korang dengar.", tag="asmr_in"),
    dict(t="talk", clip=D, a=3.95, b=6.00, cap="", raw=True, tag="asmr1"),
    dict(t="talk", clip=D, a=6.00, b=9.20, cap="Bunyi dia sangat sedap guys. Sangat soft.", tag="sound"),
    dict(t="talk", clip=D, a=16.50, b=19.90, cap="", raw=True, tag="asmr2"),
    dict(t="talk", clip=D, a=19.95, b=21.40, cap="Sangat selesa.", tag="comfy"),
    # RGB / APP
    dict(t="talk", clip=G, a=1.65, b=7.05, cap="Kita boleh custom sebenarnya dekat app dia.", tag="rgb"),
    dict(t="broll", clip=G, a=13.5, b=22.5, speed=2.0, tag="rgb_roll"),
    # CTA
    dict(t="talk", clip=H, a=1.65, b=5.15, cap="Siapa yang berminat boleh klik link di bawah.", tag="cta"),
    dict(t="talk", clip=H, a=5.25, b=7.40, cap="Okay, thank you guys. Bye-bye!", tag="bye"),
]
