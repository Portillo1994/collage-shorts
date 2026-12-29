"""Revisa un video ANTES de renderizar: lee el JSON y avisa de las fallas que más bajan la nota del director.

Uso: python3 scripts/revisa-guion.py videos/x.json [más.json]
Son avisos, no errores: decide cada uno mirando el cuadro. No modifica nada.
"""
import json, os, re, sys

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public")
QUIETO, POSE = 3.0, 3.5  # segundos sin cambio de plano / de pose
CADUCA = re.compile(r"\b(hoy|mañana|esta noche|esta semana|este mes|este año|esta navidad|la próxima|el próximo|pr[oó]ximamente)\b", re.I)
norm = lambda s: re.sub(r"[^a-z0-9ñáéíóúü ]", "", str(s).lower()).strip()


def hueco(tiempos, dur):
    """El tramo más largo sin nada nuevo: (segundos, desde)."""
    ts = [0.0] + sorted(t for t in tiempos if 0 < t < dur) + [dur]
    return max((b - a, a) for a, b in zip(ts, ts[1:]))


def camara(e):
    c = e.get("camera") or {}
    ts = [s["at"] for s in c.get("shots", [])]
    for m in c.get("moves", []):
        a = m.get("at", 0)
        ts += [a, a + m.get("dur", 1.4)]
    ks = c.get("keys", [])
    ts += [k["t"] for a, k in zip(ks, ks[1:]) if any(a.get(x) != k.get(x) for x in ("scale", "focus", "x", "y", "rotate"))]
    return ts


def revisar(ruta):
    v = json.load(open(ruta))
    if not isinstance(v.get("scenes"), list) or not all(isinstance(e, dict) for e in v["scenes"]):
        return ["no es un video con escenas"]
    out, t0, planos, frente = [], 0.0, set(), 0
    texto = " ".join(e.get("narration", "") for e in v["scenes"])
    if not v.get("voiceover") and not any(e.get("voice") for e in v["scenes"]):
        out.append("SONIDO  no tiene voz")
    if not v.get("music"):
        out.append("SONIDO  no tiene música")
    rutas = [v.get("voiceover"), v.get("music")] + [e.get("voice") for e in v["scenes"]] + [l.get("src") for e in v["scenes"] for l in e.get("layers", [])]
    out += [f"ARCHIVO falta public/{r}" for r in sorted({r for r in rutas if r and not os.path.exists(os.path.join(RAIZ, r))})]
    for e in v["scenes"]:
        nom, capas, dur = e.get("id", "escena"), e.get("layers", []), e.get("duration")
        if dur is None:
            out.append(f"ESCENA  «{nom}» dura lo que su voz: no se pudo revisar por tiempos")
            continue
        en = lambda s: f"{t0 + s:.1f} s («{nom}»)"
        planos |= {s["shot"] for s in (e.get("camera") or {}).get("shots", [])}
        frente += any(l["type"] in ("front", "fronds", "warp", "cabina", "paralello") or (l.get("depth") or 0) < 0 or l.get("back") for l in capas)
        if not any(l["type"] in ("disco", "warp", "cabina", "paralello") for l in capas):  # llevan su cámara adentro
            largo, desde = hueco(camara(e), dur)
            if largo > QUIETO:
                out.append(f"PLANO   {en(desde)}: {largo:.1f} s con el mismo encuadre. Cambia de plano con camera.shots")
        for l in capas:
            if l["type"] != "person" or l.get("back"):
                continue
            a = l.get("at", 0)
            fin = min(dur, l.get("exitAt", dur))
            actos = [k["at"] for k in l.get("acts", [])] + [k["t"] for k in l.get("poses", [])] + [k["t"] for k in l.get("path", [])]
            if l.get("move"):
                actos.append(l["move"].get("at", 0) + l["move"]["dur"])
            largo, desde = hueco([x - a for x in actos], fin - a)
            if largo > POSE and not l.get("dance") and not l.get("dances"):
                quien = l.get("id") or (l["who"] if isinstance(l["who"], str) else l["who"].get("outfit", "persona"))
                out.append(f"ACTÚA   {en(a + desde)}: {quien} pasa {largo:.1f} s en la misma pose")
        dicho = norm(e.get("narration") or " ".join(w["word"] for w in e.get("captionWords", [])))
        for l in capas:
            letrero = norm(l.get("text", "")) if l["type"] in ("label", "counter") else ""
            if len(letrero) > 3 and re.search(rf"\b{re.escape(letrero)}\b", dicho):
                out.append(f"TEXTO   {en(l.get('at', 0))}: el letrero «{l['text']}» repite el subtítulo")
        for m in CADUCA.finditer(e.get("narration") or " ".join(w["word"] for w in e.get("captionWords", []))):
            out.append(f"CADUCA  {en(0)}: dice «{m.group(0)}»; se verá viejo después")
        t0 += dur
    if planos and len(planos) < 3:
        out.append(f"PLANO   solo usa {', '.join(sorted(planos))}: mezcla wide, medium, close y detail")
    if not frente:
        out.append("FONDO   ninguna escena tiene algo pegado a la lente (capa front, person con back o depth negativo)")
    return out


for ruta in sys.argv[1:] or sys.exit(__doc__):
    avisos = revisar(ruta)
    print(f"\n{ruta}: {len(avisos)} avisos" if avisos else f"\n{ruta}: sin avisos")
    print("\n".join("  " + a for a in avisos))
