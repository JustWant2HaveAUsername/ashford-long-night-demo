const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
module.exports=function load(globals={}){
  const ctx=vm.createContext(globals);
  for(const name of ['timeline','lore','director-core','game','world','cast','residents','frontier','tents','north',
    'details','routines','travel','dialogue','street','orders','ron','personas','residents-ai','director','simulation']){
    const filename=path.resolve(__dirname,'../dist',name+'.js');
    vm.runInContext(fs.readFileSync(filename,'utf8'),ctx,{filename});
  }
  return ctx;
};
