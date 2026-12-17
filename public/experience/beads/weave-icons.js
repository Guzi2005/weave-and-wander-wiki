/* Lucide v0.468.0 · https://lucide.dev
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
*/
const paths={
  "brush": "<path d=\"m14.622 17.897-10.68-2.913\" />  <path d=\"M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z\" />  <path d=\"M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15\" />",
  "erase": "<path d=\"m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21\" />  <path d=\"M22 21H7\" />  <path d=\"m5 11 9 9\" />",
  "fill": "<path d=\"m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z\" />  <path d=\"m5 2 5 5\" />  <path d=\"M2 13h15\" />  <path d=\"M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z\" />",
  "replace": "<path d=\"M14 4a2 2 0 0 1 2-2\" />  <path d=\"M16 10a2 2 0 0 1-2-2\" />  <path d=\"M20 2a2 2 0 0 1 2 2\" />  <path d=\"M22 8a2 2 0 0 1-2 2\" />  <path d=\"m3 7 3 3 3-3\" />  <path d=\"M6 10V5a3 3 0 0 1 3-3h1\" />  <rect x=\"2\" y=\"14\" width=\"8\" height=\"8\" rx=\"2\" />",
  "pick": "<path d=\"m2 22 1-1h3l9-9\" />  <path d=\"M3 21v-3l9-9\" />  <path d=\"m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z\" />",
  "select": "<path d=\"M5 3a2 2 0 0 0-2 2\" />  <path d=\"M19 3a2 2 0 0 1 2 2\" />  <path d=\"M21 19a2 2 0 0 1-2 2\" />  <path d=\"M5 21a2 2 0 0 1-2-2\" />  <path d=\"M9 3h1\" />  <path d=\"M9 21h1\" />  <path d=\"M14 3h1\" />  <path d=\"M14 21h1\" />  <path d=\"M3 9v1\" />  <path d=\"M21 9v1\" />  <path d=\"M3 14v1\" />  <path d=\"M21 14v1\" />",
  "trim": "<circle cx=\"6\" cy=\"6\" r=\"3\" />  <path d=\"M8.12 8.12 12 12\" />  <path d=\"M20 4 8.12 15.88\" />  <circle cx=\"6\" cy=\"18\" r=\"3\" />  <path d=\"M14.8 14.8 20 20\" />",
  "pan": "<path d=\"M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2\" />  <path d=\"M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2\" />  <path d=\"M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8\" />  <path d=\"M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15\" />",
  "orbit": "<path d=\"M16.466 7.5C15.643 4.237 13.952 2 12 2 9.239 2 7 6.477 7 12s2.239 10 5 10c.342 0 .677-.069 1-.2\" />  <path d=\"m15.194 13.707 3.814 1.86-1.86 3.814\" />  <path d=\"M19 15.57c-1.804.885-4.274 1.43-7 1.43-5.523 0-10-2.239-10-5s4.477-5 10-5c4.838 0 8.873 1.718 9.8 4\" />",
  "undo": "<path d=\"M9 14 4 9l5-5\" />  <path d=\"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11\" />",
  "redo": "<path d=\"m15 14 5-5-5-5\" />  <path d=\"M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13\" />",
  "files": "<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />  <polyline points=\"7 10 12 15 17 10\" />  <line x1=\"12\" x2=\"12\" y1=\"15\" y2=\"3\" />",
  "panel": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" />  <path d=\"M15 3v18\" />",
  "wire": "<circle cx=\"12\" cy=\"4.5\" r=\"2.5\" />  <path d=\"m10.2 6.3-3.9 3.9\" />  <circle cx=\"4.5\" cy=\"12\" r=\"2.5\" />  <path d=\"M7 12h10\" />  <circle cx=\"19.5\" cy=\"12\" r=\"2.5\" />  <path d=\"m13.8 17.7 3.9-3.9\" />  <circle cx=\"12\" cy=\"19.5\" r=\"2.5\" />",
  "light": "<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\" />",
  "plus": "<path d=\"M5 12h14\" />  <path d=\"M12 5v14\" />",
  "minus": "<path d=\"M5 12h14\" />",
  "down": "<path d=\"m6 9 6 6 6-6\" />",
  "palette": "<circle cx=\"13.5\" cy=\"6.5\" r=\".5\" fill=\"currentColor\" />  <circle cx=\"17.5\" cy=\"10.5\" r=\".5\" fill=\"currentColor\" />  <circle cx=\"8.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />  <circle cx=\"6.5\" cy=\"12.5\" r=\".5\" fill=\"currentColor\" />  <path d=\"M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z\" />",
  "close": "<path d=\"M18 6 6 18\" />  <path d=\"m6 6 12 12\" />",
  "check": "<path d=\"M20 6 9 17l-5-5\" />",
  "link": "<path d=\"M7 7h10v10\" />  <path d=\"M7 17 17 7\" />"
};
export const icon=key=>`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key]}</svg>`;
export function iconButton(key,label){
  return `<button type="button" class="bw-icon" data-bw="${key}" title="${label}" aria-label="${label}">${icon(key)}</button>`;
}
