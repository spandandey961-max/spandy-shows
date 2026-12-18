export function filePreview(data:string){
 try{
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  const image=bytes.length>=8&&[137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b)?'png':
   bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpeg':null;
  let text:string|null=null;
  try{
   const decoded=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
   if(!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(decoded))text=decoded;
  }catch{}
  return {bytes:bytes.length,text,image};
 }catch{return null;}
}

export function filePanels(stale:boolean,visualize:boolean,last:boolean,hasSnapshots:boolean,hasGenerated:boolean){
 return {snapshots:!stale&&visualize&&hasSnapshots&&!(last&&hasGenerated),generated:!stale&&hasGenerated&&(!visualize||last)};
}
