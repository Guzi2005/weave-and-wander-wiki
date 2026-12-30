// 用原刊页码定位论证，PDF 页序只用于打开影像。
export const japanesePatternStudies=[
  {
    key:'KAMO-2015',zh:'型纸收藏中的纹样倾向与比较——以吉冈收藏为例',title:'型紙コレクションにみる文様の傾向と比較―吉岡コレクションを例として',
    creator:['加茂瑞穂'],issued:'2015-03',publisher:'立命館大学アート・リサーチセンター',venue:'アート・リサーチ',pages:'15, 51–59',
    doi:'10.34382/00007751',subject:['日本','型纸','吉冈收藏','纹样分类','麻之叶'],fullText:'https://ritsumei.repo.nii.ac.jp/record/7758/files/AR_vol15_kamo.pdf',
    description:'加茂瑞穂以吉冈收藏为例，说明如何分级记录同一件型纸上的多种纹样。第 55 页表 1 将资料件数与分类次数分列，图 6 以麻之叶说明交叉归类。',
    excerpt:{location:'第 3.1 节 · 第 55 页',heading:'抜粋',quote:'文様の分類は、大分類から小分類まで、それぞれ複数の分類を設定することができるようにした。',translation:'纹样分类从大类到小类，每一级都允许设置多个分类。',pdfPage:5},
    locators:[['分类原则 · 第 54 页',4],['麻之叶与表 1 · 第 55 页',5],['藏品组间比较 · 第 56 页',6],['结论 · 第 58 页',8]],links:[['立命馆大学 · 书目','https://ritsumei.repo.nii.ac.jp/records/7758']]
  },
  {
    key:'DOODLE-2026',zh:'伊势型纸连续纹样设计辅助工具 Doodle Tile Tools',title:'Doodle Tile Tools：伊勢型紙の連続模様デザイン支援ツール',
    creator:['赤石美奈','菅原真悟','石川徹也'],issued:'2026-02-20',publisher:'情報処理学会',venue:'インタラクション2026論文集',pages:'1067–1070',conference:true,
    subject:['伊势型纸','小纹','连续纹样','对称','图案生成'],fullText:'https://www.interaction-ipsj.org/proceedings/2026/data/pdf/3B38.pdf',
    description:'怎样在一张型纸上画出可连续接版的花纹？作者让九个画格同步显示同一笔画。笔迹越过边界时，相邻画格接续显示，再按行或列翻转基本图。文中以南部芳松的型纸《扇面に四季の花》说明如何从原件截取单元，另记载中学生的设计实验。',
    locators:[['接边与翻转 · 第 1068 页',2],['原型与截取范围 · 第 1069 页',3],['讨论 · 第 1070 页',4]],
    links:[['学会书目 · 3B38','https://www.interaction-ipsj.org/proceedings/2026/data/bib/3B38.html'],['铃鹿市 · 设计工具','https://adeac.jp/suzukabunkazai/top/05doodle-tile/index.html']]
  },
  {
    key:'CONTOUR-2017',zh:'用轮廓线与欧氏距离生成壁纸群图案',title:'輪郭線とユークリッド距離を用いた文様群画像の生成',
    creator:['平岡透','安高尚毅'],issued:'2017-09',publisher:'産業応用工学会',venue:'産業応用工学会論文誌',pages:'5(2), 75–79',
    doi:'10.12792/jjiiae.5.2.75',subject:['几何纹样','连续纹样','图案生成','轮廓线'],
    fullText:'https://www.jstage.jst.go.jp/article/jjiiae/5/2/5_75/_pdf/-char/ja',
    description:'将一个格子内的几何图形铺成连续纹，关键在于边界能与相邻格衔接。作者利用轮廓线和距离反复计算，在相同格距下比较不同迭代次数产生的灰度图形，再把三次结果分配给红、绿、蓝通道。该方法可用于试验接缝和重复规律，不能用来判定历史衣料的配色。',
    locators:[['方法 · 第 76 页',2],['生成示例 · 第 78 页',4],['结论 · 第 79 页',5]]
  },
  {
    key:'KOSODE-DB-2020',zh:'小袖屏风数据库的构建与叙事展示',title:'小袖屛風に関するデータベースシステムの構築とストーリーに沿った情報提示',
    creator:['萩生田明徳','大門利都子','田中友章','富井尚志'],issued:'2020-03-31',publisher:'国立歴史民俗博物館',venue:'国立歴史民俗博物館研究報告',pages:'220, 137–167',
    doi:'10.15024/0000002562',subject:['小袖','屏风','纹样','图像标注','数据库'],fullText:'https://rekihaku.repo.nii.ac.jp/record/2562/files/kenkyuhokoku_220_07.pdf',
    description:'一扇屏风上可以贴有多件小袖残片，同一件小袖也会出现在多种著录里。作者以独立的实体关联各来源，既能按纹样与技法组合检索，也能在影像中高亮纹样。附录列出图像尺寸、标注者与多边形顶点，便于回查标注范围。',
    locators:[['来源整合 · 第 143 页',7],['浏览界面 · 第 150 页',14],['区域标注 · 第 166 页',30]]
  },
  {
    key:'YUKATA-2002',zh:'浴衣纹样研究',title:'浴衣の文様に関する研究',
    creator:['寺田恭子','内山道子','知野恵子','渡邉芳道'],issued:'2002',publisher:'東京家政大学博物館',venue:'東京家政大学博物館紀要',pages:'7, 57–69',
    subject:['浴衣','和服','纹样分类','复合纹样'],fullText:'https://tokyo-kasei.repo.nii.ac.jp/record/10240/files/2011_h_0057.pdf',
    description:'作者先区分单独纹和复合纹，再按植物、动物、生活器物、自然景观与天文、几何、歌舞伎及其他七类整理浴衣纹样。论文进一步比较不同穿着群体所用纹样，并细分样本较多的女式单独纹。',
    locators:[['分类方法 · 第 58 页',2],['分类结果 · 第 65 页',9]]
  },
  {
    key:'KOSODE-CHO-2013',zh:'江户时代的蝶纹表现——以小袖纹样雏形本为中心',title:'江戸時代における蝶の文様表現 : 『小袖模様雛形本』を中心に',
    creator:['清水久美子','廣瀬永莉'],issued:'2013-02-20',publisher:'同志社女子大学',venue:'同志社女子大学生活科学',pages:'46, 46–57',doi:'10.15020/00000547',
    subject:['日本','江户时代','小袖','蝶纹','雏形本'],fullText:'https://dwcla.repo.nii.ac.jp/record/554/files/AA11325308-20130220-46.pdf',
    description:'作者逐册比对寛文至寛政年间出版的 31 册小袖雏形本，统计蝶纹出现的次数与比例，分辨蝶的姿态，再考察眼、触角和翅上纹饰。图样与其他题材的组合还可能指涉季节或文学典故。统计范围限于所选雏形本。',
    locators:[['研究结论 · 第 56 页',11]]
  },
  {
    key:'KOSODE-STYLE-2009',zh:'日本近世初期小袖设计形式的演变',title:'近世初期における小袖意匠形式の変遷',creator:['末久真理子'],issued:'2009',
    publisher:'日本デザイン学会',venue:'日本デザイン学会 第56回研究発表大会概要集',pages:'E24',doi:'10.11247/jssd.56.0.E24.0',conference:true,
    subject:['小袖','服装史','构图','绘画史料'],fullText:'https://www.jstage.jst.go.jp/article/jssd/56/0/56_0_E24/_pdf/-char/ja',version:'会议摘要 PDF · 2 页',
    description:'末久真理子并看小袖实物与画中衣装，讨论室町末期至江户初期的设计形式如何衔接。第二页将绘画细节与整件小袖并置，可对照纹样在肩、腰、下摆等部位的安排。',
    locators:[['实物与绘画对照 · 图 1–4',2]]
  },
  {
    key:'MONYO-LAYERS-2003',zh:'纹样分类中的认知结构与图像特征',title:'文様に対する認知構造と画像特徴の対応による文様分類 : 文様デザインにおける認知特性の抽出と活用(4)',
    creator:['佐藤弘喜','遠藤善道','原田昭'],issued:'2003-05-31',publisher:'日本デザイン学会',venue:'デザイン学研究',pages:'50(1), 49–54',doi:'10.11247/jssdj.50.49',
    subject:['纹样分类','图像检索','视觉认知'],fullText:'https://www.jstage.jst.go.jp/article/jssdj/50/1/50_KJ00000848341/_pdf/-char/ja',
    description:'作者以五个认知层次整理观看纹样时形成的印象，并从图像分析中选出 29 组候选特征，比较实验评价与多种特征组合之间的关系。研究关注人们如何感知和检索纹样，文化归属仍需另查实物和文献。'
  },
  {
    key:'WAGARA-2022',zh:'从词语联想到和柄与配色的自动合成',title:'単語から想起される2つの和柄と色彩印象の合成によるデザイン自動生成方式',
    creator:['石井雄大','池上藍羽','岡田龍太郎','川越仁恵','中西崇文'],issued:'2022',publisher:'DEIM 2022',venue:'第14回データ工学と情報マネジメントに関するフォーラム',pages:'C33-4',conference:true,
    subject:['和柄','配色','图案生成'],fullText:'https://proceedings-of-deim.github.io/DEIM2022/papers/C33-4.pdf',
    description:'系统用两个词分别选择纹样，以印象词决定颜色，再将结果合成。实验举出从「波」联想到青海波、从「圆」联想到七宝的例子。生成结果反映词义联想，不能据此推定传统衣料的用色。',
    locators:[['选纹与选色 · 3.4–3.5 节',5]]
  },
  {
    key:'SPLENDOR-2022',zh:'用 L 系统描绘日本工艺纹样',title:'An L-system Approach for Depicting the Patterns of Japanese Crafts: A 3D Animated Short, “Splendor”',
    creator:['Joe Takayama'],language:'en',issued:'2022',publisher:'Asia Digital Art and Design Association',venue:'International Journal of Asia Digital Art and Design',pages:'26(4), 75–84',doi:'10.20668/adada.26.4_75',
    subject:['组子','切子','L 系统','程序生成'],fullText:'https://www.jstage.jst.go.jp/article/adada/26/4/26_75/_pdf/-char/en',
    description:'作者把组子木格与切子玻璃的几何构成写成可迭代的规则，以动画呈现纹样逐步生长的过程。两种材料的例子可以对照规则如何控制图形展开的顺序。'
  },
  {
    key:'IMAZU-1976',zh:'染织品的色彩调和——四天王寺舞乐服装的配色',title:'染織物のカラーハーモニーに関する研究 ―四天王寺舞楽衣装の配色について―',
    creator:['今津玲子'],issued:'1976-10-25',publisher:'日本繊維製品消費科学会',venue:'繊維製品消費科学',pages:'17(10), 375–379',doi:'10.11419/senshoshi1960.17.375',
    subject:['民族色','日本','舞乐','染织','孟塞尔'],fullText:'https://www.jstage.jst.go.jp/article/senshoshi1960/17/10/17_10_375/_pdf/-char/ja',
    description:'今津玲子考察四天王寺舞乐《纳曾利》的裲裆、袴与银带，以目视比色并用修正孟塞尔体系记色。作者区分地色、图案色和局部高彩度的点缀，再讨论色相、明度与彩度的配合。'
  },
  {
    key:'MIKAMI-2022',zh:'吉屋信子《花物语》——少女的精神制服',title:'吉屋信子『花物語』―＜少女＞の精神的制服',creator:['三神和子'],issued:'2022-02',
    publisher:'日本女子大学総合研究所',venue:'日本女子大学総合研究所紀要',pages:'24, 23–32',subject:['日本','女学生','大正','矢羽纹','矢絣','袴'],
    fullText:'https://mcm-www.jwu.ac.jp/~sogoken/publication/kiyo/jwu_sogoken_kiyo_24.pdf#page=26',version:'原刊 PDF · 定位第 23 页',
    description:'本文是研究报告《日本女子大学・附属校の服装規範の変遷》的第四节。三神和子从女学生衣着谈到少女读者共享的文学经验。开篇概括明治后期到大正后期的穿着变化，未统计各校采用矢絣的人数或比例。',
    excerpt:{location:'研究报告第四节 · 第 23 页',heading:'抜粋',quote:'明治後期から大正後期にかけては、矢絣の着物に袴姿',translation:'从明治后期到大正后期，女学生穿矢絣和服配袴。',pdfPage:26},
    links:[['岩手县立博物馆《女学生装束》','https://www2.pref.iwate.jp/~hp0910/kenpaku/pdf/k6_13.pdf'],['国立公文书馆亚洲历史资料中心','https://www.jacar.go.jp/exhibition/glossary/tochikiko-henten/qa/qa02.html']]
  }
].map(({locators=[],links=[],...paper})=>({
  language:'ja',...paper,
  links:[...locators.map(([name,page])=>[name,paper.fullText.split('#')[0]+'#page='+page]),...links]
}));
