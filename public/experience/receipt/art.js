const lines={
  save:'M5 3h11l4 4v14H4V3h1 M8 3v6h8V3 M8 21v-8h8v8',
  back:'M20 12H4m7-7-7 7 7 7',
  stars:'M10 3c1 7 2 8 8 9-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-9ZM19 2v6m-3-3h6m-3 12v4m-2-2h4',
  printer:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
  tag:'M3 3h10l9 9-10 10-9-9ZM8 7a1 1 0 1 0 .01 0',
  search:'M10 3a7 7 0 1 0 .01 0M15 15l6 6',
  copy:'M8 8h12v13H8zM4 16V3h11',
  move:'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4',
  close:'M5 5l14 14M5 19 19 5'
};
export function icon(name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('width','18');
  svg.setAttribute('height','18');
  svg.setAttribute('aria-hidden','true');
  svg.innerHTML='<path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" d="'+lines[name]+'"/>';
  return svg;
}

// Small line drawings printed on the three introductory slips.
const drawings=[
  'M29 43V9l6 3 6-3 6 3 6-3 6 3 6-3 6 3v31M28 24H17q-6 0-6 7v23h17m44-30h10q6 0 6 7v23H72M23 43h54M29 43l-4 25 6-3 6 3 6-3 6 3 6-3 6 3 6-3 6 3-2-25M40 22v4m18-4v4m-15 4q6 7 12 0M36 51h26m-26 6h16M78 31h2M8 14l6 4M23 4l2 7M84 9l-5 7',
  'M23 15h13m26 0h14l4 53-57 1-3-54M37 19V9h8q3-11 10 0h8v10ZM30 29l4 4 8-9m-12 20 4 4 8-9m-11 15h9v9h-9zM49 30h19m-19 13h14m-14 14h9M62 60l2-11L86 21l8 7-23 28Zm3-11 6 7M82 27l8 6M5 33h7m-5-9 6 3',
  'M17 56Q22 37 31 14 54 8 73 19L62 37M17 56q20-7 42 3l-1 7q-20-8-40-2-4-1-1-8ZM58 66l8-19 13-6-8 23-13 2M29 50l8-23q7-2 13 0l-8 23q-5-2-13 0ZM56 22l8 2M54 28l7 2M51 35l7 2M14 10q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10ZM82 8v12m-6-6h12M89 33v7m-4-3h8'
];
export function stamp(i){
  const svg=icon('copy');
  svg.setAttribute('viewBox','0 0 100 76');
  svg.setAttribute('class','stamp');
  svg.firstChild.setAttribute('d',drawings[i]);
  svg.firstChild.setAttribute('stroke-width','2.4');
  return svg;
}
