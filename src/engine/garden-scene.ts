import runtime, { type GardenScene } from './vendor/pixel-play';
import { Program } from './gl';
import { hexToRgb, type Look } from '../model/look';

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D u_scene;
uniform vec2 u_res;
uniform vec2 u_size;
uniform float u_scale;
uniform vec3 u_paper;
void main(){
  vec2 origin=(u_res-u_size*u_scale)*0.5;
  vec2 uv=(vUv*u_res-origin)/(u_size*u_scale);
  vec4 art=vec4(0.0);
  if(all(greaterThanEqual(uv,vec2(0.0))) && all(lessThanEqual(uv,vec2(1.0)))) art=texture(u_scene,uv);
  outColor=vec4(mix(u_paper,art.rgb,art.a),1.0);
}`;

const TREES = { dot: 'greenmaple', square: 'cherry', diamond: 'maple', ring: 'bush' } as const;

/** Original portfolio rig, rendered at native sprite resolution and composited
 * with nearest-neighbour sampling. Never resamples or bends a source image. */
export class PortfolioGarden {
  private source = document.createElement('canvas');
  private scene: GardenScene | null = null;
  private program: Program;
  private texture: WebGLTexture;
  private key = '';
  private lastTime: number | null = null;
  private input: { detach(): void } | null = null;
  private box = { x: 0, y: 0, w: 1, h: 1 };

  private gl: WebGL2RenderingContext;
  private canvas: HTMLCanvasElement | OffscreenCanvas;

  constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement | OffscreenCanvas) {
    this.gl = gl;
    this.canvas = canvas;
    this.program = new Program(gl, FRAGMENT);
    this.texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private reset(look: Look) {
    this.deactivate();
    const stops = [...look.gradient.stops].sort((a,b) => a.pos-b.pos);
    const palette = look.pattern.keep ? undefined : Array.from({length:7}, (_,i) => {
      const t=i/6;
      let colour=stops[0].color;
      for(let j=1;j<stops.length;j++) if(t >= (stops[j-1].pos+stops[j].pos)/2) colour=stops[j].color;
      return hexToRgb(colour).map(v => Math.round(v*255));
    });
    this.scene=runtime.createScene(this.source,TREES[look.pattern.shape],palette);
    this.lastTime=null;
  }

  render(look: Look, time: number, live: boolean, interactive: boolean) {
    const {gl,program:p,source}=this;
    const key=JSON.stringify([look.pattern.shape,look.pattern.keep,look.pattern.keep ? null : look.gradient.stops,live ? null : [look.pattern.breathe,look.pattern.angle]]);
    if(!this.scene || key!==this.key || (!live && time < this.scene.time-0.00001)) { this.reset(look); this.key=key; }
    const scene=this.scene!;
    scene.setWind(look.pattern.breathe, Math.cos(look.pattern.angle*Math.PI/180)>=0 ? 1 : -1);
    if(live) {
      if(this.lastTime!==null) scene.advanceLive(Math.max(0,time-this.lastTime));
      this.lastTime=time;
    } else scene.advance(Math.max(0,time-scene.time));
    scene.draw();
    const w=this.canvas.width, h=this.canvas.height;
    const scale=Math.min(w/scene.width,h/scene.height)*.92;
    const ox=(w-scene.width*scale)/2, oy=(h-scene.height*scale)/2;
    // Source canvas includes a 32px gutter; the original rig uses scene coords.
    Object.assign(this.box,{x:-ox/scale-32,y:-oy/scale,w:w/scale,h:h/scale});
    if(interactive && !this.input && this.canvas instanceof HTMLCanvasElement) this.input=scene.attach(this.canvas,this.box);
    if(!interactive) this.deactivate();
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    p.use();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,this.texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    p.tex('u_scene',0,this.texture);
    p.v2('u_res',w,h);
    p.v2('u_size',scene.width,scene.height);
    p.f('u_scale',scale);
    gl.uniform3fv(p.loc('u_paper'),hexToRgb(look.pattern.paper));
  }

  deactivate() { this.input?.detach(); this.input=null; if(this.canvas instanceof HTMLCanvasElement) this.canvas.style.cursor=''; }
  dispose() { this.deactivate(); this.gl.deleteTexture(this.texture); this.gl.deleteProgram(this.program.prog); this.scene=null; }
}
