A, B, C, D, E = "20261127_155738", "20261127_155812", "20261127_155927", "20261127_160014", "20261127_160104"

PLAN = [
    # HOOK — price question over the open case with the buds
    dict(t="talk", clip=A, a=8.95, b=16.80, cap="Aku beli earbud yang berharga RM30, which is bawah RM50. Berbaloi ke?",
         video=dict(clip=C, a=9.4), tag="hook"),
    dict(t="talk", clip=A, a=2.15, b=8.75, cap="Aku nak review sikit Ugreen Earbud", tag="title"),
    dict(t="broll", clip=B, a=3.6, b=8.0, speed=3.0, tag="ramp0"),
    dict(t="talk", clip=B, a=8.65, b=10.35, cap="So ni earbudnya.", tag="unbox"),
    dict(t="broll", clip=B, a=14.0, b=31.0, speed=8.0, tag="ramp"),
    dict(t="talk", clip=B, a=35.45, b=38.35, cap="Oh, kecil je. Okay, not bad.", tag="small"),
    # SOUND TEST
    dict(t="talk", clip=C, a=2.15, b=9.75, cap="Sekarang aku tengah test quality sound, aku tengah tengok video", tag="test"),
    dict(t="talk", clip=C, a=10.05, b=12.95, cap="So far tak ada delay.", tag="t_delay"),
    dict(t="talk", clip=C, a=14.45, b=20.15, cap="So far clear. Bunyi memang ikut gambar. Tak ada masalah.", tag="t_clear"),
    # PROS / CONS
    dict(t="talk", clip=D, a=2.75, b=11.65, cap="Kelebihan dia, dia kecil so korang boleh letak dalam poket. Mudah lah untuk dibawa ke mana-mana",
         tag="pro"),
    dict(t="talk", clip=D, a=20.75, b=25.55, cap="So far aku rasa yang model premium tu lebih clear.", tag="con1"),
    dict(t="talk", clip=D, a=25.75, b=28.85, cap="Dia punya bass pun lagi padu kalau nak compare dengan Ugreen.", tag="con2"),
    dict(t="talk", clip=D, a=28.85, b=33.35, cap="Tapi tak boleh expect lebih lah, sebab yang ni bajet punya earbud.", tag="verdict"),
    # CTA
    dict(t="talk", clip=E, a=8.35, b=15.95, cap="So kalau korang berminat, boleh tekan produk di bawah video ni lah.", tag="cta"),
    dict(t="talk", clip=E, a=22.45, b=24.05, cap="Okay, kita jumpa lagi. Bye!", tag="bye"),
]
