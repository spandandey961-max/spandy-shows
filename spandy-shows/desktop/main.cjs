const {app,BrowserWindow,Menu,dialog,ipcMain,shell,screen,protocol,net,clipboard}=require('electron');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const http=require('node:http');
const {pathToFileURL}=require('node:url');
const ROOT=path.resolve(__dirname,'../..');
const option=name=>process.argv.find(arg=>arg.startsWith(`--${name}=`))?.slice(name.length+3);
const DATA=path.resolve(option('data-dir')||path.join(process.env.LOCALAPPDATA||app.getPath('appData'),'Spandy Shows'));
const TOKEN=crypto.randomBytes(32).toString('hex');
const ORIGIN='spandy://app';
protocol.registerSchemesAsPrivileged([{scheme:'spandy',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true,codeCache:true}}]);
const ICON=path.join(ROOT,'Spandy Shows.ico');
fs.mkdirSync(DATA,{recursive:true});fs.mkdirSync(path.join(DATA,'Logs'),{recursive:true});
const STORE=fs.existsSync(path.join(__dirname,'store.json'));
app.setName('Spandy Shows');if(!STORE)app.setAppUserModelId('SpandyShows.Desktop');
app.setPath('userData',path.join(DATA,'BrowserProfile'));
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
let window,backend,connection,backendReady,quitting=false,loaded=false;
const log=require('./log.cjs')(path.join(DATA,'Logs/desktop.log'));
const USER_FILES=path.join(app.getPath('documents'),'Spandy Shows','Files');
const writeJSON=(file,value)=>{const temporary=file+'.tmp';fs.writeFileSync(temporary,JSON.stringify(value));fs.renameSync(temporary,file);};
const statePath=path.join(DATA,'window.json');
function bounds(){
 const area=screen.getPrimaryDisplay().workArea;
 let saved={};try{saved=JSON.parse(fs.readFileSync(statePath,'utf8'));}catch{}
 const width=Math.min(area.width,Math.max(760,Number(saved.width)||Math.min(1440,area.width*.94)));
 const height=Math.min(area.height,Math.max(540,Number(saved.height)||Math.min(900,area.height*.94)));
 const position={x:Number(saved.x),y:Number(saved.y),width:Math.round(width),height:Math.round(height)};
 if(!Number.isFinite(position.x)||!Number.isFinite(position.y)||!screen.getAllDisplays().some(d=>position.x<d.workArea.x+d.workArea.width-100&&position.x+width>d.workArea.x+100&&position.y<d.workArea.y+d.workArea.height-60&&position.y>=d.workArea.y-20)){
  position.x=Math.round(area.x+(area.width-width)/2);position.y=Math.round(area.y+(area.height-height)/2);
 }
 return {...position,maximized:!!saved.maximized,zoom:Math.min(2,Math.max(.75,Number(saved.zoom)||1))};
}
function persistWindow(){
 if(window&&!window.isDestroyed())writeJSON(statePath,{...window.getNormalBounds(),maximized:window.isMaximized(),zoom:window.webContents.getZoomFactor()});
}
function setZoom(factor){
 if(!window||window.isDestroyed()||!Number.isFinite(factor))return;
 const zoom=Math.round(Math.min(2,Math.max(.75,factor))*100)/100;
 window.webContents.setZoomFactor(zoom);
 persistWindow();
}
function stepZoom(delta){if(window&&!window.isDestroyed())setZoom(window.webContents.getZoomFactor()+delta);}
function handleZoom(event,input){
 if(input.type!=='keyDown'||!(input.control||input.meta)||input.alt||input.isComposing)return;
 if(input.key==='+'||input.key==='='||input.code==='NumpadAdd'){
  event.preventDefault();stepZoom(.1);
 }else if(input.key==='-'||input.key==='_'||input.code==='NumpadSubtract'){
  event.preventDefault();stepZoom(-.1);
 }else if(input.key==='0'||input.code==='Numpad0'){
  event.preventDefault();setZoom(1);
 }
}
function command(name){if(loaded&&window&&!window.isDestroyed())window.webContents.send('spandy:command',name);}
function integrate(){
 if(STORE||process.argv.includes('--no-integration'))return;
 const custom=option('shortcut-root');
 const locations=custom?[path.join(custom,'Desktop'),path.join(custom,'Start Menu')]:[app.getPath('desktop'),path.join(app.getPath('appData'),'Microsoft/Windows/Start Menu/Programs')];
 for(const location of locations){
  try{fs.mkdirSync(location,{recursive:true});const target=path.join(location,'Spandy Shows.lnk');
   let existing;try{existing=shell.readShortcutLink(target);}catch{}
   if(!existing||existing.target!==process.execPath||existing.icon!==ICON||existing.appUserModelId!=='SpandyShows.Desktop')shell.writeShortcutLink(target,fs.existsSync(target)?'replace':'create',{target:process.execPath,cwd:ROOT,description:'See your code, step by step.',icon:ICON,iconIndex:0,appUserModelId:'SpandyShows.Desktop'});
  }catch(error){log('Shortcut: '+error.message);}
 }
}
function requestShutdown(){
 return new Promise(resolve=>{
  if(!backend||backend.exitCode!==null)return resolve();
  let finished=false;const done=()=>{if(!finished){finished=true;resolve();}};
  backend.once('exit',done);
  const timeout=setTimeout(()=>{
   if(backend.exitCode===null){const killer=spawn(path.join(process.env.SYSTEMROOT||'C:/Windows','System32/taskkill.exe'),['/PID',String(backend.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});killer.on('error',done);killer.on('exit',done);}else done();
  },4500);timeout.unref();
  if(connection){const request=http.request({hostname:'127.0.0.1',port:connection.port,path:'/api/desktop/shutdown',method:'POST',headers:{'X-Spandy-Token':TOKEN,'Content-Type':'application/json','Content-Length':2}},res=>res.resume());request.on('error',()=>{});request.end('{}');}
  else backend.kill();
 });
}
function startBackend(){
 return new Promise((resolve,reject)=>{
  let pythonModules;try{pythonModules=JSON.parse(fs.readFileSync(path.join(DATA,'python-modules.json'),'utf8')).path;}catch{}
  const environment={...process.env,SPANDY_DESKTOP_TOKEN:TOKEN,SPANDY_USER_FILES_DIR:USER_FILES,PYTHONIOENCODING:'utf-8',PYTHONUNBUFFERED:'1'};
  if(pythonModules&&fs.existsSync(pythonModules))environment.SPANDY_PYTHON_MODULES=pythonModules;
  for(const key of ['PYTHONHOME','PYTHONPATH','VIRTUAL_ENV','DATABASE_URL','SPANDY_JOB_ROOT','SPANDY_CONFIG_PATH'])delete environment[key];
  backend=spawn(path.join(ROOT,'runtime/python/python.exe'),['-I',path.join(ROOT,'app/desktop/service.py'),'--root',ROOT,'--data',DATA,'--parent',String(process.pid)],{cwd:ROOT,env:environment,windowsHide:true,stdio:['ignore','pipe','pipe']});
  let buffer='',ready=false;
  const timer=setTimeout(()=>reject(new Error('The local engines did not start. See the device Logs folder.')),45000);
  backend.stdout.on('data',chunk=>{buffer+=chunk.toString();let split;while((split=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,split);buffer=buffer.slice(split+1);try{const event=JSON.parse(line);if(event.ready&&!ready){ready=true;clearTimeout(timer);connection=event;writeJSON(path.join(DATA,'session.json'),{...event,appPid:process.pid,root:ROOT});resolve(event);}}catch{log(line);}}});
  backend.stderr.on('data',chunk=>log('Backend: '+chunk.toString()));
  backend.on('error',error=>{clearTimeout(timer);reject(error);});
  backend.on('exit',code=>{clearTimeout(timer);if(!ready)reject(new Error('The local engines stopped during startup. See the device Logs folder.'));else if(!quitting){dialog.showErrorBox('Spandy Shows','The local compiler stopped. Your saved programs are safe. Close and reopen the app.');app.quit();}log('Backend exited '+code);});
 });
}
function trusted(event){return !!window&&event.sender===window.webContents&&event.senderFrame?.url.startsWith(ORIGIN+'/');}
ipcMain.handle('spandy:select-python-venv',async event=>{
 if(!trusted(event))throw new Error('Workspace is not ready.');
 const choice=await dialog.showOpenDialog(window,{title:'Choose a Python 3.12 venv site-packages folder (takes effect next launch)',properties:['openDirectory']});
 if(choice.canceled)return null;
 const folder=choice.filePaths[0];
 if(path.basename(folder).toLowerCase()!=='site-packages')throw new Error('Choose the site-packages folder inside your Python 3.12 environment.');
 writeJSON(path.join(DATA,'python-modules.json'),{path:folder});return folder;
});
ipcMain.handle('spandy:reset-python-venv',event=>{if(!trusted(event))throw new Error('Workspace is not ready.');writeJSON(path.join(DATA,'python-modules.json'),{});});
ipcMain.handle('spandy:open',async (event,forLibrary)=>{
 if(!trusted(event))throw new Error('Workspace is not ready.');
 const chosen=await dialog.showOpenDialog(window,{title:forLibrary?'Add a device program to My programs':'Open a program',defaultPath:forLibrary?(connection?.deviceFolder||app.getPath('documents')):undefined,properties:['openFile'],filters:[{name:'Programs',extensions:['py','java','c','cpp','cc','cxx','json','txt']},{name:'All files',extensions:['*']}]});
 if(chosen.canceled)return null;const file=chosen.filePaths[0];
 if(fs.statSync(file).size>2*1024*1024)throw new Error('Choose a program file smaller than 2 MB.');
 return {name:path.basename(file),source:await fs.promises.readFile(file,'utf8')};
});
ipcMain.handle('spandy:save-program',async(event,name,content,sourceName)=>{
 if(!trusted(event)||typeof name!=='string'||typeof content!=='string'||Buffer.byteLength(content)>2*1024*1024)throw new Error('Invalid program file.');
 const record=JSON.parse(content);if(record.format!=='spandy-shows-program'||typeof record.source!=='string'||!['python','java','c','cpp'].includes(record.language))throw new Error('Invalid program file.');
 const safeName=name.replace(/[<>:"/\\|?*\x00-\x1f]/g,'').replace(/[. ]+$/,'').slice(0,80)||'Program';
 const extension={python:'py',java:'java',c:'c',cpp:'cpp'}[record.language];
 const baseName=record.language==='java'&&typeof sourceName==='string'&&/^[\p{L}_$][\p{L}\p{N}_$]*\.java$/u.test(sourceName)?sourceName:safeName.replace(/\.(py|java|c|cpp)$/i,'')+'.'+extension;
 const chosen=await dialog.showSaveDialog(window,{title:'Save source code — choose a location',defaultPath:path.join((()=>{try{return JSON.parse(fs.readFileSync(path.join(DATA,'save-folder.json'),'utf8')).folder||app.getPath('documents')}catch{return app.getPath('documents')}})(),baseName),filters:[{name:'Source code (.'+extension+')',extensions:[extension]}],properties:['showOverwriteConfirmation','createDirectory']});
 if(chosen.canceled||!chosen.filePath)return null;
 if(path.extname(chosen.filePath).toLowerCase()!=='.'+extension)throw new Error('Choose a .'+extension+' filename to save this program.');
 const temporary=chosen.filePath+'.'+crypto.randomUUID()+'.tmp';
 try{await fs.promises.writeFile(temporary,record.source,{encoding:'utf8',flag:'wx'});await fs.promises.rename(temporary,chosen.filePath);}finally{await fs.promises.rm(temporary,{force:true});}
 writeJSON(path.join(DATA,'save-folder.json'),{folder:path.dirname(chosen.filePath)});return chosen.filePath;
});
async function deviceFolder(){try{await backendReady;}catch{}return shell.openPath(connection?.deviceFolder||DATA);}
ipcMain.handle('spandy:folder',event=>{if(!trusted(event))throw new Error('Workspace is not ready.');return deviceFolder();});
ipcMain.handle('spandy:output-file',async(event,file,reveal)=>{
 if(!trusted(event)||typeof file!=='string')throw new Error('Workspace is not ready.');
 const actual=await fs.promises.realpath(file),root=await fs.promises.realpath(USER_FILES);
 const relative=path.relative(root,actual);
 if(!relative||relative.startsWith('..')||path.isAbsolute(relative))throw new Error('Choose a generated program file.');
 if(reveal){shell.showItemInFolder(actual);return;}
 if(!/\.(txt|csv|json|log|md|png|jpe?g)$/i.test(actual))throw new Error('Use Save As for this file type.');
 const error=await shell.openPath(actual);if(error)throw new Error(error);
});
let editorMenuAt=0;
ipcMain.on('spandy:editor-menu',async(event,selected)=>{
 if(!trusted(event)||typeof selected!=='string')return;
 editorMenuAt=Date.now();
 const send=(action,text='')=>window.webContents.send('spandy:editor-action',{action,text});
 Menu.buildFromTemplate([
 {label:'Cut',enabled:!!selected,click:async()=>{await clipboard.writeText(selected);send('cut');}},
 {label:'Copy',enabled:!!selected,click:()=>clipboard.writeText(selected)},
 {label:'Paste',enabled:await clipboard.readText().then(text=>text.length>0).catch(()=>false),click:async()=>{const text=await clipboard.readText();window.webContents.send('spandy:editor-action',{action:'paste',text});}},
 {type:'separator'},{label:'Select All',click:()=>send('selectAll')},{type:'separator'},{label:'Find',click:()=>send('find')},{label:'Replace',click:()=>send('replace')},{label:'Toggle comment',click:()=>send('comment')},{label:'Reindent lines',click:()=>send('indent')}
 ]).popup({window});
});
ipcMain.on('spandy:title',(event,title)=>{if(trusted(event)&&typeof title==='string')window.setTitle('Spandy Shows — '+title.slice(0,80));});
if(!app.requestSingleInstanceLock()){app.quit();}
else{
 app.on('second-instance',()=>{if(window){if(window.isMinimized())window.restore();window.show();window.focus();}});
 app.whenReady().then(async()=>{
  protocol.handle('spandy',async request=>{
   const url=new URL(request.url);
   if(url.hostname!=='app'||request.initiatorOrigin&&request.initiatorOrigin!==ORIGIN)return new Response('Workspace unavailable',{status:403});
   if(!url.pathname.startsWith('/api/')){
    if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
    const directory=path.join(ROOT,'app/dist');
    let file;try{file=path.resolve(directory,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));}catch{return new Response('Invalid path',{status:400});}
    const relative=path.relative(directory,file);
    if(relative.startsWith('..')||path.isAbsolute(relative)||!fs.existsSync(file)||!fs.statSync(file).isFile())return new Response('Not found',{status:404});
    return net.fetch(pathToFileURL(file).href,{method:request.method});
   }
   try{await backendReady;}catch{return new Response('Local engines unavailable',{status:503});}
   if(!connection)return new Response('Local engines unavailable',{status:503});
   const headers=new Headers(request.headers);headers.set('X-Spandy-Token',TOKEN);headers.delete('host');
   const body=['GET','HEAD'].includes(request.method)?undefined:await request.arrayBuffer();
   return net.fetch(`http://127.0.0.1:${connection.port}${url.pathname}${url.search}`,{method:request.method,headers,body,bypassCustomProtocolHandlers:true});
  });
  const saved=bounds();
  window=new BrowserWindow({...saved,title:'Spandy Shows',icon:ICON,minWidth:760,minHeight:540,backgroundColor:'#161c19',show:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,webviewTag:false}});
  window.webContents.on('before-input-event',handleZoom);
  window.webContents.on('context-menu',(_event,params)=>{setTimeout(()=>{
   if(Date.now()-editorMenuAt<200)return;
   if(!window.webContents.getURL().startsWith(ORIGIN+'/'))return;
   const items=params.isEditable?[
    {role:'cut',enabled:params.editFlags.canCut},
    {role:'copy',enabled:params.editFlags.canCopy},
    {role:'paste',enabled:params.editFlags.canPaste},
    {type:'separator'},{role:'selectAll'}
   ]:params.selectionText?[{role:'copy'},{role:'selectAll'}]:[];
   if(items.length)Menu.buildFromTemplate(items).popup({window});
  },50);});

  if(saved.maximized)window.maximize();
  window.webContents.setZoomFactor(saved.zoom);
  let debounce;for(const event of ['resize','move','maximize','unmaximize'])window.on(event,()=>{clearTimeout(debounce);debounce=setTimeout(persistWindow,200);});
  window.on('close',persistWindow);
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  window.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith(ORIGIN+'/'))event.preventDefault();});
  window.webContents.session.setPermissionRequestHandler((contents,permission,callback)=>callback(permission==='clipboard-sanitized-write'&&contents.getURL().startsWith(ORIGIN+'/')));
  window.webContents.session.setPermissionCheckHandler((_contents,permission,origin)=>permission==='clipboard-sanitized-write'&&origin===ORIGIN);
  window.webContents.session.webRequest.onBeforeRequest((details,callback)=>{
   const base=connection?`http://127.0.0.1:${connection.port}`:'';
   const allowed=details.url.startsWith('file://')&&(details.url.includes('/resources/app/')||details.url.startsWith(pathToFileURL(path.join(ROOT,'app/dist')+path.sep).href))||details.url.startsWith(ORIGIN+'/')||details.url.startsWith('blob:'+ORIGIN+'/')||base&&details.url.startsWith(base+'/');
   callback({cancel:!allowed});
  });
  window.webContents.session.on('will-download',(_event,item)=>item.setSaveDialogOptions({title:'Export program',defaultPath:path.join(app.getPath('documents'),path.basename(item.getFilename()))}));
  const menu=Menu.buildFromTemplate([
   {label:'File',submenu:[{label:'New program',accelerator:'CmdOrCtrl+N',click:()=>command('new')},{label:'Open…',accelerator:'CmdOrCtrl+O',click:()=>command('open')},{label:'Save program…',accelerator:'CmdOrCtrl+S',click:()=>command('save')},{label:'Export code…',accelerator:'CmdOrCtrl+Shift+S',click:()=>command('export')},{type:'separator'},{label:'My programs',accelerator:'CmdOrCtrl+P',click:()=>command('programs')},{label:'Show device folder',click:()=>deviceFolder()},{type:'separator'},{role:'quit',label:'Exit Spandy Shows'}]},
   {label:'Edit',submenu:[{label:'Undo',accelerator:'CmdOrCtrl+Z',click:()=>command('undo')},{label:'Redo',accelerator:'CmdOrCtrl+Y',click:()=>command('redo')},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},
   {label:'Run',submenu:[{label:'Run code',accelerator:'F5',click:()=>command('run')},{label:'Visualize',accelerator:'F6',click:()=>command('visualize')}]},
   {label:'View',submenu:[{label:'Actual Size',accelerator:'CmdOrCtrl+0',click:()=>setZoom(1)},{label:'Zoom In',accelerator:'CmdOrCtrl+=',click:()=>stepZoom(.1)},{label:'Zoom Out',accelerator:'CmdOrCtrl+-',click:()=>stepZoom(-.1)},{type:'separator'},{role:'togglefullscreen'}]},
   {label:'Help',submenu:[{label:'Help & shortcuts',accelerator:'F1',click:()=>command('help')},{label:'About Spandy Shows',click:()=>dialog.showMessageBox(window,{type:'info',title:'Spandy Shows',icon:ICON,message:'Spandy Shows',detail:`See your code, step by step.\nDesktop edition ${app.getVersion()}\nPython, Java, C and C++ run on this device.\nSaved programs stay on this device.`})}]}
  ]);Menu.setApplicationMenu(menu);
  try{backendReady=startBackend();backendReady.catch(()=>{});await window.loadURL(ORIGIN+'/');loaded=true;window.webContents.setZoomFactor(saved.zoom);log('Editor loaded.');integrate();await backendReady;if(quitting)return;log('Workspace ready.');}
  catch(error){log(error.stack||error.message);if(quitting)return;dialog.showErrorBox('Spandy Shows',error.message);app.quit();}
 });
 app.on('window-all-closed',()=>app.quit());
 app.on('before-quit',event=>{if(quitting)return;event.preventDefault();quitting=true;persistWindow();if(window&&!window.isDestroyed())window.hide();requestShutdown().finally(()=>{try{fs.unlinkSync(path.join(DATA,'session.json'));}catch{}app.exit(0);});});
}
