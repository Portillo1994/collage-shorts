# Cómo voltear a un personaje

Código: `src/lib/giro.ts`; lo usan `src/lib/reparto.ts` (noche) y `src/components/Person.tsx` (neón).

**Preferencia del canal:** nunca perfil plano (un ojo, nariz pegada, cuerpo angosto). Al dueño del canal no le gustó: «el cabello no se mueve y se ven deformes». Se voltea en **tres cuartos**, con los dos ojos a la vista.

## La regla
La cabeza es una esfera con la cara y el pelo pintados encima. Al girar:
1. El **contorno** casi no cambia; lo de adentro se recorre hacia donde mira: mucho en el centro, nada en las orillas.
2. **Todo se mueve junto:** fleco, raya del pelo, cejas, ojos, nariz, boca, bigote, lentes, sombrero. Si una sola pieza se queda, parece máscara.
3. La nariz se adelanta un poco más; el ojo lejano se ve más angosto; la mejilla lejana se mete.
4. La oreja lejana se esconde; la cercana entra al cuadro, con pelo detrás.
5. Primero voltea la cabeza (~0.23 s) y luego la sigue el cuerpo (~0.36 s). Nunca de golpe.
6. El cuerpo apenas gira: se corren collar, botones y hombros.

## Usarlo
- `"side": "right"`, y `"look": [0.6, 0]` hacia el mismo lado. Para volver a cámara, `"side": "front"`.
- Para hablarle a alguien, los dos voltean, uno 0.3–0.4 s después del otro.

## Una pieza nueva (peinado, sombrero, lentes)
- Dibújala **de frente**, dentro de la cabeza; el giro sale solo.
- Noche: con `p(…)`. Lo que no deba deformarse (algo en la mano) va dentro de `still(…)`.
- Neón: con `Part` dentro de `TurnCtx`; un `<path>` suelto pasa por `turnPath(d, turn, NEON_HEAD)`.
- Revisa una lámina de frente, izquierda y derecha antes de usarla.
