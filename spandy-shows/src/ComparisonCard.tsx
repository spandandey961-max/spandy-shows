import type {LiveComparison,Operand} from './comparison';
import {operandText} from './comparison';
export default function ComparisonCard({comparison}:{comparison:LiveComparison}){
 const operand=(v:Operand,i:number,side:string)=><div className="compare-value" data-target={v.key} title={operandText(v)}><span className={'compare-port port-'+side} style={{left:((i*2+(side==='left'?1:2))/(comparison.items.length*2+1)*100)+'%',right:'auto',top:-3}} data-compare-port-side="top" data-memory-target={'compare:'+i+':'+side} aria-hidden="true"/>{operandText(v)}</div>;
 return <article data-card-id="compare" data-compound={comparison.items.length>1?'true':undefined} className={'comparison-card compare-'+(comparison.result?'true':'false')} aria-label={'Comparison '+(comparison.result?'True':'False')}>
  <header title={'Using recorded values at line '+comparison.line+': '+comparison.expression}><strong>{comparison.items.length===1&&comparison.items[0].result!==comparison.result?'Condition':'Compare'} <code>{comparison.items.length===1&&comparison.items[0].result===comparison.result?comparison.items[0].operator:''}</code></strong><span className="compare-result">{comparison.result?'✓ True':'✕ False'}</span></header>
  {comparison.items.map((item,i)=><section className="compare-part" key={i} aria-label={item.left.label+' '+item.operator+' '+item.right.label+', '+item.result}>
   {comparison.items.length>1&&<small className="compare-subresult">{i+1} of {comparison.items.length}</small>}{item.join&&<small className="compare-subresult">{item.join}</small>}<div className="compare-grid">{operand(item.left,i,'left')}{operand(item.right,i,'right')}
    {[item.left,item.right].map((v,j)=><div className="compare-expression" data-target={v.key} key={j} title={v.label+(v.resolved!==v.label?' · '+v.resolved:'')}>{v.label}{v.resolved!==v.label&&<small>{v.resolved}</small>}</div>)}
   </div>{(comparison.items.length>1||item.result!==comparison.result)&&<small className="compare-subresult">{item.operator} · {item.result?'✓ True':'✕ False'}</small>}
  </section>)}
  {comparison.skipped&&<small className="compare-skipped">Remaining condition skipped</small>}
 </article>;
}
