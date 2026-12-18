from pathlib import Path
import runpy,sys,json,asyncio
fixture=runpy.run_path('tests/verify_release_stress.py',run_name='fixtures');out=fixture['out'];cases=fixture['cases'];execute=fixture['execute_job'];Request=fixture['JobRequest']
async def main():
 results=[]
 for lang,name,source,expected in cases:
  if name not in ('collections-alias-files','array-heap-files','stl-alias-files'):continue
  t=await execute({'id':'observation-'+lang,'program':Request(language=lang,execution='visualize',source=source),'cancel':asyncio.Event()})
  assert t['status']=='completed',t['diagnostics']
  observations=[]
  for step in t['steps']:
   scopes=[step['globals'],*[f['locals'] for f in step['frames']]]
   for scope in scopes:
    if lang=='c':
     if not all(k in scope for k in ('head','tail')):continue
     head=scope['head'].get('ref');tail=scope['tail'].get('ref');obj=step['objects'].get(head,{})
     if obj.get('fields',{}).get('next',{}).get('ref')==tail and tail:observations.append({'heapNextIdentity':True})
    else:
     key='map' if lang=='java' else 'd'
     if 'alias' not in scope or key not in scope:continue
     ref=scope[key].get('ref')
     if not ref or scope['alias'].get('ref')!=ref:continue
     obj=step['objects'].get(ref,{})
     if obj.get('entries'):observations.append({'aliasSameIdentity':True,'visibleEntries':len(obj['entries']),'truncated':obj.get('truncated',False),'type':obj.get('type')})
  assert observations,lang+' did not display expected collection/heap identities'
  r={'language':lang,'case':name,'passed':True,'observed':observations[-1]};results.append(r);print(json.dumps(r),flush=True)
 (out/'observation-results.json').write_text(json.dumps(results,indent=2))
asyncio.run(main())
