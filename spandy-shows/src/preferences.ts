export function clampSplit(value:number,width=0){
 const low=width>692?Math.max(.28,320/width):.28;
 const high=width>692?Math.min(.72,1-372/width):.72;
 return Math.max(low,Math.min(high,Number.isFinite(value)?value:.44));
}
export function readPreference(key:string,fallback:string){try{return localStorage.getItem(key)||fallback;}catch{return fallback;}}
export function writePreference(key:string,value:string){try{localStorage.setItem(key,value);}catch{/* Preferences are optional when storage is unavailable. */}}

export function editorSize(value:unknown){const n=Number(value);return Number.isFinite(n)?Math.max(12,Math.min(22,n)):15;}
export function themePreference(value:string){return value==='light'||value==='dark'?value:'system';}
