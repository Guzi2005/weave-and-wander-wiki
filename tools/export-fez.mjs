import {writeFileSync} from 'node:fs';
import {fezDefaults,fezGLB,fezRecipe} from '../public/library/fez-model.js';

writeFileSync(new URL('../public/assets/models/fez.glb',import.meta.url),Buffer.from(fezGLB(fezDefaults)));
writeFileSync(new URL('../public/assets/node-styles/fez.json',import.meta.url),JSON.stringify(fezRecipe(fezDefaults),null,2)+'\n');
