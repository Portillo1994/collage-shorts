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


def gente(capas):
    """Quién sale en la escena, como capas con `acts`/`side`; el disco lleva a los suyos adentro."""
    out = [l for l in capas if l["type"] == "person" and not l.get("back")]
    for l in capas:
        if l["type"] != "disco":
            continue
        pista = lambda n, falta: l.get("tracks", {}).get(n) or [[0, falta]]
        a, b = l.get("t0", 0), l.get("t0", 0) + l["dur"]
        # una pista vale en la escena si llega a algo dentro de ella o ya venía encendida
        vale = lambda n, falta=0: any(k[1] > 0 for k in pista(n, falta) if a <= k[0] <= b) or ([k for k in pista(n, falta) if k[0] <= a] or pista(n, falta)[:1])[-1][1] > 0
        tramo = lambda acts: [k for k in acts if a - 1 <= k["at"] <= b]
        if vale("girlK", 1):
            out.append({**l["girl"], "acts": tramo(l["girl"].get("acts", []))})
        if vale("front"):
            out.append({"acts": tramo(l.get("djActs", [])), "dance": "groove"})
            out += [{**p, "acts": tramo(p.get("acts", []))} for p in l.get("frontActs") or [{"dance": "jump"}] * 8]
    return out


def voltea(p):
    """¿Gira la cabeza en tres cuartos en algún momento? Quien camina de lado voltea solo."""
    lados = [p.get("side")] + [k.get("side") for k in p.get("acts", []) + p.get("poses", [])]
    camina = p.get("walk") and (p.get("move") or p.get("path")) and p.get("side") != "front"
    return bool(camina) or any(x in ("left", "right") for x in lados)


def revisar(ruta):
    v = json.load(open(ruta))
    if not isinstance(v.get("scenes"), list) or not all(isinstance(e, dict) for e in v["scenes"]):
        return ["no es un video con escenas"]
    out, t0, planos, frente = [], 0.0, set(), 0
    con_gente, sin_giro = 0, []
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
        frente += any(l["type"] in ("front", "fronds", "cabina") or (l.get("depth") or 0) < 0 or l.get("back") for l in capas)
        if not any(l["type"] in ("disco", "cabina") for l in capas):  # el disco lleva su cámara adentro
            largo, desde = hueco(camara(e), dur)
            if largo > QUIETO:
                out.append(f"PLANO   {en(desde)}: {largo:.1f} s con el mismo encuadre. Cambia de plano con camera.shots")
        todos = gente([{**l, "dur": dur} for l in capas])
        if todos:
            con_gente += 1
            if not any(voltea(p) for p in todos):
                sin_giro.append(nom)
        bailes = [p["dance"] for p in todos if p.get("dance")] + [l["dance"] for l in capas if l["type"] == "crowd" and l.get("dance") for _ in range(l["count"])]
        igual = max(set(bailes), key=bailes.count) if bailes else None
        if len(bailes) >= 5 and igual != "shiver" and bailes.count(igual) > 0.7 * len(bailes):
            out.append(f"GENTE   {en(0)}: {bailes.count(igual)} de {len(bailes)} bailan igual ({igual}). Mezcla groove, jump y sway, y que algunos volteen entre sí")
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
    # la capa `cabina` lleva a sus actores adentro, con tiempos del video completo
    cab = next((l for e in v["scenes"] for l in e.get("layers", []) if l["type"] == "cabina"), None)
    for ac in (cab or {}).get("actores", []):
        val = lambda t: next((k[1] for k in reversed(ac["tracks"].get("on", [[0, 1]])) if k[0] <= t), 1)
        marcas = {k["at"] for k in ac.get("acts", [])} | {k[0] for n, p in ac["tracks"].items() if n not in ("ix", "sudor") for k in p}
        marcas = sorted(m for m in marcas if m <= t0)
        for m, n in zip(marcas, marcas[1:] + [t0]):
            baila = [d.get("dance") for d in ac.get("dances", []) if d["at"] <= m][-1:]
            if n - m > POSE and val(m) and not (baila and baila[0]):
                out.append(f"ACTÚA   {m:.1f} s: {ac['id']} pasa {n - m:.1f} s en la misma pose")
        lados = {k.get("side") for k in ac.get("acts", [])}
        if not lados & {"left", "right"}:
            out.append(f"GIRO    {ac['id']} nunca voltea la cabeza")
    if con_gente and len(sin_giro) == con_gente:
        out.append("GIRO    nadie voltea la cabeza en todo el video. Usa \"side\" en acts hacia quien habla o lo que importa (giro.md)")
    elif len(sin_giro) > con_gente / 2:
        out.append(f"GIRO    nadie voltea la cabeza en {len(sin_giro)} de {con_gente} escenas con gente: {', '.join(sin_giro)}")
    if planos and len(planos) < 3:
        out.append(f"PLANO   solo usa {', '.join(sorted(planos))}: mezcla wide, medium, close y detail")
    if not frente:
        out.append("FONDO   ninguna escena tiene algo pegado a la lente (capa front, person con back o depth negativo)")
    return out


for ruta in sys.argv[1:] or sys.exit(__doc__):
    avisos = revisar(ruta)
    print(f"\n{ruta}: {len(avisos)} avisos" if avisos else f"\n{ruta}: sin avisos")
    print("\n".join("  " + a for a in avisos))
