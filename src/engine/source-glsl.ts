/** Shared source-coordinate sampling for effects that must retain small details. */
export const SOURCE_GLSL = `
uniform sampler2D u_source;
uniform sampler2D u_sourceInfo;
uniform vec2 u_photoSize;
uniform float u_photoFlip;
uniform int u_fit;
uniform float u_subject;
uniform float u_sourceDirect;
uniform float u_gridPixel;
uniform float u_preserve;
uniform float u_illustration;
vec2 sourceUV(vec2 uv){
  vec2 sc=u_res/u_photoSize;
  float s=u_fit==1?min(sc.x,sc.y):max(sc.x,sc.y);
  vec2 drawn=u_photoSize*s;
  return (uv*u_res-(u_res-drawn)*0.5)/drawn;
}
vec4 sourceInfo(vec2 uv){
  vec2 p=sourceUV(uv);
  if(any(lessThan(p,vec2(0)))||any(greaterThan(p,vec2(1))))return vec4(0);
  return texture(u_sourceInfo,p);
}
vec4 preparedAt(vec2 uv){
  vec2 p=sourceUV(uv);
  if(any(lessThan(p,vec2(0)))||any(greaterThan(p,vec2(1))))return vec4(u_paper,0);
  vec4 src=texture(u_source,vec2(p.x,u_photoFlip>.5?1.0-p.y:p.y));
  float mask=u_subject>.5?texture(u_sourceInfo,p).r:src.a;
  return vec4(mix(u_paper,src.rgb,src.a),mask);
}
vec3 toLab(vec3 c){
  c=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
  vec3 lms=pow(mat3(.4122214708,.2119034982,.0883024619,.5363325363,.6806995451,.2817188376,.0514459929,.1073969566,.6299787005)*c,vec3(1.0/3.0));
  return mat3(.2104542553,1.9779984951,.0259040371,.793617785,-2.428592205,.7827717662,-.0040720468,.4505937099,-.808675766)*lms;
}
`;
