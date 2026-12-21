import {detectCover} from './cover-detect.js';

self.onmessage=({data})=>self.postMessage(detectCover(data));
