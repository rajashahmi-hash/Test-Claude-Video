A, B, C, D, E = "20261127_160921", "20261127_161004", "20261127_161317", "20261127_161501", "20261127_161554"

PLAN = [
    # HOOK — the claim + the live test question, recorded through the mic itself
    dict(t="talk", clip=A, a=18.35, b=21.60, cap="Microphone ni boleh hilangkan bunyi noise.",
         video=dict(clip=B, a=24.6), tag="hook"),
    dict(t="talk", clip=C, a=26.65, b=28.40, cap="Sekarang korang boleh dengar tak?",
         video=dict(clip=D, a=0.6), tag="hook2"),
    # INTRO
    dict(t="talk", clip=A, a=6.25, b=13.95, cap="Ni mic yang aku baru beli. So, brand TNW.", tag="title"),
    # UNBOX
    dict(t="broll", clip=B, a=1.0, b=9.0, speed=4.0, tag="ramp0"),
    dict(t="talk", clip=B, a=10.55, b=15.75, cap="Wow, dia ada bagi bag. Bagus.", tag="bag"),
    dict(t="talk", clip=B, a=20.15, b=23.65, cap="And then this one, dia punya casing lah.", tag="case"),
    # FEATURES
    dict(t="talk", clip=D, a=2.15, b=10.75, cap="Dia ada dua mic, so mudah lah kalau nak interview orang atau buat recording dengan kawan-kawan.",
         tag="twomic"),
    dict(t="talk", clip=D, a=12.75, b=18.25, cap="Untuk mic ni kita charge pakai casing je lah.", tag="charge"),
    # SETUP + LIVE TEST (audio recorded through the TNW mic)
    dict(t="talk", clip=C, a=3.55, b=6.95, cap="Sekarang aku nak try record pakai mic ni.", tag="setup"),
    dict(t="talk", clip=C, a=12.65, b=16.65, cap="Dia ada klip kat sini, so senang untuk korang nak adjust.", tag="clip"),
    dict(t="talk", clip=C, a=28.75, b=37.25, cap="Sekarang ni aku tengah sangkut mic ni dekat baju. Tengah record pakai microphone yang baru tu.",
         video=dict(clip=D, a=30.8), tag="live"),
    # VERDICT
    dict(t="talk", clip=D, a=34.35, b=37.95, cap="So far korang dengar macam mana? Clear tak?", tag="ask"),
    dict(t="talk", clip=D, a=39.45, b=43.85, cap="Kalau clear, why not korang consider sebab harga dia bajet, RM68 sahaja.", tag="price"),
    # CTA
    dict(t="talk", clip=E, a=11.75, b=16.55, cap="Kalau korang berminat untuk beli,", tag="cta"),
    dict(t="talk", clip=E, a=19.15, b=22.25, cap="korang boleh tekan produk dekat bawah video ni.", tag="cta2"),
    dict(t="talk", clip=E, a=25.55, b=33.55, cap="Kalau pakai iPhone, pilih Lightning. Kalau pakai Type C, pilih Type C.", tag="port"),
    dict(t="talk", clip=E, a=39.45, b=41.35, cap="Okay guys, thank you. Jumpa lagi!", tag="bye"),
]
