const fs=require('node:fs/promises');
module.exports=function boundedLog(file){
 let pending=Promise.resolve(),queued=0;
 return message=>{
  const text=new Date().toISOString()+' '+String(message).slice(0,8192)+'\n';
  if(queued>65536)return;
  queued+=Buffer.byteLength(text);
  pending=pending.then(async()=>{
   const size=await fs.stat(file).then(s=>s.size).catch(()=>0);
   if(size>1024*1024){await fs.rm(file+'.1',{force:true});await fs.rename(file,file+'.1');}
   await fs.appendFile(file,text);
  }).catch(()=>{}).finally(()=>{queued-=Buffer.byteLength(text);});
 };
};
