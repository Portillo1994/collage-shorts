import {createContext, useContext} from 'react';

export interface Cam {
  x: number;
  y: number;
  scale: number;
  rotate: number;
}
export const CameraContext = createContext<Cam>({x: 0, y: 0, scale: 1, rotate: 0});
export const useCamera = () => useContext(CameraContext);
