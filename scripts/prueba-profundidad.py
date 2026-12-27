#!/usr/bin/env python3
"""Prueba de profundidad: el regreso de la fiesta de Day Zero (20.5–25.5 s) con mar y selva al fondo, público pegado a la lente y el disco que se recuesta.

Uso: python3 scripts/prueba-profundidad.py → videos/prueba-profundidad.json (los mismos segundos que day-zero-corto)
"""
import json

v = json.load(open('videos/day-zero-corto.json'))
P = {s['id'][6:]: s['layers'][0]['tracks'] for s in v['scenes']}
P['drop'].update(
    fondo=[[31.99, 0], [32.0, 1, 'hold']],
    tilt=[[32.3, 0], [32.85, 64, 'smooth'], [33.12, 58, 'linear'], [33.55, 0, 'smooth']],
    cerca=[[33.25, 0], [33.75, 1, 'out'], [34.7, 1], [34.95, 0, 'in']])
for k in P['drop']['s']:                       # recostado se ve más bajito: puede llenar el ancho
    k[1] = {32.8: 0.48, 33.1: 0.53}.get(k[0], k[1])
P['nombre'].update(fondo=[[22.5, 1], [23.0, 0, 'smooth']])
v['title'] = 'Prueba de profundidad'
json.dump(v, open('videos/prueba-profundidad.json', 'w'), ensure_ascii=False, separators=(',', ':'))
