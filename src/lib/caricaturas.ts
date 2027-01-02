/** Capa `caricatura`: elige la escena. Una escena nueva = un archivo propio y una línea aquí. */
import {escenaTlacuache, type Src} from './caricatura';
import {escenaAmnesia} from './caricaturaAmnesia';
import {escenaEntrada} from './caricaturaEntrada';
import {escenaFestival} from './caricaturaFestival';
import {escenaMovimiento} from './caricaturaMovimiento';
import {escenaPaloma} from './caricaturaPaloma';
import {escenaPescado} from './caricaturaPescado';
import {escenaRefranes} from './caricaturaRefranes';

const ESCENAS = {tlacuache: escenaTlacuache, paloma: escenaPaloma, festival: escenaFestival, movimiento: escenaMovimiento, entrada: escenaEntrada, amnesia: escenaAmnesia, pescado: escenaPescado, refranes: escenaRefranes};
export interface CaricaturaProps {
  /** sin valor = la del tlacuache que ya se iba */
  escena?: keyof typeof ESCENAS;
}
export const drawCaricatura = (l: CaricaturaProps, t: number, id: string, src: Src) => ESCENAS[l.escena ?? 'tlacuache'](t, id, src);
