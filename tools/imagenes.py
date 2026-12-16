#!/usr/bin/env python3
"""Prepara las imágenes del sitio a partir de capturas del juego (PNG) → WebP optimizados en public/img.

Las capturas salen del juego publicado (rama personajes-ia2) con los modos de captura temporales descriptos en
docs/AUDITORIA_Y_PROPUESTA.md. Uso: python3 tools/imagenes.py <carpeta de capturas>   (necesita Pillow)
La carpeta tiene: escenas/*.png (2240×1260), heroes/*.png (con transparencia), bestias/*.png, armeria/*.png.
"""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/capturas')
PUB = Path(__file__).resolve().parent.parent / 'public' / 'img'


def guardar(im, dest, q=80, ancho=None, alto=None):
    dest = PUB / dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    if ancho and im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    if alto and im.height > alto:
        im = im.resize((round(im.width * alto / im.height), alto), Image.LANCZOS)
    modo = 'RGBA' if im.mode == 'RGBA' else 'RGB'
    im.convert(modo).save(dest, 'WEBP', quality=q, method=6)
    print(f'{dest.relative_to(PUB.parent)}  {im.width}×{im.height}  {dest.stat().st_size // 1024} KB')


def escena(nombre, dest, ancho=1600, recorte=None, q=78, extra=None):
    """Captura de pantalla: recorte opcional (x0, y0, x1, y1 en fracciones), leve nitidez y versiones de tamaño."""
    im = Image.open(SRC / 'escenas' / f'{nombre}.png').convert('RGB')
    if recorte:
        w, h = im.size
        im = im.crop((round(recorte[0] * w), round(recorte[1] * h), round(recorte[2] * w), round(recorte[3] * h)))
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=40, threshold=2))
    guardar(im, dest, q=q, ancho=ancho)
    for a in (extra or []):
        guardar(im, dest.replace('.webp', f'-{a}.webp'), q=q, ancho=a)


def recorte_alfa(im, margen=0.04):
    bb = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    im = im.crop(bb)
    m = round(max(im.size) * margen)
    lienzo = Image.new('RGBA', (im.width + 2 * m, im.height + 2 * m), (0, 0, 0, 0))
    lienzo.paste(im, (m, m))
    return lienzo


def figura(origen, dest, caja=(600, 900), q=82, abajo=True):
    """Recorte con transparencia, centrado en una caja fija (los héroes apoyados abajo)."""
    im = recorte_alfa(Image.open(origen).convert('RGBA'), 0.02)
    esc = min(caja[0] / im.width, caja[1] / im.height)
    im = im.resize((round(im.width * esc), round(im.height * esc)), Image.LANCZOS)
    lienzo = Image.new('RGBA', caja, (0, 0, 0, 0))
    x = (caja[0] - im.width) // 2
    y = caja[1] - im.height if abajo else (caja[1] - im.height) // 2
    lienzo.paste(im, (x, y))
    guardar(lienzo, dest, q=q)


