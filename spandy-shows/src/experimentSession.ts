export function participantIdentity(storage:Pick<Storage,'getItem'|'setItem'>,create:()=>string,renew=false){
 const key='spandy-experiment-participant-v1';
 const existing=storage.getItem(key);
 if(existing&&!renew)return existing;
 const id=create();storage.setItem(key,id);return id;
}

/** One conversion per execution after three distinct, deliberately visited steps. */
export class ExplorationSession {
 private run='';
 private steps=new Set<number>();
 private sent=false;
 explore(run:string,step:number,totalSteps:number,enrolled:boolean,send:()=>void){
  if(!enrolled||totalSteps<4||!Number.isInteger(step)||step<0||step>=totalSteps)return;
  if(run!==this.run){this.run=run;this.steps.clear();this.sent=false;}
  this.steps.add(step);
  if(this.steps.size>=3&&!this.sent){this.sent=true;send();}
 }
}
