const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('spandyDesktop',{
 onEditorAction:callback=>{const listener=(_event,action)=>callback(action);ipcRenderer.on('spandy:editor-action',listener);return()=>ipcRenderer.removeListener('spandy:editor-action',listener);},
 editorContextMenu:selected=>ipcRenderer.send('spandy:editor-menu',selected),
 selectPythonEnvironment:()=>ipcRenderer.invoke('spandy:select-python-venv'),
 resetPythonEnvironment:()=>ipcRenderer.invoke('spandy:reset-python-venv'),
 openOutputFile:(file,reveal=false)=>ipcRenderer.invoke('spandy:output-file',file,reveal),
 openProgram:forLibrary=>ipcRenderer.invoke('spandy:open',!!forLibrary),
 saveProgram:(name,content,sourceName)=>ipcRenderer.invoke('spandy:save-program',name,content,sourceName),
 showProgramsFolder:()=>ipcRenderer.invoke('spandy:folder'),
 setDocumentTitle:title=>ipcRenderer.send('spandy:title',title),
 onCommand:callback=>{const listener=(_event,command)=>callback(command);ipcRenderer.on('spandy:command',listener);return()=>ipcRenderer.removeListener('spandy:command',listener);}
});
