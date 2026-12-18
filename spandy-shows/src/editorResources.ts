type CachedModel={getValueLength():number;dispose():void};
/** Keep active/recent undo histories; workspace drafts remain owned by App. */
export function pruneEditorModels<T extends CachedModel>(models:Map<string,T>,active:string,maxModels=24,maxTextBytes=8*1024*1024){
 const current=models.get(active);if(!current)return;
 models.delete(active);models.set(active,current);
 let bytes=0;for(const m of models.values())bytes+=m.getValueLength()*2;
 for(const [key,model] of models){
  if(models.size<=maxModels&&bytes<=maxTextBytes)break;
  if(key===active)continue;
  bytes-=model.getValueLength()*2;models.delete(key);model.dispose();
 }
}
import {indexSource,type Index} from './completions.ts';
import type {Language} from './types';
type SymbolModel={getAlternativeVersionId():number;getPositionAt(offset:number):{lineNumber:number;column:number};getValueInRange(range:{startLineNumber:number;startColumn:number;endLineNumber:number;endColumn:number}):string};
const indexes=new WeakMap<SymbolModel,{version:number;language:Language;index:Index}>();
export function completionIndex(model:SymbolModel,language:Language){
 const version=model.getAlternativeVersionId(),cached=indexes.get(model);if(cached?.version===version&&cached.language===language)return cached.index;
 const end=model.getPositionAt(1100000),text=model.getValueInRange({startLineNumber:1,startColumn:1,endLineNumber:end.lineNumber,endColumn:end.column});
 const index=indexSource(text,language);indexes.set(model,{version,language,index});return index;
}
const symbols=new WeakMap<SymbolModel,{version:number;words:string[]}>();
export function completionSymbols(model:SymbolModel){
 const version=model.getAlternativeVersionId(),cached=symbols.get(model);if(cached?.version===version)return cached.words;
 const end=model.getPositionAt(100000),text=model.getValueInRange({startLineNumber:1,startColumn:1,endLineNumber:end.lineNumber,endColumn:end.column});
 const words=[...new Set(text.match(/\b[A-Za-z_]\w*\b/g)||[])].slice(0,500);
 symbols.set(model,{version,words});return words;
}