def main():
    E = SRC / 'escenas'
    # Portada y cabezas de página
    escena('3_llanuras', 'portada.webp', ancho=2240, extra=[1280], q=72)   # elegida por el usuario el 06/12
    for n, d in [('H4_atardecer', 'mundo/cabeza-mundo.webp'), ('E_puerta_sur', 'mundo/cabeza-clases.webp'),
                 ('N6_rio', 'mundo/cabeza-caracteristicas.webp'), ('C_puerto', 'mundo/cabeza-noticias.webp'),
                 ('H5_noche', 'mundo/cabeza-comunidad.webp'), ('H_muralla', 'mundo/cabeza-descarga.webp'),
                 ('S_valdeceniza_plaza', 'mundo/cabeza-galeria.webp'), ('H5_noche', 'mundo/llamado.webp')]:
        if (E / f'{n}.png').exists():
            escena(n, d, ancho=1600, q=70)
    # El mundo
    for n, d in [('E_puerta_sur', 'mundo/puerta-sur.webp'), ('A_aurora_alto', 'mundo/puerto-aurora.webp'),
                 ('9_desierto', 'mundo/zahir.webp'), ('3_llanuras', 'mundo/llanuras.webp'), ('4_ruinas', 'mundo/ruinas.webp'),
                 ('5_cementerio', 'mundo/cementerio.webp'), ('gargolas', 'mundo/fortaleza-rota.webp'),
                 ('7_tierras_ardientes', 'mundo/tierras-ardientes.webp'), ('8_cumbres', 'mundo/cumbres.webp'),
                 ('G_puerta_este', 'mundo/exploracion.webp'), ('escorpiones', 'mundo/combate.webp'), ('gargolas', 'mundo/gargolas.webp'),
                 ('S_valdeceniza_ciudadela', 'mundo/valdeceniza.webp'), ('S_corona_cerulea_aire', 'mundo/fortaleza.webp'),
                 ('S_arenaseca_oasis', 'mundo/pueblos.webp'), ('S_atalaya_ocaso_puerta', 'mundo/fortaleza-aire.webp'),
                 ('S_valdeceniza_plaza', 'mundo/valdeceniza-plaza.webp'), ('S_molinos_velia_molino', 'mundo/molinos.webp'),
                 ('S_pico_albo_mina', 'mundo/pico-albo.webp'), ('H4_atardecer', 'mundo/atardecer.webp'), ('H5_noche', 'mundo/noche.webp'),
                 ('N6_rio', 'mundo/rio.webp'),
                 ('cripta', 'mundo/cripta.webp'), ('necropolis', 'mundo/necropolis.webp'), ('cripta_sala', 'mundo/cripta-sala.webp'),
                 ('C_puerto', 'mundo/puerto.webp'), ('H_muralla', 'mundo/muralla.webp'), ('N4_lago', 'mundo/cabeza-galeria.webp')]:
        if (E / f'{n}.png').exists():
            escena(n, d, ancho=1600, extra=[800])
    # Héroes
    H = SRC / 'heroes'
    for c in ('guerrero', 'tanque', 'mago', 'arquero'):
        figura(H / f'{c}_reposo.png', f'clases/{c}.webp')
        figura(H / f'{c}_accion.png', f'clases/{c}-accion.webp')
    grupo = recorte_alfa(Image.open(H / 'grupo.png').convert('RGBA'), 0.0)
    guardar(grupo, 'heroes-grupo.webp', q=82, ancho=1600)
    # Bestiario
    for p in sorted((SRC / 'bestias').glob('*.png')):
        figura(p, f'bestias/{p.stem}.webp', caja=(400, 400), q=80, abajo=False)
    # Armería
    A = SRC / 'armeria'
    if (A / 'armas.png').exists():
        im = recorte_alfa(Image.open(A / 'armas.png').convert('RGBA'), 0.04)
        guardar(im, 'galeria/armas.webp', q=82, ancho=1600)
    for c in ('guerrero', 'tanque', 'mago', 'arquero'):
        if (A / f'armadura_{c}.png').exists():
            figura(A / f'armadura_{c}.png', f'galeria/armadura-{c}.webp', caja=(900, 900), abajo=False)


def miniaturas():
    import json
    raiz = Path(__file__).resolve().parent.parent
    for g in json.load(open(raiz / 'src' / 'galeria.json')):
        for it in g['items']:
            orig = raiz / 'public' / it['img'].lstrip('/')
            if not orig.exists():
                print('FALTA', orig); continue
            im = Image.open(orig)
            if it.get('figura'):
                im = im.convert('RGBA')
                esc = min(640 / im.width, 400 / im.height)
                im = im.resize((round(im.width * esc), round(im.height * esc)), Image.LANCZOS)
                lienzo = Image.new('RGBA', (640, 400), (0, 0, 0, 0)); lienzo.paste(im, ((640 - im.width) // 2, (400 - im.height) // 2), im)
                im = lienzo
            else:
                im = im.convert('RGB'); w, h = im.size; t = h * 640 / 400
                if w > t: im = im.crop(((w - t) / 2, 0, (w + t) / 2, h))
                im = im.resize((640, 400), Image.LANCZOS)
            guardar(im, 'galeria/t/' + Path(it['img']).stem + '.webp', q=72)


def monturas():
    """Monturas (15/12/2026): escenas/<montura>.png del modo --fotos-monturas del juego → mundo/montura-<montura>.webp"""
    for n in ['tharnok', 'aelyra', 'vorgrath', 'haldrum', 'grupo']:
        escena(n, f'mundo/montura-{n}.webp', extra=[800])


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[2] == 'miniaturas':
        miniaturas()
    elif len(sys.argv) > 2 and sys.argv[2] == 'monturas':
        monturas(); miniaturas()
    else:
        main(); miniaturas()
