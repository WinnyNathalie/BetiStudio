export type Adjustments = { exposure:number; brightness:number; contrast:number; highlights:number; shadows:number; whites:number; blacks:number; temperature:number; tint:number; vibrance:number; saturation:number };
export const neutral: Adjustments = {exposure:0, brightness:0, contrast:0, highlights:0, shadows:0, whites:0, blacks:0, temperature:0, tint:0, vibrance:0, saturation:0};
export type Edit = { adjustments: Adjustments; ratio:string; rotation:number; flipX:boolean; flipY:boolean };
export const initialEdit = (): Edit => ({adjustments:{...neutral}, ratio:'original', rotation:0, flipX:false, flipY:false});
export function cropDimensions(width:number,height:number,ratio:string) { const ratios:Record<string,number>={'1:1':1,'4:5':4/5,'3:4':3/4,'9:16':9/16,'16:9':16/9,'3:2':3/2,'4:3':4/3,'2:3':2/3}; const r=ratios[ratio]; if(!r)return {x:0,y:0,width,height}; const w=Math.min(width,height*r), h=w/r; return {x:(width-w)/2,y:(height-h)/2,width:w,height:h}; }
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const linear=(v:number)=>v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);
const srgb=(v:number)=>v<=0.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-0.055;
export function adjustPixels(data:Uint8ClampedArray,a:Adjustments) {
 if(Object.values(a).every(v=>v===0)) return;
 for(let i=0;i<data.length;i+=4){
  let r=linear(data[i]/255),g=linear(data[i+1]/255),b=linear(data[i+2]/255);
  const exposure=Math.pow(2,a.exposure); r*=exposure;g*=exposure;b*=exposure;
  let lum=0.2126*r+0.7152*g+0.0722*b;
  const tone=(a.brightness/100)*0.18+(a.shadows/100)*Math.pow(1-clamp(lum),2)*0.35+(a.highlights/100)*Math.pow(clamp(lum),2)*0.35+(a.whites/100)*Math.pow(clamp(lum),4)*0.25+(a.blacks/100)*Math.pow(1-clamp(lum),4)*0.2;
  const contrast=1+a.contrast/100; r=(r+tone-0.18)*contrast+0.18;g=(g+tone-0.18)*contrast+0.18;b=(b+tone-0.18)*contrast+0.18;
  r*=1+a.temperature/300+a.tint/600; b*=1-a.temperature/300+a.tint/600; g*=1-a.tint/300;
  lum=0.2126*r+0.7152*g+0.0722*b; const max=Math.max(r,g,b),min=Math.min(r,g,b); const chroma=max-min; const sat=Math.max(0,1+a.saturation/100+(a.vibrance/100)*(1-clamp(chroma))*0.75);
  r=lum+(r-lum)*sat;g=lum+(g-lum)*sat;b=lum+(b-lum)*sat;
  data[i]=Math.round(clamp(srgb(Math.max(0,r)))*255);data[i+1]=Math.round(clamp(srgb(Math.max(0,g)))*255);data[i+2]=Math.round(clamp(srgb(Math.max(0,b)))*255);
 }
}
export function render(image:ImageBitmap, edit:Edit, maxSide:number, original=false):HTMLCanvasElement {
 const rotated=edit.rotation%180!==0; const iw=rotated?image.height:image.width, ih=rotated?image.width:image.height;
 const crop=cropDimensions(iw,ih,edit.ratio); const scale=Math.min(1,maxSide/Math.max(crop.width,crop.height),Math.sqrt(24000000/(crop.width*crop.height)));
 const canvas=document.createElement('canvas'); canvas.width=Math.max(1,Math.round(crop.width*scale));canvas.height=Math.max(1,Math.round(crop.height*scale));
 const ctx=canvas.getContext('2d',{willReadFrequently:true}); if(!ctx)throw new Error('Canvas is unavailable in this browser.');
 ctx.scale(scale,scale);ctx.translate(-crop.x,-crop.y);ctx.translate(iw/2,ih/2);ctx.rotate(edit.rotation*Math.PI/180);ctx.scale(edit.flipX?-1:1,edit.flipY?-1:1);ctx.drawImage(image,-image.width/2,-image.height/2);ctx.setTransform(1,0,0,1,0,0);
 if(!original){const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);adjustPixels(pixels.data,edit.adjustments);ctx.putImageData(pixels,0,0);} return canvas;
}
