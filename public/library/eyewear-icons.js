// Original flat front-view optical illustrations for the library gallery.
const HEX_COLOR=/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const DEFAULT_FRAME='#302a27';
const DEFAULT_LENS='#9fb8b1';
const GOLD='#c49a47';
const GOLD_LIGHT='#efd898';
const GOLD_DARK='#8e6a2c';
const IVORY_EDGE='#b7a17b';
const IVORY_MARK='#8a7354';
const CORD='#302a27';

const safeColor=(value,fallback)=>{
  if(typeof value!=='string')return fallback;
  const color=value.trim();
  return HEX_COLOR.test(color)?color:fallback;
};

const MIRROR='translate(160 0) scale(-1 1)';
const mirror=markup=>`<g transform="${MIRROR}">${markup}</g>`;
const pair=markup=>`${markup}${mirror(markup)}`;

const svg=content=>`<svg viewBox="0 0 160 76" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${content}</svg>`;

const shapes={
  round(frame,lens){
    const left=`
      <path d="M46 15C31.6 15 21 25.6 21 39s10.6 24 25 24 25-10.6 25-24-10.6-24-25-24Z" fill="${lens}" stroke="${frame}" stroke-width="4.8"/>
      <path d="M29.5 35.5c1.8-8.2 7.8-13.2 15.3-14.7" stroke="#ffffff" stroke-width="2.4" opacity=".55"/>
      <path d="M22 34.5l-9.5-2.7" stroke="${frame}" stroke-width="4.8"/>
      <path d="M70 44c4.6 2.2 5.8 6.6 3.2 10.2" stroke="${frame}" stroke-width="2.2"/>
    `;
    return `${pair(left)}
      <path d="M70 34.5c4.5-5 15.5-5 20 0" stroke="${frame}" stroke-width="4.8"/>`;
  },

  oval(frame,lens){
    const left=`
      <path d="M45 20c15.5 0 27 8.5 27 19s-11.5 19-27 19S18 49.5 18 39s11.5-19 27-19Z" fill="${lens}" stroke="${frame}" stroke-width="3.8"/>
      <path d="M27 35.5c2.6-6.2 8.2-10.2 14.4-11.5" stroke="#ffffff" stroke-width="2.2" opacity=".52"/>
      <path d="M19 33.5l-8.5-2.4" stroke="${frame}" stroke-width="3.8"/>
      <path d="M71 43c4.4 2.2 5.6 6.4 3 9.8" stroke="${frame}" stroke-width="2.1"/>
    `;
    return `${pair(left)}
      <path d="M71 33.5c3.2-3.4 14.8-3.4 18 0" stroke="${frame}" stroke-width="3.8"/>`;
  },

  square(frame,lens){
    const left=`
      <path d="M27 22h36a9 9 0 0 1 9 9v18a9 9 0 0 1-9 9H27a9 9 0 0 1-9-9V31a9 9 0 0 1 9-9Z" fill="${lens}" stroke="${frame}" stroke-width="5"/>
      <path d="M28 32.5c4.5-4.5 11.5-6.5 18-5.5" stroke="#ffffff" stroke-width="2.4" opacity=".5"/>
      <path d="M18.5 32l-9-2.4" stroke="${frame}" stroke-width="5"/>
    `;
    return `${pair(left)}
      <path d="M70.5 34c3.2-4.8 15.8-4.8 19 0" stroke="${frame}" stroke-width="5"/>`;
  },

  aviator(frame,lens){
    const left=`
      <path d="M70 28C62 23 36 22 23 25 14 27 11 35 15 44c6 11 17 18 29 19 12 1 22-10 25-22 2-5 2-10 1-13Z" fill="${lens}" stroke="${frame}" stroke-width="3.2"/>
      <path d="M27 36c4.5-5.5 11.5-8 18-7.5" stroke="#ffffff" stroke-width="2.3" opacity=".5"/>
      <path d="M14 31.5 7 29.4" stroke="${frame}" stroke-width="3.2"/>
      <path d="M68 41c4.2 2.2 5.4 6.4 2.8 9.6" stroke="${frame}" stroke-width="1.9"/>
      <path d="M70.8 49.8c2.4 0 4 1.8 3.6 4-.4 2.1-3 3.2-4.6 1.8-1.6-1.4-1.1-4.8.9-5.8Z" fill="${lens}" stroke="${frame}" stroke-width="1.2"/>
    `;
    return `${pair(left)}
      <path d="M69 28c5-5 17-5 22 0" stroke="${frame}" stroke-width="3.2"/>
      <path d="M68.5 35c5.5-5 17.5-5 23 0" stroke="${frame}" stroke-width="2.6"/>`;
  },

  wayfarer(frame,lens){
    const left=`
      <path d="M71 29c-2-6-7-9-14-9H28c-9 0-14 4-14 11l7 22c2 6 7 9 15 9h15c9 0 15-5 17-13l4-14Z" fill="${frame}"/>
      <path d="M65.5 32c-1-4-4-6.5-8.5-6.5H31c-5 0-7 2.5-6 7l5 16.5c1.5 5 4.5 7.5 9.5 7.5H50c5.5 0 9.5-3.5 11-8.5l4.5-14Z" fill="${lens}"/>
      <path d="M31 35c4-4 10-6 16-5.5" stroke="#ffffff" stroke-width="2.4" opacity=".45"/>
      <path d="M15 31c-3-0.7-5.8-1.6-8.2-2.4" stroke="${frame}" stroke-width="5"/>
      <circle cx="20.5" cy="27.5" r="1.9" fill="${GOLD_LIGHT}" stroke="${GOLD_DARK}" stroke-width=".7"/>
      <circle cx="20.5" cy="33.5" r="1.9" fill="${GOLD_LIGHT}" stroke="${GOLD_DARK}" stroke-width=".7"/>
    `;
    return `${pair(left)}
      <path d="M67.5 29c4.5-6.5 20.5-6.5 25 0l-.5 8c-4-4-6.5-4.5-8.5-2-1 2-5.5 2-6.5 0-2-2.5-4.5-2-8.5 2Z" fill="${frame}"/>`;
  },

  clubmaster(frame,lens){
    const left=`
      <path d="M21 30h48v8c0 11-8 20-23 20-14 0-24-8-25-19Z" fill="${lens}" stroke="${GOLD}" stroke-width="2.8"/>
      <path d="M28 39c2 6 7 11 14 13" stroke="#ffffff" stroke-width="2.2" opacity=".45"/>
      <path d="M13 30c1-6.5 7-10 15-10h32c7 0 12 3 14 9l-2 7c-3-3-7-4-12-4H27c-5 0-10 1.5-13 4Z" fill="${frame}"/>
      <path d="M14 31.5 9.5 30.2" stroke="${GOLD}" stroke-width="2.4"/>
      <path d="M10.2 30.4 5.8 29.2" stroke="${frame}" stroke-width="3.8"/>
      <circle cx="23" cy="26" r="1.7" fill="${GOLD_LIGHT}" stroke="${GOLD_DARK}" stroke-width=".7"/>
      <circle cx="29" cy="26" r="1.7" fill="${GOLD_LIGHT}" stroke="${GOLD_DARK}" stroke-width=".7"/>
      <path d="M69 42c3.6 1.8 4.8 5.4 2.6 8.4" stroke="${GOLD}" stroke-width="2"/>
    `;
    return `${pair(left)}
      <path d="M70 34.5c4-4.5 16-4.5 20 0" stroke="${GOLD}" stroke-width="2.8"/>`;
  },

  lemtosh(frame,lens){
    const left=`
      <path d="M70 30c-1-7-7-10-15-10H29C18 20 11 27 12 38c1 13 12 24 29 24 16 0 26-9 29-21Z" fill="${frame}"/>
      <path d="M62 34c-1-5-5-6.5-10-6.5H33c-8 0-12 4-12 10.5 0 9 8 16.5 20 16.5 10 0 18-7.5 21-15.5Z" fill="${lens}"/>
      <path d="M27 38c2-5 6-8 11-9" stroke="#ffffff" stroke-width="2.4" opacity=".45"/>
      <path d="M14.5 32.5c-3-.5-5.5-1.3-8-2.1" stroke="${frame}" stroke-width="5.6"/>
      <path d="M21 26l2.1-2.1 2.1 2.1-2.1 2.1Z" fill="${GOLD_LIGHT}" stroke="${GOLD_DARK}" stroke-width=".7"/>
      <path d="M27 24.3l1.9-1.9 1.9 1.9-1.9 1.9Z" fill="${GOLD_LIGHT}" stroke="${GOLD_DARK}" stroke-width=".7"/>
    `;
    return `${pair(left)}
      <path d="M65 29c5-8.5 25-8.5 30 0l-1 14c-4-4.5-7-8-9.5-11.5-1.5-2-3-3-4.5-3s-3 1-4.5 3C73 35 70 38.5 66 43Z" fill="${frame}"/>`;
  },

  'cat-eye'(frame,lens){
    const left=`
      <path d="M71 34c-7-5-23-6-37-6-11 0-20-3-27-10-1 6 0 14 4 20 6 10 17 20 33 23 14 2 25-6 28-16l0-6Z" fill="${frame}"/>
      <path d="M65.5 38c-7.5-4.5-18.5-5-29.5-5-9 0-15-2-19-5.5 1 5.5 3 10.5 6 14.5 6 7 15 13 24 14 9 1 15-4 18.5-11Z" fill="${lens}"/>
      <path d="M28 41c3-4.5 8-6.5 13-6" stroke="#ffffff" stroke-width="2.4" opacity=".48"/>
      <circle cx="22" cy="28.5" r="1.7" fill="${GOLD_LIGHT}" stroke="${GOLD_DARK}" stroke-width=".7"/>
    `;
    return `${pair(left)}
      <path d="M70.5 35c3.5-4 15.5-4 19 0" stroke="${frame}" stroke-width="4.4"/>`;
  },

  cable(frame,lens){
    const left=`
      <circle cx="48" cy="38" r="21.5" fill="${lens}" stroke="${frame}" stroke-width="2.8"/>
      <path d="M36 31c3-5.5 8-8.5 14-9" stroke="#ffffff" stroke-width="2.2" opacity=".5"/>
      <path d="M26.5 32C21 27 12 28 8 34c-3.5 6-2 14 3.5 17.5 4.5 3.5 9.5 3 10-1.5.5-4-4-6.5-7-4-2.5 2-1.5 5.5 2 6" stroke="${frame}" stroke-width="2.8"/>
      <circle cx="26.5" cy="32" r="2.1" fill="${frame}"/>
      <path d="M68.5 42c3.4 1.8 4.4 5.2 2.3 8.2" stroke="${frame}" stroke-width="1.9"/>
      <path d="M70.8 49.8c2.4 0 4 1.8 3.6 4-.4 2.1-3 3.2-4.6 1.8-1.6-1.4-1.1-4.8.9-5.8Z" fill="${lens}" stroke="${frame}" stroke-width="1.2"/>
    `;
    return `${pair(left)}
      <path d="M69 34c4.5-5 17.5-5 22 0" stroke="${frame}" stroke-width="2.8"/>`;
  },

  monocle(frame,lens){
    return `
      <circle cx="75" cy="32" r="20.5" fill="${lens}" stroke="${frame}" stroke-width="4"/>
      <circle cx="75" cy="32" r="16.2" stroke="${GOLD_LIGHT}" stroke-width="1.4" opacity=".85"/>
      <path d="M55.7 25A20.5 20.5 0 0 1 82 12.7" stroke="${GOLD_LIGHT}" stroke-width="1.8"/>
      <path d="M94.3 39A20.5 20.5 0 0 1 78.6 52.2" stroke="${GOLD_DARK}" stroke-width="1.6" opacity=".8"/>
      <path d="M60 24.5C64 18 70.5 15 77.5 14.5" stroke="#ffffff" stroke-width="2.2" opacity=".55"/>
      <path d="M90.5 19.5 94 16.5" stroke="${frame}" stroke-width="2.6"/>
      <circle cx="96.5" cy="16.5" r="3.2" stroke="${frame}" stroke-width="2.2"/>
      <path d="M98.5 19.5c8 5.8 9.5 15.5 4.5 23.5-4 7-1 14-5.5 22.2" stroke="${CORD}" stroke-width="2.8"/>
      <path d="M96.5 65.5c-1.8 1.5-1.7 4.2.5 4.8 2.2-.6 2.3-3.3.5-4.8Z" fill="${CORD}"/>
    `;
  },

  snow(frame){
    const slit=`
      <path d="M32 34.2c8-2 19-1.6 28 1-9 2.4-20 2.7-28 1Z" fill="#392c22"/>
    `;
    const eyeOutline=`
      <path d="M27 34c8-6.8 26-6.5 37.5 0-10.5 6.4-29 6.6-37.5.8Z" stroke="${IVORY_MARK}" stroke-width="1.7" stroke-dasharray=".5 4.5"/>
    `;
    const ink=`
      <path d="M72 18.5c-16-3-35 1-45 10.5" stroke="${IVORY_MARK}" stroke-width="1.6" stroke-dasharray=".5 4.6" opacity=".85"/>
      <path d="M72 54.5c-12 3-31 2-42-5.5" stroke="${IVORY_MARK}" stroke-width="1.6" stroke-dasharray=".5 4.6" opacity=".85"/>
      <path d="M38 45.5V52M38 45.5l-3.5-3.5M38 45.5l3.5-3.5" stroke="${IVORY_MARK}" stroke-width="1.9"/>
      <path d="M28 29c6-6.5 17-9.5 29-10" stroke="#ffffff" stroke-width="2.2" opacity=".45"/>
    `;
    return `
      <path d="M80 13C66 10 43 11 30 17 19 22 14 32 17 43c3 10 16 17 34 18 10 .5 18-1 22-5 3-3 4.5-7 5-10 1-1.2 3-1.2 4 0 .5 3 2 7 5 10 4 4 12 5.5 22 5 18-1 31-8 34-18 3-11-2-21-13-26-13-6-36-7-50-4Z" fill="${frame}" stroke="${IVORY_EDGE}" stroke-width="1.6"/>
      ${pair(`${slit}${eyeOutline}${ink}`)}
    `;
  }
};

export function eyewearIcon(shape, frameColor=DEFAULT_FRAME, lensColor=DEFAULT_LENS){
  const frame=safeColor(frameColor,DEFAULT_FRAME);
  const lens=safeColor(lensColor,DEFAULT_LENS);
  const key=typeof shape==='string'?shape.trim().toLowerCase():'';
  const draw=Object.hasOwn(shapes,key)?shapes[key]:shapes.round;
  return svg(draw(frame,lens));
}
