import {addSamplerRecords as addBerlinSamplers} from './mek-samplers.mjs';
import {addMiaoSamplerRecords} from './miao-samplers.mjs';
import {addRegionalSamplerRecords} from './regional-samplers.mjs';
import {addMetSamplerRecords} from './met-samplers.mjs';

export function addSamplerRecords(db){
  addMiaoSamplerRecords(db);
  addRegionalSamplerRecords(db);
  addBerlinSamplers(db);
  addMetSamplerRecords(db);
}
