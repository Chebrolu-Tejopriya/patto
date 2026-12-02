/** Shared, cached source analysis. Colour and geometry are kept separate so a
 * pale interior cannot become background just because it has a similar colour. */
export type SourceImage = ImageBitmap | HTMLImageElement;
export type PreparedSource = {
  colour: HTMLCanvasElement;
  features: HTMLCanvasElement; // R foreground, G local contrast, B luminance, A original alpha
  palette: Float32Array;
  paletteLab: Float32Array;
  invertedPaletteLab: Float32Array;
  paletteCount: number;
  illustration: boolean;
  background: [number, number, number];
  hasBackground: boolean;
};
const cache = new WeakMap<SourceImage, Map<number, PreparedSource>>();
const linear = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
export function oklab(rgb: number[]): number[] {
  const [r,g,b] = rgb.map(linear);
  const l = Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
  const m = Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
  const s = Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.793617785*m-.0040720468*s, 1.9779984951*l-2.428592205*m+.4505937099*s, .0259040371*l+.7827717662*m-.808675766*s];
}
const distance = (a: number[], b: number[]) => (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;

/** Seed by population and perceptual separation, retaining small dark features.
 * Centres are source colour averages, never independent RGB channel rounding. */
function paletteFrom(data: Uint8ClampedArray) {
  const bins = new Map<number, { rgb: number[]; count: number; lab: number[] }>();
  const stride = Math.max(1, Math.floor(data.length/4/40000));
  for(let p=0;p<data.length/4;p+=stride){
    const i=p*4; if(data[i+3]<128) continue;
    const key=(data[i]>>3)*1024+(data[i+1]>>3)*32+(data[i+2]>>3);
    let bin=bins.get(key);
    if(!bin) { bin={rgb:[0,0,0],count:0,lab:[]}; bins.set(key,bin); }
    for(let c=0;c<3;c++) bin.rgb[c]+=data[i+c]/255;
    bin.count++;
  }
  const colours=[...bins.values()].sort((a,b)=>b.count-a.count);
  for(const c of colours){c.rgb=c.rgb.map(v=>v/c.count);c.lab=oklab(c.rgb);}
  if(!colours.length) colours.push({rgb:[1,1,1],lab:[1,0,0],count:1});
  const chosen=[colours[0]];
  for(const light of [false,true]){
    const c=colours.reduce((a,b)=>(light ? b.lab[0]>a.lab[0] : b.lab[0]<a.lab[0])?b:a);
    if(!chosen.includes(c)) chosen.push(c);
  }
  while(chosen.length<24 && chosen.length<colours.length){
    let best=colours[0],score=-1;
    for(const c of colours){
      const d=Math.min(...chosen.map(p=>distance(p.lab,c.lab)))*Math.sqrt(c.count);
      if(d>score){score=d;best=c;}
    }
    if(score<.00002) break;
    chosen.push(best);
  }
  const palette=new Float32Array(24*3);
  chosen.forEach((c,i)=>palette.set(c.rgb,i*3));
  return {palette,paletteCount:chosen.length,dominance:colours.slice(0,24).reduce((n,c)=>n+c.count,0)/colours.reduce((n,c)=>n+c.count,0)};
}

export function prepareSource(image: SourceImage, tolerance=0): PreparedSource {
  const key=Math.round(tolerance*1000);
  let entries=cache.get(image);
  if(entries?.has(key)) return entries.get(key)!;
  const scale=Math.min(1,1024/Math.max(image.width,image.height));
  const w=Math.max(1,Math.round(image.width*scale)),h=Math.max(1,Math.round(image.height*scale));
  const colour=document.createElement('canvas');colour.width=w;colour.height=h;
  const ctx=colour.getContext('2d',{willReadFrequently:true})!;
  ctx.drawImage(image,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h),raw=new Uint8ClampedArray(pixels.data),data=pixels.data;
  const count=w*h, border:number[][]=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x===0||y===0||x===w-1||y===h-1){
    const i=(y*w+x)*4;if(raw[i+3]>240)border.push([raw[i]/255,raw[i+1]/255,raw[i+2]/255]);
  }
  const background=[0,1,2].map(c=>{const v=border.map(p=>p[c]).sort((a,b)=>a-b);return v[v.length>>1]??1;}) as [number,number,number];
  const spread=border.map(p=>Math.sqrt(distance(p,background))).sort((a,b)=>a-b);
  const uniform=border.length>0&&spread[Math.floor(spread.length*.7)]<.055;
  const limit=tolerance||Math.min(.1,Math.max(.06,(spread[Math.floor(spread.length*.6)]??0)*2+.03));
  const bg=new Uint8Array(count),queue=new Int32Array(count);let head=0,tail=0;
  const visit=(p:number)=>{
    if(bg[p])return;
    const i=p*4;
    const near=raw[i+3]<16 || ((uniform||tolerance>0)&&Math.hypot(raw[i]/255-background[0],raw[i+1]/255-background[1],raw[i+2]/255-background[2])<=limit);
    if(near){bg[p]=1;queue[tail++]=p;}
  };
  for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x);}
  for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
  while(head<tail){const p=queue[head++],x=p%w;if(x)visit(p-1);if(x<w-1)visit(p+1);if(p>=w)visit(p-w);if(p<count-w)visit(p+w);}
  const initial=paletteFrom(raw);
  const illustration=initial.dominance>.72;
  if(illustration){
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=y*w+x,i=p*4;
      if(bg[p]&&raw[i+3]>240){for(let c=0;c<3;c++)data[i+c]=Math.round(background[c]*255);continue;}
      // Only average nearly identical neighbours: no cross-outline blur.
      const sum=[raw[i]*2,raw[i+1]*2,raw[i+2]*2];let weight=2;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;
        const j=(yy*w+xx)*4;
        if(Math.abs(raw[i+3]-raw[j+3])<8&&Math.hypot(raw[i]-raw[j],raw[i+1]-raw[j+1],raw[i+2]-raw[j+2])<14){for(let c=0;c<3;c++)sum[c]+=raw[j+c];weight++;}
      }
      for(let c=0;c<3;c++)data[i+c]=Math.round(sum[c]/weight);
    }
    ctx.putImageData(pixels,0,0);
  }
  const features=document.createElement('canvas');features.width=w;features.height=h;
  const fc=features.getContext('2d')!,feature=fc.createImageData(w,h);
  const lum=(p:number)=>(data[p*4]*.299+data[p*4+1]*.587+data[p*4+2]*.114)/255;
  for(let p=0;p<count;p++){
    const x=p%w,y=Math.floor(p/w),L=lum(p);let edge=0;
    for(const q of [x?p-1:p,x<w-1?p+1:p,y?p-w:p,y<h-1?p+w:p])edge=Math.max(edge,Math.abs(L-lum(q)));
    feature.data[p*4]=bg[p]?0:raw[p*4+3];
    feature.data[p*4+1]=Math.round(Math.min(1,edge*3)*255);
    feature.data[p*4+2]=Math.round(L*255);
    feature.data[p*4+3]=raw[p*4+3];
  }
  fc.putImageData(feature,0,0);
  const {palette,paletteCount}=illustration?paletteFrom(data):initial;
  const paletteLab=new Float32Array(72),invertedPaletteLab=new Float32Array(72);
  for(let i=0;i<paletteCount;i++){
    const rgb=Array.from(palette.slice(i*3,i*3+3));
    paletteLab.set(oklab(rgb),i*3);
    invertedPaletteLab.set(oklab(rgb.map(v=>1-v)),i*3);
  }
  const prepared={colour,features,palette,paletteLab,invertedPaletteLab,paletteCount,illustration,background,hasBackground:uniform||tail>0};
  if(!entries){entries=new Map();cache.set(image,entries);}
  if(entries.size>=3)entries.delete(entries.keys().next().value!);
  entries.set(key,prepared);
  return prepared;
}
