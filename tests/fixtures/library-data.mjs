import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {loadLibraryAssets} from '../../lib/library-assets.mjs';
const seed=JSON.parse(await readFile(new URL('../../seed/records.json',import.meta.url),'utf8'));
const records=seed.records.map(record=>{const tagIds=seed.library?.records?.[record.id]?.tagIds||[];return {...record,_tagIds:tagIds,_bookFormatIds:tagIds.filter(id=>id.startsWith('book-format-'))};});
export default {records,...await loadLibraryAssets(fileURLToPath(new URL('../../public',import.meta.url)))};
