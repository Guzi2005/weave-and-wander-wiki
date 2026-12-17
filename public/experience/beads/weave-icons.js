const paths={
 brush:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4M4 16l4 4',
 erase:'M3 14 13 4a2 2 0 0 1 3 0l5 5-11 12H8l-5-5Z M8 9l7 7M10 21h11',
 fill:'M4 4l9 9M3 13l9-9 7 7-9 9zM17 18q2-5 3-2t1 3a2 2 0 0 1-4-1Z',
 replace:'M4 8h16l-4-4m4 12H4l4 4',
 pick:'M14 6l4-4 4 4-4 4M12 5l7 7M14 8 4 18l-1 4 4-1 10-10',
 select:'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5M3 11v2m18-2v2M11 3h2m-2 18h2',
 trim:'M10 9 21 3M10 15l11 6M9 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 10l8 8M8 14l8-8',
 pan:'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4',
 orbit:'M9 5a7 7 0 1 1-3 10M4 9c-7 8 15 10 18 3M3 5l1 4 4-1',
 undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',
 redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
 files:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 panel:'M3 4h18v16H3zM14 4v16',
 wire:'M3 12 12 3l9 9-9 9zM3 12h18M12 3v18',
 light:'M12 2a10 10 0 1 0 10 10A8 8 0 0 1 12 2Z'
};
export function iconButton(key,label){
  return '<button type="button" class="bw-icon" data-bw="'+key+'" title="'+label+'" aria-label="'+label+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg></button>';
}
