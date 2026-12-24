// Node entry point. Only load the repository's own rules, never execute a
// recording or an input file as code. No browser, network or database.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function load(){
  const ctx=vm.createContext({});
  for(const name of ['timeline','lore','game','world','cast','residents','frontier','tents','north',
    'details','routines','travel','dialogue','street','orders','ron','simulation']){
    const filename=path.resolve(__dirname,'../dist',name+'.js');
    vm.runInContext(fs.readFileSync(filename,'utf8'),ctx,{filename});
  }
  return vm.runInContext('simulation',ctx);
}
module.exports=load();
if(require.main===module){
  try{
    const sim=module.exports;
    const [mode='run',file='-',cursor]=process.argv.slice(2);
    const read=f=>JSON.parse(fs.readFileSync(f==='-'?0:f,'utf8'));
    const data=read(file);
    let output;
    if(mode==='run'){
      if(!Array.isArray(data.actions))throw Error('需要 actions 数组');
      output=sim.simulate(data.snapshot,data.actions);
    }else if(['verify','seek','branch'].includes(mode)){
      const result=sim.replay(data,mode==='verify'||cursor===undefined?undefined:Number(cursor));
      if(!result.ok)process.exitCode=1;
      if(mode==='verify'||!result.ok){
        const {ok,eventsMatch,stateMatch,firstMismatch,until}=result;
        output={ok,eventsMatch,stateMatch,firstMismatch,until,events:result.events.length};
      }else output=mode==='seek'?result.snapshot:sim.simulate(result.snapshot,read('-').actions);
    }else throw Error('使用 run、verify、seek 或 branch');
    console.log(JSON.stringify(output));
  }catch(e){console.error(e.message);process.exitCode=1;}
}
