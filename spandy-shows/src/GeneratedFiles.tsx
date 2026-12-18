import {useState} from 'react';
import {Download,FolderOpen} from 'lucide-react';
import {desktop} from './desktop';
import {filePreview} from './generatedFilePreview';

export function textPreview(data:string):string|null{return filePreview(data)?.text??null;}
export default function GeneratedFiles({files,savedPaths,download,onError,heading='Generated files'}:{files:Record<string,string>;savedPaths:Record<string,string>;download:(name:string,data:string)=>void;onError:(message:string)=>void;heading?:string|null}){
 const [failedImages,setFailedImages]=useState<Record<string,string>>({});
 return <section className="generated-files">{heading&&<h3>{heading}</h3>}
  {Object.entries(files).map(([name,data])=>{
   const preview=filePreview(data),text=preview?.text??null,path=savedPaths[name];
   return <article className="generated-file-card" key={name}>
    <strong>{name}</strong><small>{preview?`${preview.bytes} bytes`:'Invalid file data'}{text!==null?` · ${text.split('\n').length} lines`:''}</small>
    {path&&<p className="saved-file-path">Saved to {path}</p>}
    {text!==null?<pre className="generated-text" aria-label={name+' contents'}>{text.slice(0,32768).split('\n').map((line,index)=><span className="generated-line" key={index}><span className="line-number" aria-hidden="true">{index+1}</span>{line}{'\n'}</span>)}</pre>:preview?.image&&failedImages[name]!==data?<img className="generated-image" src={`data:image/${preview.image};base64,${data}`} alt={name} onError={()=>setFailedImages(previous=>({...previous,[name]:data}))}/>:!preview||/\.(png|jpe?g)$/i.test(name)?<p>Preview unavailable. Save valid file data to inspect it.</p>:null}
    {text!==null&&text.length>32768&&<p>Preview limited to 32 KiB. Save the file to see all content.</p>}
    <div className="file-actions"><button className="small-button" disabled={!preview} onClick={()=>download(name,data)}><Download size={14}/>Save As</button>
    {desktop&&path&&<><button className="small-button" onClick={()=>void window.spandyDesktop?.openOutputFile(path,true).catch(e=>onError(e.message))}><FolderOpen size={14}/>Show in folder</button><button className="small-button" onClick={()=>void window.spandyDesktop?.openOutputFile(path).catch(e=>onError(e.message))}>Open file</button></>}
    </div>
   </article>;
  })}
 </section>;
}
