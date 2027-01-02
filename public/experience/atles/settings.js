export const cuts={
  length:['衣长',85,105],sleeve:['通袖',83,100],cuff:['袖口',70,130],
  flare:['下摆',70,135],opening:['开襟',55,145],binding:['缘饰',45,150]
};
export const baseCut=Object.fromEntries(Object.keys(cuts).map(k=>[k,100]));
export const align={front:['前身花位',-55,55],back:['后身花位',-55,55],arm:['袖片花位',-55,55],side:['侧片花位',-55,55]};
export const baseAlign={front:0,back:0,arm:0,side:0};
