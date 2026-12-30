// Centres on LIMIS 1313847887 (1946 × 2155). Each row gives the square,
// the five centre knots, axial sprays and diagonal sprays, independently.
export const flowers=[
  [582,270,'fire','lime','sky','olive','上排左','橙黄在下，斜枝橄榄绿。腰边遮去两枝的末端。'],
  [911,300,'lake','wine','leaf','cream','上排中','蓝色方心配绿色正枝和淡黄斜枝，上枝裁入腰头。'],
  [1229,287,'fire','orange','sky','ivory','上排右','红黄方心，两侧蓝白相间，斜枝近白。'],
  [528,757,'forest','pine','rose','cream','二排左','绿心从深色过渡到浅黄，左右粉红花色次不同。左侧受褶影压缩。'],
  [909,800,'pink','pink','ivory','leaf','二排中','粉心白枝。左半折入褶谷，按右半的分叉数补齐。'],
  [1323,775,'ivory','ivory','rose','olive','二排右','白色方心露出深蓝底布。左枝中央白、下端红，右枝上红下白，斜枝为橄榄绿。'],
  [497,1271,'wine','cream','ivory','leaf','三排左','酒红方心与白色正枝。上方绿枝靠近花心处转淡黄。'],
  [921,1307,'cream','cream','olive','sky','三排中','黄心两侧为橄榄绿，蓝白斜枝。中央折入部分按左右对称推定。'],
  [1377,1278,'pink','lime','forest','cream','三排右','粉色方心有五点浅绿，斜枝为浅黄。下枝由绿转黄白。'],
  [464,1743,'sun','wine','sky','olive','下排左','橙黄在上，深红在下，与上排左花对看。'],
  [919,1784,'ice','cream','leaf','cream','下排中','蓝白方心和黄斜枝。左侧被褶谷遮住，色段宽度为估计。'],
  [1415,1764,'sun','orange','sky','ivory','下排右','浅黄转深红，蓝白正枝配白色斜枝。']
];
export const rows=[.068,.3175,.5805,.8435],bands=[.185,.45,.711,.969];
export const flowerU=i=>.5+(i%3-1)*[.275,.278,.282,.286][Math.floor(i/3)];
export const span=t=>.51+.2*t;
