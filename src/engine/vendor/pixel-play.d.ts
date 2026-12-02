type ViewBox = { x: number; y: number; w: number; h: number };
export type GardenScene = {
  width: number; height: number; time: number;
  leaves: { remaining: number; total: number; flying: number; mode: string };
  setWind(strength: number, direction: number): void;
  advance(seconds: number): void;
  advanceLive(seconds: number): void;
  draw(): void;
  regrow(): void;
  attach(element: HTMLCanvasElement, box: ViewBox): { detach(): void };
};
declare const runtime: {
  createScene(canvas: HTMLCanvasElement, name: string, palette?: number[][]): GardenScene;
};
export default runtime;
