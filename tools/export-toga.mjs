import {writeFileSync} from 'node:fs';
import {togaGLB,togaRecipe} from '../public/library/toga-model.js';

const assets=new URL('../public/assets/',import.meta.url);
writeFileSync(new URL('models/toga.glb',assets),Buffer.from(togaGLB()));
writeFileSync(new URL('node-styles/toga.json',assets),JSON.stringify(togaRecipe(),null,2)+'\n');
