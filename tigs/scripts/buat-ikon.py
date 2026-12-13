# Membuat semua ikon, splash iOS, dan gambar bagikan dari public/logo.png + public/logo2.png.
# Jalankan dari akar proyek setelah logo diganti:  python3 scripts/buat-ikon.py   (perlu: pip install pillow)
import math
from PIL import Image, ImageDraw

NAVY, PUTIH = (11, 25, 50), (255, 255, 255)

def bersih(path):
    """Latar putih -> transparan, lalu pangkas tepi kosong. Hasil: masker alpha."""
    abu = Image.open(path).convert("L")
    a = abu.point(lambda v: max(0, min(255, round((244 - v) * 255 / (244 - 34)))))
    return a.crop(a.getbbox())

def warnai(masker, warna=NAVY):
    im = Image.new("RGBA", masker.size, warna + (0,))
    im.putalpha(masker)
    return im

mark, lengkap = bersih("public/logo.png"), bersih("public/logo2.png")

def jari(masker):
    """Jarak piksel terjauh dari pusat (untuk zona aman ikon maskable)."""
    kecil = masker.copy(); kecil.thumbnail((200, 200))
    w, h = kecil.size; px = kecil.load()
    r = max(math.hypot(x + .5 - w / 2, y + .5 - h / 2) for y in range(h) for x in range(w) if px[x, y] > 60)
    return r * masker.width / w

def tempel(kanvas, masker, lebar=None, tinggi=None, warna=NAVY):
    k = lebar / masker.width if lebar else tinggi / masker.height
    g = warnai(masker, warna).resize((max(1, round(masker.width * k)), max(1, round(masker.height * k))), Image.LANCZOS)
    kanvas.alpha_composite(g, ((kanvas.width - g.width) // 2, (kanvas.height - g.height) // 2))
    return kanvas

def ikon(n, isi, sudut=0):
    """Kotak putih (sudut = radius relatif; 0 = penuh) dengan logo selebar isi*n."""
    s = n * 4
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle((0, 0, s - 1, s - 1), radius=s * sudut, fill=PUTIH + (255,))
    return tempel(im, mark, lebar=s * isi).resize((n, n), Image.LANCZOS)

# Logo transparan untuk dipakai di UI
for nama, m, warna, lebar in [("logo-mark", mark, NAVY, 512), ("logo-mark-putih", mark, PUTIH, 512), ("logo-lengkap", lengkap, NAVY, 480)]:
    g = warnai(m, warna)
    g.resize((lebar, round(g.height * lebar / g.width)), Image.LANCZOS).save(f"public/{nama}.png", optimize=True)

# Tab peramban + iOS
ikon(256, .92, .2).save("app/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
ikon(512, .8, .2).save("app/icon.png", optimize=True)
ikon(180, .74).convert("RGB").save("app/apple-icon.png", optimize=True)

# Manifest PWA. Maskable: seluruh logo berada dalam lingkaran aman (radius 40%).
isi_aman = 0.39 * mark.width / jari(mark)
for n in (192, 512):
    ikon(n, .8, .2).save(f"public/ikon/icon-{n}.png", optimize=True)
    ikon(n, isi_aman).convert("RGB").save(f"public/ikon/maskable-{n}.png", optimize=True)
tempel(Image.new("RGBA", (512, 512)), mark, lebar=512 * isi_aman, warna=PUTIH).save("public/ikon/monochrome-512.png")
tempel(Image.new("RGBA", (96, 96)), mark, lebar=88, warna=PUTIH).save("public/ikon/badge-96.png")

# Ikon pintasan (tekan-lama ikon aplikasi)
def pintasan(nama, gambar):
    s = 384
    im = Image.new("RGBA", (s, s)); d = ImageDraw.Draw(im)
    d.ellipse((0, 0, s - 1, s - 1), fill=NAVY + (255,))
    gambar(d)
    im.resize((96, 96), Image.LANCZOS).save(f"public/ikon/pintasan-{nama}.png")

def pesanan(d):
    d.rounded_rectangle((112, 84, 272, 300), 20, fill=PUTIH)
    for y in (134, 182, 230): d.line((144, y, 240, y), fill=NAVY, width=20)

def produk(d):
    for x in (100, 204):
        for y in (100, 204): d.rounded_rectangle((x, y, x + 80, y + 80), 18, fill=PUTIH)

def kasir(d):
    d.rounded_rectangle((80, 120, 304, 264), 22, fill=PUTIH)
    d.ellipse((154, 154, 230, 230), fill=NAVY)

for nama, f in [("pesanan", pesanan), ("produk", produk), ("kasir", kasir)]: pintasan(nama, f)

# Splash iOS (potret): lebar, tinggi, rasio -> harus sama dengan daftar di lib/splash.ts
for w, h, r in [(320,568,2),(375,667,2),(414,736,3),(375,812,3),(414,896,2),(414,896,3),(390,844,3),(393,852,3),
                (402,874,3),(428,926,3),(430,932,3),(440,956,3),(420,912,3),(744,1133,2),(768,1024,2),(810,1080,2),
                (820,1180,2),(834,1112,2),(834,1194,2),(834,1210,2),(1024,1366,2),(1032,1376,2)]:
    im = Image.new("RGBA", (w * r, h * r), PUTIH + (255,))
    tempel(im, lengkap, lebar=min(w, 500) * r * .42).convert("RGB").save(f"public/splash/{w}x{h}@{r}.png", optimize=True)

# Gambar saat tautan dibagikan
tempel(Image.new("RGBA", (1200, 630), PUTIH + (255,)), lengkap, tinggi=440).convert("RGB").save("app/opengraph-image.png", optimize=True)
