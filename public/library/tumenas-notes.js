import {bookId, pdf, types, printInkFilter} from './lt-xix.js';

// The digitised volume starts at printed page 2.
function page(first, last=first) {
  const label = first===last ? first : first+'–'+last;
  return `<sup><a href="${pdf}#page=${first-1}" target="_blank" rel="noopener" aria-label="原书第 ${label} 页，打开 PDF 第 ${first-1} 页">〔${label}〕</a></sup>`;
}

function example(no) {
  const t=types[no-1];
  return `<figure><img src="/assets/patterns/lt-op/xix-${no}.webp" loading="lazy" alt="${t.zh}"><figcaption>${no}　${t.zh}<br><i lang="lt">${t.lt}</i></figcaption></figure>`;
}

export function tumenasNotes(id) {
  if(id!==bookId)return '';
  return `<link rel="stylesheet" href="/library/lt-xix.css">
    <section class="ap-detail-section lt-reading" data-ai-section="${bookId}:reading-notes">
      ${printInkFilter}<h2>论文笔记</h2>
      <small>据立陶宛语正文与书末英文摘要整理。方括号内为印页，点击可读原文。</small>
      <p>同一条带翻到背面，底纹成了主纹。换一位织工，眼前的图形又可能换了名字。图梅纳斯把这两个问题分开研究，先比较纹样怎样织成、怎样排列，再追问人们怎样称呼和理解它们。${page(98,99)}${page(112,113)}</p>
      <p>本书由作者 1998 年的民族学博士论文扩写而来。除 1987–1998 年的田野记录和图像外，作者还使用了博物馆藏品、私人收藏、档案和已刊文献。${page(253)}</p>
      <h3>一条带上能数出几种花？</h3>
      <p>先看线。一个点占一根线，常见的小十字高、宽各占三根线。顺着带长、横过带宽或沿斜向延伸这些基本单元，就能组成更复杂的轮廓。${page(70)}${page(256)}</p>
      <p>再看一个循环。作者用大写字母区分图形，用加减号区分花与地。在双面带上，正面的地可以成为背面的花。下列三种排法都只用一个母题，却属于不同的构图。全书共区分出 <strong>26 种构图</strong>。${page(98,99)}</p>
      <dl class="lt-repeat">
        <dt>+A　+A　+A　+A</dt><dd>同向连续排列</dd>
        <dt>+A　+V　+A　+V</dt><dd>同一图形正立、倒置相间</dd>
        <dt>+A　−A　+A　−A</dt><dd>同一图形的花纹与底纹交替</dd>
      </dl>
      <p>颜色也会改变判断。纵向色条能把一个完整的图形分成几块，让人看成几种花。若色条沿带宽横贯，换色处又恰好落在两组纹样之间，颜色就把每组的边界衬了出来。${page(97,98)}${page(257)}</p>
      <h3>读表 XIX：五地的菱形和小蛇</h3>
      <p>作者比较了 444 条织带，按五个民族志区域列出 <strong>37 类纹样</strong>。以菱形（<i lang="lt">rombas</i>）为例，萨莫吉希亚一栏为 16%，苏瓦尔基亚为 2%。小立陶宛一栏里，菱形占 5.6%，小蛇（<i lang="lt">žalčiukas</i>）却占 16%。这些比例描述各地样本中纹样的分布，不能凭一枚菱形判定织带的产地。${page(81,82)}${page(84,85)}</p>
      <div class="lt-reading-figs">${[1,33,6,7].map(example).join('')}</div>
      <small>表 XIX，第 1、33、6、7 类。${page(82)}${page(84)}　<a href="#/asset/WW-PAT-LT-10">对照五地区全部 37 类纹样</a></small>
      <p>比较两条带的疏密时，沿长边量出相邻主纹之间的底纹长度，再与主纹长度相比。作者以 1∶1 表示疏，0.5∶1 表示中等，小于 0.5∶1 表示密。表 XIV 的第 3 例和第 2 例恰好可对照前两种节奏。${page(96)}${page(77)}</p>
      <h3>为什么“小马”（<i lang="lt">žirgelių</i>）会出现两次？</h3>
      <p>表 XIX 第 6 类“带钩屋顶”（<i lang="lt">stogelis su kabliukais</i>）下，括号里列着民间叫法 <i lang="lt">žirgelių</i>。到了第 7 类，同一个词成了类型名。反过来，带伸枝的菱形也有好几个叫法，其中一个是 <i lang="lt">roželė</i>（小玫瑰）。${page(82)}${page(112,113)}</p>
      <p>作者把 381 条称名记录归为 <strong>99 类名称</strong>。他特意提醒，馆藏登记簿上的名字有时来自登记人。地方性的方言词、在不同地点反复记录到的叫法，才更有助于辨认织工沿用的名称。${page(112)}${page(258,259)}</p>
      <h3>从系礼物到解释符号</h3>
      <p>在普列库莱（<span lang="lt">Priekulė</span>）一带，婚礼上送给男女媒人的礼物用小带子扎好，再系到悬挂的婚礼装饰上。在什文托伊（<span lang="lt">Šventoji</span>）附近，丧礼上送给掘墓人、抬棺人等的毛巾和手套也用小带子捆扎。两处记载都说到系礼物，场合和收礼人却不同。${page(126)}</p>
      <p><strong>作者的推测</strong>　从十字纹的名称 <i lang="lt">krikštelis</i> 及其语境出发，图梅纳斯提出它可能象征火或太阳。这是作者对名称的解释，不能据此认定每一位织工赋予十字纹同样的含义。${page(259)}</p>
    </section>`;
}
