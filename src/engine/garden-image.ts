import { HEADER, TECH, MASK } from './techniques';
import { SOURCE_GLSL } from './source-glsl';

/** Detailed pixel illustration for arbitrary images. All samples stay on the
 * source grid: texture and optional highlights never displace the silhouette. */
export const GARDEN_IMAGE_FRAG = HEADER + TECH + MASK + SOURCE_GLSL + `
uniform int u_stopCount;
uniform vec3 u_colors[8];
uniform float u_positions[8];
uniform int u_paletteCount;
uniform vec3 u_sourcePalette[24];
uniform vec3 u_sourcePaletteLab[24];
vec4 cellSample(vec2 uv, float px){
  vec4 centre = preparedAt(clamp(uv,0.0,1.0));
  vec4 sum = centre * 2.0;
  float weights = 2.0;
  for(int y=-1; y<=1; y++) for(int x=-1; x<=1; x++){
    vec4 tap = preparedAt(clamp(uv + vec2(x,y)*px*0.32/u_res, 0.0, 1.0));
    // Preserve edges and pale details instead of averaging them into the ground.
    float weight = exp(-length(tap.rgb-centre.rgb)*mix(18.0,4.0,u_gap));
    sum += tap*weight;
    weights += weight;
  }
  return sum / weights;
}
void main(){
  float px = max(2.0,u_gridPixel)*u_res.y/1080.0;
  vec2 cell = floor(vUv*u_res/px);
  vec2 uv = (cell+0.5)*px/u_res;
  vec4 source = cellSample(uv,px);
  vec3 colour = u_invert > 0.5 ? 1.0-source.rgb : source.rgb;
  float tone = luma(colour);
  float neighbours = 0.0;
  neighbours += luma(preparedAt(clamp(uv+vec2(px,0)/u_res,0.0,1.0)).rgb);
  neighbours += luma(preparedAt(clamp(uv-vec2(px,0)/u_res,0.0,1.0)).rgb);
  neighbours += luma(preparedAt(clamp(uv+vec2(0,px)/u_res,0.0,1.0)).rgb);
  neighbours += luma(preparedAt(clamp(uv-vec2(0,px)/u_res,0.0,1.0)).rgb);
  float edge = clamp(luma(source.rgb)-neighbours*0.25,-0.12,0.12);
  vec4 info = sourceInfo(uv);
  if(u_invert > 0.5) edge = -edge;
  float levels = max(4.0,u_depth*2.0);
  // Stable, restrained pixel texture. Texture never crawls across the image.
  float textureTone = (hash(cell)-0.5)*u_dither/levels*smoothstep(0.002,0.04,abs(edge));
  float detail = (0.5-u_threshold)*0.7 + textureTone*(1.0-u_preserve);
  // Detail selects source colours more decisively, without bright edge overshoot.
  detail += edge*u_shade*0.08*(1.0-u_illustration);
  float lit = smoothstep(0.3,0.8,tone)*(1.0-smoothstep(0.94,1.0,tone));
  float glint = pow(max(0.0,sin(TAU*(u_phase+hash(floor(cell/3.0))))),12.0);
  detail += glint*lit*u_breathe*0.045;
  tone = clamp(tone+detail,0.0,1.0);
  if(u_keep > 0.5){
    vec3 target=toLab(clamp(colour+detail,0.0,1.0));
    float best=1e10;
    for(int i=0;i<24;i++){
      if(i>=u_paletteCount)break;
      vec3 candidate=u_invert>.5?1.0-u_sourcePalette[i]:u_sourcePalette[i];
      vec3 delta=u_sourcePaletteLab[i]-target;
      float d=dot(delta,delta);
      if(d<best){best=d;colour=candidate;}
    }
    // Keep the connected flat background clean, even with Subject only off.
    if(info.r<0.01 && u_illustration>.5 && u_preserve>0.0) colour=mix(colour,u_invert>.5?1.0-source.rgb:source.rgb,u_preserve);
  } else {
    colour = u_colors[0];
    for(int i=1;i<8;i++){
      if(i>=u_stopCount) break;
      if(tone >= (u_positions[i-1]+u_positions[i])*0.5) colour=u_colors[i];
    }
  }
  float mask = step(0.2,source.a);
  if(u_thin > 0.0){
    float inner = source.a;
    for(int i=0;i<8;i++){
      float angle=float(i)*0.785398;
      inner=min(inner,preparedAt(clamp(uv+vec2(cos(angle),sin(angle))*u_thin/u_res,0.0,1.0)).a);
    }
    mask *= step(0.2,inner);
  }
  vec3 background = u_bgMode > 0.5 ? u_paper : source.rgb;
  outColor = vec4(mix(background,colour,mask),1.0);
}
`;
