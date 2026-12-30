import {calendarMotif,motifPath} from './calendar-motifs.js';
// Bespoke thin-black-line flat-filled SVG flavor illustrations (editorial pop calendar aesthetic).
// Zero gradients, crisp #1d2226 strokes, pure flat spot fills.

const INK = '#1d2226';
const wrap = (inner, vb = '0 0 120 88') =>
  `<svg class="wc-art-svg" viewBox="${vb}" fill="none" stroke="${INK}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

const ARTS = {
  // ── 传统节日 ───────────────────────────────────────────────────────────────
  laba: // 腊八粥碗 + 红枣莲子 + 热气
    `<path d="M40 24q-3-6 2-11M58 22q-3-7 2-12M76 24q-3-6 2-11" stroke-width="1.6"/>
     <ellipse cx="60" cy="40" rx="34" ry="11" fill="#f9f2df"/>
     <path d="M26 40c1 24 14 34 34 34s33-10 34-34Z" fill="#d9594c"/>
     <path d="M46 74h28l3 6H43Z" fill="#f3c93e"/>
     <path d="M32 54h56" stroke="#f8e7b5" stroke-width="2.2"/>
     <ellipse cx="48" cy="39" rx="5.5" ry="3.2" fill="#c94038"/>
     <ellipse cx="64" cy="41" rx="5" ry="3" fill="#e9a94b"/>
     <circle cx="75" cy="38" r="3" fill="#70a367"/>
     <circle cx="57" cy="36" r="2.6" fill="#fff7e2"/>
     <path d="M77 37l17-16 4 4-15 15" fill="#f2d388"/>`,

  xiaonian: // 灶糖瓜 + 红剪纸窗花
    `<rect x="18" y="18" width="38" height="38" rx="3" fill="#fff7e6"/>
     <path d="M37 22l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="#e25245"/>
     <circle cx="37" cy="36" r="4" fill="#f8d25a"/>
     <ellipse cx="82" cy="58" rx="22" ry="16" fill="#fff4d6"/>
     <path d="M68 46c4 10 4 18 0 24M77 43c2 11 2 20 0 29M87 43c-2 11-2 20 0 29M96 46c-4 10-4 18 0 24"/>
     <path d="M61 62c10 7 32 7 42 0" fill="#f3b652"/>
     <circle cx="96" cy="24" r="7" fill="#f6d148"/>
     <path d="M96 13v3M96 32v3M85 24h3M104 24h3"/>`,

  chuxi: // 大红灯笼 + 团圆饺子 + 金穗
    `<path d="M60 6v10"/>
     <rect x="49" y="15" width="22" height="6" rx="2" fill="#f3c93e"/>
     <ellipse cx="60" cy="42" rx="26" ry="22" fill="#e34d42"/>
     <path d="M46 21c-7 12-7 30 0 42M74 21c7 12 7 30 0 42M60 20v44"/>
     <rect x="49" y="62" width="22" height="6" rx="2" fill="#f3c93e"/>
     <path d="M55 68v13M60 68v15M65 68v13" stroke="#e34d42" stroke-width="2"/>
     <path d="M12 67c0-11 10-17 18-17s18 6 18 17Z" fill="#fff7e2"/>
     <path d="M12 67q9-4 18 0t18 0"/>
     <path d="M18 52l4 4M25 50l2 5M33 50l-2 5M40 52l-4 4"/>
     <circle cx="98" cy="30" r="4" fill="#f7d54e"/>
     <path d="M98 20v3M98 37v3M88 30h3M105 30h3"/>`,

  spring: // 2026 丙午春节：红灯笼 + 中国结 + 骏马剪影 + 烟花
    `<circle cx="23" cy="24" r="3" fill="#f9f2dc"/>
     <path d="M23 13v5M23 30v5M12 24h5M29 24h5M16 17l3 3M27 28l3 3M30 17l-3 3M19 28l-3 3"/>
     <path d="M44 26c6-9 17-12 24-7l7-5 2 8c5 4 7 11 4 19l5 22h-9l-3-14-14 1-3 13h-9l2-18c-8-2-12-8-10-15 1-3 2-3 4-4Z" fill="#d9463e"/>
     <path d="M39 39c-9 2-12 9-9 17 5-2 9-6 10-12" fill="#f3c93e"/>
     <path d="M53 34c4 3 11 3 16-1l-2 10H51Z" fill="#f3c93e"/>
     <circle cx="67" cy="23" r="1.8" fill="#1d2226"/>
     <path d="M95 10v9"/>
     <rect x="88" y="19" width="14" height="5" rx="1.5" fill="#f3c93e"/>
     <ellipse cx="95" cy="39" rx="14" ry="16" fill="#e54d42"/>
     <path d="M95 23v32M87 25c-3 9-3 19 0 28M103 25c3 9 3 19 0 28"/>
     <rect x="88" y="54" width="14" height="5" rx="1.5" fill="#f3c93e"/>
     <path d="M95 59v14"/>`,

  lantern: // 宫灯花灯 + 汤圆碗
    `<path d="M42 8v10"/>
     <path d="M26 22l16-6 16 6-4 30-12 6-12-6Z" fill="#f45d4c"/>
     <path d="M33 20v35M51 20v35" stroke="#f7d768" stroke-width="1.6"/>
     <path d="M34 55l8 5 8-5" fill="#f3c93e"/>
     <path d="M42 60v16"/>
     <path d="M62 56h44c-2 15-10 22-22 22s-20-7-22-22Z" fill="#5da9b8"/>
     <circle cx="74" cy="52" r="7" fill="#fff8ea"/>
     <circle cx="86" cy="50" r="7.5" fill="#f8d288"/>
     <circle cx="96" cy="53" r="6.5" fill="#f2b8cf"/>
     <path d="M62 56h44"/>`,

  longtaitou: // 祥云青龙昂首
    `<path d="M18 66c0-7 7-11 13-9 3-8 14-10 20-4 6-4 14 0 14 7 6 0 10 4 10 9H18Z" fill="#fff7e6"/>
     <path d="M52 54c-4-16 4-30 18-32 10-1 20 5 24 14l10-3-4 11c3 6-2 13-11 13H69" fill="#4aa793"/>
     <path d="M68 22l-4-12 10 6M78 23l5-12 3 11" fill="#f3c93e"/>
     <circle cx="80" cy="35" r="3" fill="#f8e16c"/>
     <path d="M90 42q8-3 14 2M88 47q9 2 14 7"/>
     <path d="M56 38l-8-4M54 45l-9-1" stroke-width="1.6"/>`,

  hanshi: // 青团 + 垂柳枝
    `<path d="M16 14c18 8 32 20 40 42M30 10c14 10 24 22 30 36" stroke="#3e7f54"/>
     <ellipse cx="26" cy="24" rx="7" ry="3" transform="rotate(28 26 24)" fill="#78bf73"/>
     <ellipse cx="42" cy="32" rx="7" ry="3" transform="rotate(38 42 32)" fill="#78bf73"/>
     <ellipse cx="48" cy="19" rx="7" ry="3" transform="rotate(32 48 19)" fill="#78bf73"/>
     <ellipse cx="64" cy="69" rx="34" ry="10" fill="#fff6e2"/>
     <ellipse cx="52" cy="60" rx="16" ry="12" fill="#5da663"/>
     <ellipse cx="76" cy="59" rx="16" ry="12" fill="#77bd76"/>
     <path d="M44 55q6-4 12 0M69 54q6-4 12 0" stroke="#dff3d4" stroke-width="1.6"/>`,

  qingming: // 燕子风筝 + 春雨垂柳
    `<path d="M24 18l4 10M38 14l4 10M92 16l4 10" stroke="#3b7b96" stroke-width="1.6"/>
     <path d="M62 20l26 16-24 26-26-16Z" fill="#f3c93e"/>
     <path d="M62 20l26 16-25 10Z" fill="#e97565"/>
     <path d="M62 20l-24 26 25 0Z" fill="#69b8c9"/>
     <path d="M62 20l2 42M38 46l50-10"/>
     <path d="M64 62q-10 8-4 16t-10 8"/>
     <path d="M16 64q12-12 24 0" fill="#7ac278"/>`,

  shangsi: // 曲水流觞 + 桃花枝
    `<path d="M10 64q24-12 48 0t52 0v18H10Z" fill="#6cc0d2"/>
     <path d="M16 74q16-6 32 0t32 0t26 0" stroke="#fff9eb" stroke-width="1.6"/>
     <ellipse cx="62" cy="56" rx="19" ry="9" fill="#d94e43"/>
     <ellipse cx="62" cy="55" rx="12" ry="5" fill="#f6d268"/>
     <path d="M41 53c-4 1-4 5 0 6M83 53c4 1 4 5 0 6" fill="#d94e43"/>
     <path d="M14 26q28-10 56-4" stroke="#6d4c3d" stroke-width="2.2"/>
     <circle cx="32" cy="22" r="7" fill="#f497b6"/>
     <circle cx="32" cy="22" r="2.2" fill="#f6d55c"/>
     <circle cx="58" cy="20" r="8" fill="#f7b2ca"/>
     <circle cx="58" cy="20" r="2.4" fill="#f6d55c"/>
     <circle cx="88" cy="28" r="6" fill="#f497b6"/>`,

  dragonboat: // 三角粽子 + 龙舟桨 + 五彩绳
    `<path d="M18 68q20-8 42 0t44 0" stroke="#3b889c" stroke-width="2"/>
     <path d="M60 16L90 64H30Z" fill="#5da865"/>
     <path d="M60 16L74 64H46Z" fill="#7ec47e"/>
     <path d="M41 44h38M47 34h26" stroke="#f3c93e" stroke-width="2.2"/>
     <path d="M22 24l18 32M16 20l11 4-5 10-8-4Z" fill="#e66a58"/>
     <circle cx="94" cy="28" r="9" fill="#f3c93e"/>
     <path d="M94 37v15M89 37l-4 12M99 37l4 12" stroke="#d94e43" stroke-width="1.8"/>`,

  qixi: // 银河星月 + 喜鹊 + 巧果
    `<path d="M12 68q48-34 96 0" fill="none" stroke="#f6d860" stroke-width="4"/>
     <path d="M12 68q48-34 96 0" fill="none" stroke="#1d2226" stroke-width="1.5"/>
     <path d="M36 22a14 14 0 1 0 16 18 11 11 0 1 1-16-18Z" fill="#f7d659"/>
     <path d="M74 28c6-7 15-7 21-2l8-4-4 9c-4 6-12 9-20 8l-9 7 4-11Z" fill="#2f3f52"/>
     <path d="M79 31c4-2 8-1 11 2-3 3-7 4-11 2Z" fill="#fff8ea"/>
     <circle cx="62" cy="18" r="3" fill="#fff5cc"/>
     <circle cx="96" cy="17" r="2.5" fill="#f497b6"/>
     <circle cx="22" cy="44" r="2.5" fill="#fff5cc"/>`,

  zhongyuan: // 莲花河灯 + 夜水波纹
    `<path d="M10 64q24-6 48 0t52 0v18H10Z" fill="#4f7ba3"/>
     <path d="M20 73q20-4 40 0t40 0" stroke="#d9ecff" stroke-width="1.5"/>
     <path d="M34 56c3-14 13-22 26-26 13 4 23 12 26 26Z" fill="#f39ab6"/>
     <path d="M44 56c2-15 8-24 16-30 8 6 14 15 16 30Z" fill="#f9c2d4"/>
     <path d="M26 58c8-6 18-7 34-7s26 1 34 7c-10 6-22 8-34 8s-24-2-34-8Z" fill="#69b374"/>
     <path d="M60 16c4 5 4 10 0 14-4-4-4-9 0-14Z" fill="#f7d54e"/>`,

  midautumn: // 金满月 + 玉兔 + 桂花月饼
    `<circle cx="44" cy="40" r="25" fill="#f8d452"/>
     <path d="M36 52c0-9 6-14 12-13 5 1 9 6 9 13Z" fill="#fff9eb"/>
     <path d="M41 39l-3-14 6 2 2 12M48 39l3-13 5 3-3 11" fill="#fff9eb"/>
     <circle cx="48" cy="44" r="1.4" fill="#d94e43"/>
     <circle cx="88" cy="56" r="18" fill="#df9b49"/>
     <circle cx="88" cy="56" r="12" fill="#f2ba66"/>
     <path d="M80 56h16M88 48v16"/>
     <circle cx="82" cy="22" r="3.5" fill="#f7d54e"/>
     <circle cx="91" cy="27" r="3.5" fill="#f7d54e"/>
     <circle cx="98" cy="20" r="3.5" fill="#f7d54e"/>`,

  chongyang: // 登高山峰 + 金菊 + 茱萸
    `<path d="M12 76L44 26l22 32 16-20 26 38Z" fill="#6ba676"/>
     <path d="M44 26l9 14-9 4-9-4Z" fill="#fff7e2"/>
     <circle cx="82" cy="54" r="15" fill="#f3c93e"/>
     <path d="M82 39v30M67 54h30M71 43l22 22M93 43L71 65" stroke-width="1.5"/>
     <circle cx="82" cy="54" r="5" fill="#e5784d"/>
     <circle cx="24" cy="28" r="4.5" fill="#d94e43"/>
     <circle cx="33" cy="23" r="4.5" fill="#d94e43"/>
     <circle cx="29" cy="34" r="4.5" fill="#d94e43"/>`,

  hanyi: // 秋枫叶 + 叠冬衣
    `<path d="M32 22l14-6 14 6 14 14-10 10-8-6v34H36V40l-8 6-10-10Z" fill="#5e87a6"/>
     <path d="M46 16l6 10h-12Z" fill="#f7e9cf"/>
     <path d="M46 26v48M42 36h8M42 48h8M42 60h8"/>
     <path d="M90 22l5 12 12-4-7 11 9 8-13 1 1 11-9-8-9 8 1-11-13-1 9-8-7-11 12 4Z" fill="#e0664b"/>`,

  dongzhi: // 热饺子 + 梅花枝
    `<path d="M14 28q32-12 66-2" stroke="#5b3d35" stroke-width="2.2"/>
     <circle cx="30" cy="23" r="7" fill="#e65c66"/>
     <circle cx="30" cy="23" r="2.2" fill="#f6d55c"/>
     <circle cx="56" cy="21" r="8" fill="#f0828b"/>
     <circle cx="56" cy="21" r="2.4" fill="#f6d55c"/>
     <ellipse cx="64" cy="68" rx="36" ry="11" fill="#5b8db5"/>
     <path d="M36 62c0-11 11-18 20-18s20 7 20 18Z" fill="#fff7e2"/>
     <path d="M56 66c0-11 11-18 20-18s20 7 20 18Z" fill="#fff2cf"/>
     <path d="M42 47l3 5M50 45l1 5M62 45l-1 5M76 50l1 5"/>`,

  // ── 二十四节气（其余 22 项） ────────────────────────────────────────────────
  xiaohan: // 雪人 + 冰晶
    `<circle cx="52" cy="62" r="18" fill="#fffdf7"/>
     <circle cx="52" cy="36" r="13" fill="#fffdf7"/>
     <path d="M40 46h24v6H40Z" fill="#e25245"/>
     <path d="M58 50l6 13h-7l-4-11Z" fill="#e25245"/>
     <circle cx="48" cy="34" r="1.6" fill="#1d2226"/>
     <circle cx="56" cy="34" r="1.6" fill="#1d2226"/>
     <path d="M52 37l7 2-7 2Z" fill="#f2994a"/>
     <path d="M88 22v22M77 33h22M80 25l16 16M96 25L80 41" stroke="#fffdf7" stroke-width="2.2"/>
     <path d="M88 22v22M77 33h22M80 25l16 16M96 25L80 41" stroke-width="1.4"/>`,

  dahan: // 雪覆青松 + 冰棱
    `<path d="M16 12h88l-8 14-8-10-10 16-10-12-10 15-10-12-10 14-10-10-12 10Z" fill="#e8f6ff"/>
     <path d="M60 28L38 56h12L34 74h52L70 56h12Z" fill="#468b6b"/>
     <rect x="55" y="74" width="10" height="9" fill="#8b5d42"/>
     <path d="M60 28l-10 12h20Z" fill="#fffdf7"/>`,

  lichun: // 破土嫩芽 + 飞燕
    `<path d="M14 74q46-12 92 0v10H14Z" fill="#c98e5b"/>
     <path d="M60 72V40"/>
     <path d="M60 52c-16-2-24-12-22-22 12-1 22 7 22 22Z" fill="#77c36b"/>
     <path d="M60 44c16-3 24-13 22-22-12-1-22 7-22 22Z" fill="#9cd873"/>
     <path d="M22 24q10-8 18 0q8-8 18 0l-12 5-6 8-6-8Z" fill="#2e4053"/>`,

  yushui: // 蓬松云朵 + 春雨滴 + 绿苗
    `<path d="M28 42c-8 0-13-6-13-13s6-13 14-12c4-8 15-12 24-8 6-5 17-3 21 5 8 0 14 6 14 14s-6 14-14 14Z" fill="#fffdf7"/>
     <path d="M36 52c4 6 4 11 0 11s-4-5 0-11ZM56 54c4 6 4 11 0 11s-4-5 0-11ZM76 52c4 6 4 11 0 11s-4-5 0-11Z" fill="#52a9c4"/>
     <path d="M46 76c2-8 10-12 14-4 4-8 12-4 14 4Z" fill="#72bc6a"/>`,

  jingzhe: // 金色春雷 + 萌动瓢虫
    `<path d="M48 12L30 44h16l-8 30 30-38H52l12-24Z" fill="#f7d24b"/>
     <circle cx="82" cy="58" r="16" fill="#e35347"/>
     <path d="M82 42v32M70 46c8 4 16 4 24 0" />
     <circle cx="82" cy="40" r="6" fill="#2c353d"/>
     <circle cx="75" cy="56" r="2.6" fill="#1d2226"/>
     <circle cx="89" cy="56" r="2.6" fill="#1d2226"/>
     <circle cx="76" cy="66" r="2.4" fill="#1d2226"/>
     <circle cx="88" cy="66" r="2.4" fill="#1d2226"/>`,

  chunfen: // 春分竖蛋 + 昼夜平分日
    `<circle cx="34" cy="44" r="20" fill="#f6c744"/>
     <path d="M34 24a20 20 0 0 1 0 40Z" fill="#4f6d9a"/>
     <path d="M34 24v40"/>
     <path d="M82 20c13 0 21 20 21 34 0 13-9 20-21 20s-21-7-21-20c0-14 8-34 21-34Z" fill="#fff5df"/>
     <path d="M62 56h40" stroke="#e97c69" stroke-width="2.4"/>
     <circle cx="75" cy="44" r="2.5" fill="#79bc74"/>
     <circle cx="89" cy="44" r="2.5" fill="#69b6c7"/>`,

  guyu: // 采茶芽 + 瓷杯
    `<path d="M26 24c4 6 4 10 0 10s-4-4 0-10ZM92 22c4 6 4 10 0 10s-4-4 0-10Z" fill="#52a9c4"/>
     <path d="M34 44h48c0 20-8 30-24 30S34 64 34 44Z" fill="#fff8ea"/>
     <path d="M82 49c10 0 12 13 0 16" fill="none" stroke-width="2.4"/>
     <path d="M58 44V24M58 34c-12-2-16-10-14-16 8 0 14 6 14 16ZM58 30c12-2 16-10 14-16-8 0-14 6-14 16Z" fill="#6bb868"/>`,

  lixia: // 红樱桃 + 团扇
    `<circle cx="78" cy="44" r="22" fill="#f8e3a8"/>
     <path d="M78 66v14M66 36q12-8 24 0M64 46q14-8 28 0" stroke="#4f8b6d"/>
     <path d="M34 54c4-18 10-28 18-32 2 10 2 22 0 34"/>
     <circle cx="32" cy="60" r="12" fill="#e24b47"/>
     <circle cx="52" cy="63" r="12" fill="#d43f48"/>
     <circle cx="28" cy="56" r="2.5" fill="#fff7e6" stroke="none"/>
     <circle cx="48" cy="59" r="2.5" fill="#fff7e6" stroke="none"/>`,

  xiaoman: // 青麦穗 + 白蚕茧
    `<path d="M40 78V20" stroke-width="2"/>
     <ellipse cx="32" cy="30" rx="6" ry="3.5" transform="rotate(-35 32 30)" fill="#89c96c"/>
     <ellipse cx="48" cy="30" rx="6" ry="3.5" transform="rotate(35 48 30)" fill="#89c96c"/>
     <ellipse cx="32" cy="42" rx="6" ry="3.5" transform="rotate(-35 32 42)" fill="#a8d876"/>
     <ellipse cx="48" cy="42" rx="6" ry="3.5" transform="rotate(35 48 42)" fill="#a8d876"/>
     <ellipse cx="32" cy="54" rx="6" ry="3.5" transform="rotate(-35 32 54)" fill="#89c96c"/>
     <ellipse cx="48" cy="54" rx="6" ry="3.5" transform="rotate(35 48 54)" fill="#89c96c"/>
     <ellipse cx="82" cy="52" rx="18" ry="12" fill="#fffdf6"/>
     <ellipse cx="88" cy="66" rx="14" ry="9" fill="#f7eed9"/>`,

  mangzhong: // 金黄麦束 + 镰刀
    `<path d="M36 76L44 20M44 76L54 18M52 76L64 22" stroke="#b57d26" stroke-width="2"/>
     <ellipse cx="44" cy="24" rx="6" ry="10" fill="#f5c644"/>
     <ellipse cx="56" cy="22" rx="6" ry="10" fill="#f8d85c"/>
     <ellipse cx="64" cy="28" rx="6" ry="10" fill="#f5c644"/>
     <rect x="34" y="54" width="24" height="7" rx="2" fill="#e25a48"/>
     <path d="M74 28c16-4 28 8 24 24-4 14-14 14-18 10 9-4 12-18 0-24Z" fill="#d2dbe0"/>
     <path d="M78 58l-8 18 6 3 8-18Z" fill="#a86d46"/>`,

  xiazhi: // 冰西瓜 + 灿烂太阳
    `<circle cx="88" cy="26" r="13" fill="#f7cf45"/>
     <path d="M88 7v4M88 41v4M69 26h4M103 26h4M74 12l3 3M99 37l3 3M102 12l-3 3M77 37l-3 3"/>
     <path d="M16 42a38 38 0 0 0 74 10Z" fill="#4aa062"/>
     <path d="M21 43a33 33 0 0 0 64 9Z" fill="#fff7e2"/>
     <path d="M25 44a29 29 0 0 0 56 8Z" fill="#ea5952"/>
     <circle cx="44" cy="55" r="2" fill="#1d2226"/>
     <circle cx="56" cy="60" r="2" fill="#1d2226"/>
     <circle cx="66" cy="54" r="2" fill="#1d2226"/>`,

  xiaoshu: // 盛夏粉荷 + 露珠荷叶
    `<ellipse cx="60" cy="66" rx="40" ry="13" fill="#5fb06d"/>
     <path d="M60 66l-36-4M60 66l36-4M60 66V53"/>
     <path d="M36 56c4-18 14-26 24-34 10 8 20 16 24 34Z" fill="#f28cb0"/>
     <path d="M46 56c3-16 8-26 14-34 6 8 11 18 14 34Z" fill="#fac0d4"/>
     <circle cx="34" cy="65" r="3.5" fill="#d9f4ff"/>`,

  dashu: // 绿荫鸣蝉 + 萤火点点
    `<ellipse cx="56" cy="48" rx="14" ry="22" fill="#5f8b5e"/>
     <path d="M42 40c-14 4-20 18-14 30 10-4 18-12 22-22Z" fill="#d2ece3"/>
     <path d="M70 40c14 4 20 18 14 30-10-4-18-12-22-22Z" fill="#d2ece3"/>
     <circle cx="48" cy="30" r="3.5" fill="#e5624f"/>
     <circle cx="64" cy="30" r="3.5" fill="#e5624f"/>
     <circle cx="24" cy="22" r="4.5" fill="#f7dc52"/>
     <circle cx="96" cy="24" r="5" fill="#f7dc52"/>
     <circle cx="92" cy="68" r="3.5" fill="#f7dc52"/>`,

  liqiu: // 梧桐秋叶 + 晒秋辣椒
    `<path d="M58 14l10 18 18-6-10 18 12 10-20 4-10 14-10-14-20-4 12-10-10-18 18 6Z" fill="#e69e47"/>
     <path d="M58 26v52M58 46l16-8M58 46l-16-8"/>
     <path d="M96 24c4 10 2 22-6 30-4-8-2-18 6-30Z" fill="#df4b42"/>
     <circle cx="24" cy="24" r="6" fill="#f6cf4c"/>`,

  chushu: // 开口石榴 + 秋云
    `<path d="M16 32c0-6 6-10 12-9 3-6 12-7 17-2 5-3 12 1 11 7 5 1 8 5 7 9H16Z" fill="#fff7e6"/>
     <circle cx="72" cy="52" r="22" fill="#e35a4b"/>
     <path d="M64 30l4-9 4 6 4-6 4 9Z" fill="#e35a4b"/>
     <path d="M70 42c12 2 18 12 14 22-10 4-18-2-20-12Z" fill="#f8d878"/>
     <circle cx="73" cy="51" r="2.5" fill="#c7323b"/>
     <circle cx="79" cy="55" r="2.5" fill="#c7323b"/>
     <circle cx="72" cy="58" r="2.5" fill="#c7323b"/>`,

  bailu: // 草叶晶莹白露 + 飞雁
    `<path d="M22 76C32 48 56 32 94 26 70 44 50 62 36 78Z" fill="#6ab578"/>
     <path d="M62 18c9 14 9 24 0 24s-9-10 0-24Z" fill="#e8f9ff"/>
     <circle cx="59" cy="31" r="2.2" fill="#ffffff" stroke="none"/>
     <path d="M20 26q8-7 16 0q8-7 16 0" stroke="#364b5c" stroke-width="2"/>`,

  qiufen: // 丹桂金花 + 昼夜圆盘
    `<circle cx="38" cy="46" r="20" fill="#f5c644"/>
     <path d="M38 26a20 20 0 0 1 0 40Z" fill="#3f5d7a"/>
     <path d="M38 26v40"/>
     <path d="M64 70q14-24 38-36" stroke="#5d4235" stroke-width="2.2"/>
     <circle cx="78" cy="40" r="6" fill="#f7cc48"/>
     <circle cx="90" cy="48" r="6" fill="#f5a642"/>
     <circle cx="94" cy="34" r="6" fill="#f7cc48"/>
     <circle cx="72" cy="54" r="5" fill="#f5a642"/>`,

  hanlu: // 红枫 + 秋菊
    `<circle cx="40" cy="50" r="18" fill="#f7ce4b"/>
     <path d="M40 32v36M22 50h36M27 37l26 26M53 37L27 63" stroke-width="1.5"/>
     <circle cx="40" cy="50" r="6" fill="#e56f49"/>
     <path d="M84 22l7 13 13-4-8 12 9 9-14 1 1 12-8-8-8 8 1-12-14-1 9-9-8-12 13 4Z" fill="#d94e43"/>
     <path d="M84 56v20"/>`,

  shuangjiang: // 枝头红柿 + 白霜叶
    `<path d="M14 26q46-8 92 4" stroke="#5c4033" stroke-width="2.2"/>
     <ellipse cx="44" cy="54" rx="20" ry="17" fill="#ed6a3e"/>
     <path d="M34 38l10-6 10 6-4 5H38Z" fill="#5e9c63"/>
     <ellipse cx="82" cy="58" rx="18" ry="15" fill="#f28444"/>
     <path d="M73 44l9-5 9 5-4 4H77Z" fill="#5e9c63"/>
     <circle cx="24" cy="44" r="3" fill="#e8f6ff"/>
     <circle cx="100" cy="40" r="3.5" fill="#e8f6ff"/>`,

  lidong: // 暖冬毛帽 + 围巾
    `<path d="M32 54c0-18 12-30 28-30s28 12 28 30Z" fill="#5486b0"/>
     <circle cx="60" cy="18" r="7" fill="#f3c93e"/>
     <rect x="28" y="50" width="64" height="12" rx="5" fill="#e3594b"/>
     <path d="M38 50v12M50 50v12M62 50v12M74 50v12M84 50v12"/>
     <path d="M72 62h14v18l-7-4-7 4Z" fill="#f3c93e"/>`,

  xiaoxue: // 六瓣雪花 + 热茶杯
    `<path d="M38 18v34M21 35h34M26 23l24 24M50 23L26 47" stroke="#fffdf7" stroke-width="3.2"/>
     <path d="M38 18v34M21 35h34M26 23l24 24M50 23L26 47" stroke-width="1.6"/>
     <path d="M62 46h36c0 18-6 26-18 26s-18-8-18-26Z" fill="#e56f58"/>
     <path d="M98 50c8 0 10 11 0 14" fill="none" stroke-width="2.2"/>
     <path d="M74 38q-3-6 2-10M86 38q-3-6 2-10" stroke-width="1.6"/>`,

  daxue: // 积雪飞檐 + 红灯笼
    `<path d="M16 42L60 18l44 24H16Z" fill="#fffdf7"/>
     <path d="M24 42h72v34H24Z" fill="#d9a574"/>
     <rect x="48" y="52" width="24" height="24" fill="#4f6d8a"/>
     <ellipse cx="90" cy="54" rx="8" ry="10" fill="#e34d42"/>
     <path d="M90 42v2M90 64v8"/>
     <circle cx="24" cy="20" r="3" fill="#fffdf7"/>
     <circle cx="96" cy="18" r="3.5" fill="#fffdf7"/>`,

  // ── 档案库世界节庆（19 项，均关联本站非遗档案条目） ─────────────────────────
  pasto: // 哥伦比亚帕斯托黑白狂欢节：黑白对照双面花车脸谱 + 彩花
    `<circle cx="60" cy="44" r="28" fill="#fffdf7"/>
     <path d="M60 16a28 28 0 0 1 0 56Z" fill="#2c3138"/>
     <circle cx="48" cy="39" r="3.2" fill="#1d2226"/>
     <circle cx="72" cy="39" r="3.2" fill="#fffdf7" stroke="#fffdf7"/>
     <path d="M46 53q14 9 28 0" stroke="#e45749" stroke-width="2.4"/>
     <circle cx="24" cy="24" r="8" fill="#f3c93e"/>
     <circle cx="96" cy="62" r="9" fill="#e45749"/>
     <path d="M24 14v20M14 24h20" stroke-width="1.4"/>`,

  surova: // 保加利亚佩尔尼克「苏罗瓦」：毛绒双角面具 + 铜铃
    `<path d="M36 22l-10-14 18 6M84 22l10-14-18 6" fill="#d9a45b"/>
     <path d="M34 26c0-10 12-16 26-16s26 6 26 16l4 24-12 16H42L30 50Z" fill="#c98552"/>
     <ellipse cx="48" cy="38" rx="6" ry="4" fill="#e34d42"/>
     <ellipse cx="72" cy="38" rx="6" ry="4" fill="#e34d42"/>
     <path d="M48 54q12 6 24 0" stroke="#fff7e2" stroke-width="2.4"/>
     <path d="M20 56l10 14H10Z" fill="#f5ca45"/>
     <path d="M100 56l10 14H90Z" fill="#f5ca45"/>`,

  binche: // 比利时班什狂欢节：日勒高耸白鸵鸟羽冠 + 橙子
    `<path d="M60 48c-18-18-28-30-20-38 8-6 18 6 20 20 2-14 12-26 20-20 8 8-2 20-20 38Z" fill="#fffdf7"/>
     <path d="M60 44c-26-8-38-18-34-26 4-8 20-2 34 14 14-16 30-22 34-14 4 8-8 18-34 26Z" fill="#fffdf7"/>
     <rect x="40" y="48" width="40" height="16" rx="4" fill="#f5ca45"/>
     <circle cx="60" cy="56" r="4" fill="#e24e42"/>
     <circle cx="24" cy="68" r="10" fill="#f28c38"/>
     <circle cx="96" cy="68" r="10" fill="#f28c38"/>`,

  basel: // 瑞士巴塞尔狂欢节：手绘巨型灯笼 + 乐笛
    `<path d="M30 20h60l-6 46H36Z" fill="#f6d14b"/>
     <path d="M40 30h40v26H40Z" fill="#fff9eb"/>
     <circle cx="52" cy="40" r="3" fill="#e34d42"/>
     <circle cx="68" cy="40" r="3" fill="#4aa091"/>
     <path d="M52 50q8 6 16 0"/>
     <path d="M48 20l12-10 12 10" fill="#e34d42"/>
     <path d="M14 70l92-12" stroke="#5c4234" stroke-width="3.2"/>`,

  fallas: // 西班牙瓦伦西亚法雅节：丝绸折扇 + 跃动圣火
    `<path d="M20 68L60 22l40 46a52 52 0 0 1-80 0Z" fill="#f28cb0"/>
     <path d="M60 22v50M60 22l-22 46M60 22l22 46M60 22l-36 42M60 22l36 42" stroke-width="1.4"/>
     <path d="M60 12c10 12 16 22 10 34-4 8-16 8-20 0-6-12 0-22 10-34Z" fill="#f57c38"/>
     <path d="M60 22c5 7 7 13 3 19-3 4-9 4-11-1-3-6 2-12 8-18Z" fill="#f8d852"/>`,

  nowruz: // 诺鲁孜节：绿麦草盘系红丝带 + 彩蛋
    `<path d="M30 48c-2-16 4-28 10-34M42 48c0-18 4-30 8-36M54 48c2-18 4-30 6-36M66 48c4-18 4-30 4-36M78 48c6-16 6-26 2-32" stroke="#3f9452" stroke-width="2.4"/>
     <path d="M26 48h68l-8 24H34Z" fill="#f7e8cc"/>
     <rect x="29" y="54" width="62" height="7" fill="#e24b42"/>
     <circle cx="60" cy="57.5" r="5" fill="#f6ce46"/>
     <ellipse cx="98" cy="64" rx="9" ry="12" fill="#69b8d1"/>
     <path d="M90 64h16" stroke="#f6ce46" stroke-width="2"/>`,

  baishakh: // 孟加拉新年帕赫拉拜沙赫：红黄彩绘猫头鹰面具
    `<ellipse cx="60" cy="46" rx="30" ry="32" fill="#e24e42"/>
     <path d="M32 24l14 10-6 8M88 24l-14 10 6 8" fill="#f6ce46"/>
     <circle cx="48" cy="42" r="10" fill="#fffaf0"/>
     <circle cx="72" cy="42" r="10" fill="#fffaf0"/>
     <circle cx="48" cy="42" r="4.5" fill="#1d2226"/>
     <circle cx="72" cy="42" r="4.5" fill="#1d2226"/>
     <path d="M55 52h10l-5 10Z" fill="#f6ce46"/>
     <path d="M40 66q20 8 40 0" stroke="#f6ce46" stroke-width="2"/>`,

  winehorses: // 西班牙葡萄酒马节：金红刺绣骏马披挂
    `<path d="M32 68V42c0-10 8-16 18-16h18l10-14 12 4-4 14c6 4 8 10 8 18v20h-10V52H42v16Z" fill="#fff6e3"/>
     <path d="M42 28h32v22H42Z" fill="#cf3d3c"/>
     <path d="M46 34h24M46 42h24" stroke="#f7cf46" stroke-width="2.2"/>
     <circle cx="77" cy="21" r="1.8" fill="#1d2226"/>
     <path d="M22 44c-6 6-6 14 2 18" stroke="#6c4b3b" stroke-width="2.5"/>`,

  corpuschristi: // 委内瑞拉/巴拿马基督圣体节跳舞魔鬼：双角彩绘面具 + 彩带
    `<path d="M36 28c-12-8-14-18-6-22 6-2 12 8 14 18M84 28c12-8 14-18 6-22-6-2-12 8-14 18" fill="#f5ca45"/>
     <path d="M36 26h48l6 26-30 22-30-22Z" fill="#9a72c4"/>
     <path d="M44 38l10 4-10 4Z M76 38l-10 4 10 4Z" fill="#f6ce46"/>
     <path d="M46 56h28l-6 7H52Z" fill="#e24e42"/>
     <path d="M20 42q8 12 0 26M100 42q-8 12 0 26" stroke="#e24e42" stroke-width="2.2"/>`,

  danoje: // 韩国江陵端午祭：官奴假面 + 彩扇
    `<path d="M62 20c22 0 38 14 40 34H62Z" fill="#f4cb42"/>
     <path d="M62 20l18 34M62 20l30 20M62 20l8 34" stroke="#e24e42" stroke-width="1.6"/>
     <ellipse cx="46" cy="48" rx="22" ry="26" fill="#f0a862"/>
     <path d="M24 38c4-14 14-20 22-20s18 6 22 20c-8-6-16-8-22-8s-14 2-22 8Z" fill="#2c3138"/>
     <path d="M34 44q6-4 10 0M48 44q6-4 10 0"/>
     <path d="M38 58q8 8 16 0" fill="#e24e42"/>`,

  pyreneesfire: // 比利牛斯山夏至火节：山巅火把下山
    `<path d="M12 78L48 34l22 26 16-20 22 38Z" fill="#4f8f72"/>
     <path d="M58 14c12 10 14 22 6 32-8 6-18 2-18-8 0-10 4-16 12-24Z" fill="#f26e3d"/>
     <path d="M58 24c6 6 6 12 2 18-4 2-8 0-8-5 0-5 2-9 6-13Z" fill="#f8d852"/>
     <path d="M54 46h8l-2 28h-4Z" fill="#8b5a3c"/>`,

  naadam: // 蒙古那达慕：马头琴 + 弓箭 + 尖顶锦帽
    `<path d="M26 26l16-14 16 14Z" fill="#d94e43"/>
     <rect x="22" y="26" width="40" height="8" rx="3" fill="#2d343b"/>
     <path d="M72 16l6 4-4 8v20h10v24H62V48h10V28l-4-6Z" fill="#c98542"/>
     <path d="M24 44c18 6 24 20 18 32" fill="none" stroke="#6c452b" stroke-width="2.4"/>
     <path d="M24 44l18 32M22 62l28-10" stroke-width="1.8"/>`,

  nachifire: // 日本那智火祭：红金巨型扇神舆
    `<path d="M24 48L60 12l36 36a48 48 0 0 1-72 0Z" fill="#df483d"/>
     <circle cx="60" cy="30" r="7" fill="#f7d24b"/>
     <path d="M60 12v36M60 12l-18 34M60 12l18 34" stroke="#f7d24b" stroke-width="1.4"/>
     <rect x="46" y="48" width="28" height="26" fill="#e55942"/>
     <rect x="52" y="54" width="16" height="14" fill="#f7d24b"/>
     <path d="M40 74h40"/>`,

  rotterdam: // 鹿特丹夏季狂欢节：加勒比羽冠头饰
    `<path d="M60 56l-36-24 14-8 22 24Z" fill="#59b8d4"/>
     <path d="M60 56l-24-38 14-6 10 34Z" fill="#f6ce46"/>
     <path d="M60 56L54 12h12l-6 44Z" fill="#e65c8a"/>
     <path d="M60 56l24-38-14-6-10 34Z" fill="#6cc27d"/>
     <path d="M60 56l36-24-14-8-22 24Z" fill="#f28c46"/>
     <path d="M36 56q24-12 48 0l-6 12q-18-8-36 0Z" fill="#f6ce46"/>
     <circle cx="60" cy="57" r="5" fill="#4aa091"/>`,

  chutillos: // 玻利维亚波托西丘蒂略斯节：安第斯彩条披肩 + 圆顶礼帽
    `<ellipse cx="60" cy="24" rx="22" ry="6" fill="#b88450"/>
     <path d="M44 24c0-10 7-14 16-14s16 4 16 14Z" fill="#c9955e"/>
     <path d="M24 38h72l-10 38H34Z" fill="#e3594b"/>
     <path d="M28 50h64M31 62h58" stroke="#f6ce46" stroke-width="4"/>
     <path d="M30 56h60" stroke="#4aa091" stroke-width="3"/>
     <path d="M36 76v6M48 76v6M60 76v6M72 76v6M84 76v6"/>`,

  meskel: // 埃塞俄比亚真十字架发现节：金色玛斯卡尔花 + 白棉彩边披肩
    `<path d="M26 20c14-4 28 8 34 22 6-14 20-26 34-22 4 16-6 36-18 46H44C32 56 22 36 26 20Z" fill="#fffdf7"/>
     <path d="M36 58h48v8H36Z" fill="#46967a"/>
     <path d="M38 62h44" stroke="#f6ce46" stroke-width="2.5"/>
     <circle cx="32" cy="64" r="12" fill="#f7ce46"/>
     <circle cx="32" cy="64" r="4.5" fill="#d96a38"/>
     <circle cx="88" cy="64" r="12" fill="#f7ce46"/>
     <circle cx="88" cy="64" r="4.5" fill="#d96a38"/>`,

  sanpacho: // 哥伦比亚基布多圣方济各节：彩旗 + 非洲裔鼓乐
    `<path d="M12 20q48 14 96-4"/>
     <path d="M24 22l16 3-8 18Z" fill="#f6ce46"/>
     <path d="M52 26l16 0-8 18Z" fill="#e24e42"/>
     <path d="M80 23l16-3-6 18Z" fill="#4aa091"/>
     <path d="M40 44h40l-6 34H46Z" fill="#4aa091"/>
     <ellipse cx="60" cy="44" rx="20" ry="6" fill="#fff7e2"/>
     <path d="M44 58l8 8 8-8 8 8 8-8" stroke="#f6ce46" stroke-width="2.2"/>`,

  deepavali: // 印度迪瓦利节（排灯节）：发光陶油灯 Diya + 彩沙曼陀罗
    `<path d="M60 12l8 14 14 4-10 11 2 14-14-6-14 6 2-14-10-11 14-4Z" fill="#f28cb0"/>
     <path d="M60 18c8 10 8 20 0 28-8-8-8-18 0-28Z" fill="#f7cf45"/>
     <path d="M24 52c8 18 22 24 36 24s28-6 36-24c-12 6-24 8-36 8s-24-2-36-8Z" fill="#c9653c"/>
     <path d="M36 64h48" stroke="#f7cf45" stroke-width="2"/>`,

  junkanoo: // 巴哈马琼卡努节：彩纸巨型羽毛头饰 + 铜牛铃
    `<path d="M60 50l-34-26 16-8 18 24Z" fill="#4aa7b8"/>
     <path d="M60 50l-18-38 14-4 4 34Z" fill="#f6ce46"/>
     <path d="M60 50l18-38-14-4-4 34Z" fill="#e24e42"/>
     <path d="M60 50l34-26-16-8-18 24Z" fill="#66bf7a"/>
     <path d="M38 50h44l-6 12H44Z" fill="#e24e42"/>
     <path d="M50 62h20l4 16H46Z" fill="#f6ce46"/>`,
};

const spots={
  laba:8,xiaonian:11,chuxi:9,spring:0,lantern:1,longtaitou:4,hanshi:13,qingming:2,shangsi:3,
  dragonboat:4,qixi:5,zhongyuan:10,midautumn:6,chongyang:7,hanyi:10,dongzhi:25,
  xiaohan:14,dahan:14,lichun:3,yushui:13,jingzhe:3,chunfen:2,guyu:13,lixia:12,xiaoman:15,
  mangzhong:30,xiazhi:12,xiaoshu:12,dashu:12,liqiu:15,chushu:15,bailu:13,qiufen:15,hanlu:7,
  shuangjiang:7,lidong:14,xiaoxue:14,daxue:14,pasto:16,surova:18,binche:17,basel:1,
  fallas:18,nowruz:13,baishakh:16,winehorses:22,corpuschristi:16,danoje:31,pyreneesfire:18,
  naadam:22,nachifire:18,rotterdam:17,chutillos:29,meskel:18,sanpacho:28,deepavali:20,junkanoo:17
};

export function calendarSpot(entry){
  return motifPath(calendarMotif(entry)?.[0]??entry.spot??spots[entry.artKey]);
}

export function festivalArtSvg(artKey) {
  if(/^spot-\d+$/.test(artKey))return wrap(`<image href="/assets/calendar/2027/${artKey}.webp" x="16" width="88" height="88"/>`);
  return wrap(ARTS[artKey] || ARTS.spring);
}

const MONTH_META = [
  {month: 1, en: 'JANUARY', zh: '一月', bg: '#7ec4dc', img: '/assets/calendar/banner-01.webp', theme: '北欧雪纹 · 帕斯托狂欢 · 苏罗瓦面具 · 腊八小寒'},
  {month: 2, en: 'FEBRUARY', zh: '二月', bg: '#f4c842', img: '/assets/calendar/banner-02.webp', theme: '班什羽冠 · 巴塞尔灯笼 · 春节年俗 · 立春雨水'},
  {month: 3, en: 'MARCH', zh: '三月', bg: '#96d48e', img: '/assets/calendar/banner-03.webp', theme: '诺鲁孜新年 · 瓦伦西亚法雅 · 元宵春分 · 樱花燕归'},
  {month: 4, en: 'APRIL', zh: '四月', bg: '#76cfc6', img: '/assets/calendar/banner-04.webp', theme: '帕赫拉拜沙赫 · 乌克兰彩蛋 · 清明上巳 · 春水放鸢'},
  {month: 5, en: 'MAY', zh: '五月', bg: '#f4a386', img: '/assets/calendar/banner-05.webp', theme: '西班牙葡萄酒马 · 鲤鱼旗 · 五月柱彩带 · 立夏小满'},
  {month: 6, en: 'JUNE', zh: '六月', bg: '#66c294', img: '/assets/calendar/banner-06.webp', theme: '圣体节舞魔 · 江陵端午 · 比利牛斯夏至火 · 端午夏至'},
  {month: 7, en: 'JULY', zh: '七月', bg: '#f4ca3c', img: '/assets/calendar/banner-07.webp', theme: '蒙古那达慕 · 那智火祭 · 鹿特丹夏狂欢 · 小暑大暑'},
  {month: 8, en: 'AUGUST', zh: '八月', bg: '#b2afe8', img: '/assets/calendar/banner-08.webp', theme: '波托西丘蒂略斯 · 七夕乞巧 · 盂兰盆灯 · 立秋处暑'},
  {month: 9, en: 'SEPTEMBER', zh: '九月', bg: '#f0be58', img: '/assets/calendar/banner-09.webp', theme: '埃塞俄比亚真十字架 · 中秋月圆 · 丰收秋分 · 白露'},
  {month: 10, en: 'OCTOBER', zh: '十月', bg: '#ee9664', img: '/assets/calendar/banner-10.svg', theme: '基布多圣方济各 · 重阳金菊 · 红枫柿霜 · 寒露霜降'},
  {month: 11, en: 'NOVEMBER', zh: '十一月', bg: '#9cb6db', img: '/assets/calendar/banner-11.webp', theme: '印度排灯节 · 寒衣添冬 · 格子围巾 · 立冬小雪'},
  {month: 12, en: 'DECEMBER', zh: '十二月', bg: '#82b2de', img: '/assets/calendar/banner-12.webp', theme: '巴哈马琼卡努 · 立陶宛稻草星 · 烛光冬至 · 大雪红梅'},
];

export const MONTHS_INFO = MONTH_META;
export const coverNotes={
  1:{id:'festival-gloeckler',theme:'灯帽、白衣与牛铃',sources:[
    ['奥地利国家非遗名录 · 首两段','https://www.unesco.at/kultur/immaterielles-kulturerbe/verzeichnis/element/ebenseer-gloecklerlauf/'],
    ['上奥地利旅游局 · 星形灯帽','https://www.oberoesterreich.at/advent-silvester-winterbraeuche/gloecklerlaeufe-in-oberoesterreich.html']
  ]},
  2:{id:'festival-spring',theme:'剪窗花与喜鹊登梅',sources:[
    ['中国非物质文化遗产网 · 张岩松讲述代县年俗段','https://www.ihchina.cn/news_1_details/22449.html']
  ]},
  5:{id:'festival-yeondeunghoe',theme:'佛诞前悬挂的莲花灯',sources:[
    ['UNESCO 00882 · 街头莲花灯段','https://ich.unesco.org/en/RL/yeondeunghoe-lantern-lighting-festival-in-the-republic-of-korea-00882']
  ]},
  7:{id:'festival-tanabata',theme:'竹枝和彩纸短册',sources:[
    ['日本外务省 Web Japan · 七夕首段','https://web-japan.org/kidsweb/explore/calendar/july/tanabata.html']
  ]},
  8:{id:'festival-qixi',theme:'对月穿针的乞巧习俗',sources:[
    ['中国非物质文化遗产网 · 乞巧用针段','https://www.ihchina.cn/news_1_details/11384.html']
  ]},
  9:{id:'festival-midautumn',theme:'香港中秋兔灯扎作',sources:[
    ['香港非物质文化遗产办事处 · 2023 年花灯展示，兔灯段','https://www.icho.hk/tc/web/icho/2023-lantern-making-exhibition.html']
  ]},
  11:{id:'festival-muertos',theme:'供桌上的剪纸、蜡烛与万寿菊',sources:[
    ['墨西哥国家人类学与历史研究所 · 供桌陈设段','https://www.inah.gob.mx/foto-del-dia/ofrendas-para-los-muertos']
  ]}
};
const paintedMonths=[
  '埃本塞的星形灯帽','窗花里的喜鹊','春燕衔红白线','雨中泼水','街头的莲花灯','湖畔的笛声',
  '竹枝上的短册','月下穿针乞巧','中秋扎兔灯','树下分苹果','万寿菊与剪纸','星灯与白狐'
];
export function monthBannerMeta(month,year){
  const meta=MONTH_META[(month-1+12)%12];
  return year===2027?{...meta,img:'/assets/calendar/2027/'+String(meta.month).padStart(2,'0')+'.webp',
    theme:paintedMonths[meta.month-1]}:meta;
}

export function monthBannerHtml(month1to12, year) {
  const m = monthBannerMeta(month1to12,year);
  return `<div class="wc-banner-frame"><img class="wc-banner-img" src="${m.img}" alt="${year} 年 ${m.zh} · ${m.theme}" decoding="async"></div>`;
}

