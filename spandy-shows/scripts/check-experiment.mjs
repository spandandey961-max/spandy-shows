import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {join} from 'node:path';

// Use the native binary on Windows: its exit status must survive the npm shim.
const windowsBinary=join(process.env.APPDATA||'', 'npm/node_modules/@flagsmith/cli/node_modules/@flagsmith/cli_windows_amd64/flagsmith.exe');
const cli=process.env.FLAGSMITH_CLI || (process.platform==='win32'&&existsSync(windowsBinary)?windowsBinary:'flagsmith');
export function api(path,body){
 const args=['api',path,'--no-input'];
 if(body!==undefined)args.push('--input','-');
 const output=execFileSync(cli,args,{encoding:'utf8',input:body===undefined?undefined:JSON.stringify(body),stdio:['pipe','pipe','pipe']}).trim();
 return output?JSON.parse(output):null;
}
export function checkExperiment(environment,experiment){
 const base=`api/v1/environments/${environment}/`;
 const warehouses=api(base+'warehouse-connections/');
 if(warehouses.length!==1)throw new Error(`Expected one existing warehouse; found ${warehouses.length}. No connection was created.`);
 const warehouse=warehouses[0];
 if(warehouse.status==='errored'||warehouse.status_detail)throw new Error(JSON.stringify(warehouse));
 const details=api(base+`experiments/${experiment}/`);
 if(details.status!=='running')throw new Error(`Experiment ${experiment} is ${details.status}, expected running.`);
 if(details.feature.name!=='trace_exploration_prompt')throw new Error('Unexpected experiment flag.');
 const option=details.feature.multivariate_options.find(option=>option.key==='guided_prompt'&&option.string_value==='guided_prompt');
 if(!option)throw new Error('Treatment variation must have key guided_prompt.');
 const linked=details.metrics.find(metric=>metric.aggregation==='occurrence'&&metric.direction==='up');
 if(!linked)throw new Error('Missing linked occurrence/up metric.');
 const metric=api(base+`experiment-metrics/${linked.metric}/`);
 if(metric.definition.event!=='trace_explored')throw new Error('Conversion metric event must be trace_explored.');
 const rollout=details.experiment_rollout;
 if(!rollout.enabled||rollout.feature_state_value.value!=='control'||rollout.multivariate_feature_state_values[0]?.multivariate_feature_option!==option.id||rollout.rollout_percentage!==100||rollout.multivariate_feature_state_values.length!==1||rollout.multivariate_feature_state_values[0].percentage_allocation!==50)throw new Error('Expected 100% rollout with a 50/50 split.');
 return {environment,experiment,status:details.status,warehouseId:warehouse.id,warehouseStatus:warehouse.status,eventsReceived:warehouse.total_events_received,allocation:'50/50'};
}
if(process.argv[1]?.endsWith('check-experiment.mjs')){
 const [environment,experiment]=process.argv.slice(2);
 if(!environment||!/^\d+$/.test(experiment||''))throw new Error('Usage: node scripts/check-experiment.mjs <environment-key> <experiment-id>');
 console.log(JSON.stringify(checkExperiment(environment,experiment),null,2));
}
