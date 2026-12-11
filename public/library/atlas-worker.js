import {atlasPaths} from './atlas-paths.js';
atlasPaths().then(paths=>self.postMessage(paths)).catch(error=>self.postMessage({error:error.message}));
