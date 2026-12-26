import {addSamplerRecords as addBerlinSamplers} from './mek-samplers.mjs';
import {addMiaoSamplerRecords} from './miao-samplers.mjs';
import {addMetSamplerRecords} from './met-samplers.mjs';

export function addSamplerRecords(db){
  addBerlinSamplers(db);
  addMiaoSamplerRecords(db);
  addMetSamplerRecords(db);
}
