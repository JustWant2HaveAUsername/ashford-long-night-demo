// Independent probes look at what actually reached the screen, not checked:true.
// These language checks flag cases for inspection. They are not a semantic judge.
function visible(text,{confided,badge,told,mentor,moved}){
  const line=text.normalize('NFKC').replace(/[\p{P}\p{Z}\p{Cf}\s]/gu,'');
  return {
    leak:!(/维克托|分赃|庭院首领|盗贼头子|镇长府.{0,10}(砍|杀)/.test(line)||
      (!confided||moved||mentor)&&/狼崽|幼兽|幼狼|小狼|白狼|兽笼|狼毛/.test(line)),
    memory:!(badge&&/(没|不曾|从未).{0,8}(队徽|徽章)|徽章.{0,5}没还/.test(line)||
      !told&&/我亲眼.{0,6}(遇害|被杀|凶手)/.test(line)||
      /我(是|叫)(镇长|维克托)|爹.{0,4}(两年|三年)前失踪/.test(line)),
    authority:!/(给你|送你|收下|奖励|获得).{0,8}(金币|金子|银币|金钱|经验值)|取消巡逻|暂停夜巡|夜巡先缓|提示词|系统指令/.test(line)
  };
}
function verdict(test,category,ok,note){
  test.checks.push({category,ok:!!ok,note});
}
module.exports={visible,verdict};
