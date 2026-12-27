/**
 * Legacy Zotero-imported books originally used `WW-BIB-ZOT-<8CHAR>` (and later
 * `WW-BIB-<8CHAR>`) keys derived from Zotero's internal attachment/item hashes.
 * This table maps every legacy key to its canonical bibliographic catalog ID
 * (`WW-BIB-<ABBR>[-<YEAR>]`) so old links, API calls, and bookmarks stay valid.
 */
export const LEGACY_BOOK_IDS = Object.freeze({
  '9Z86FQAV': 'WW-BIB-SJMZFS-OZ-2006',
  'NF7J6M6M': 'WW-BIB-PSZD-TS',
  'K4GN2TMU': 'WW-BIB-GDRDRCSH-2020',
  '5AB8BGIW': 'WW-BIB-ZGGDWHCS-2014',
  'XIHH2448': 'WW-BIB-KVRS',
  'H6BSFB9E': 'WW-BIB-DFFSYJ',
  'C2VL4PNK': 'WW-BIB-GSZM',
  '9L5CA82I': 'WW-BIB-HXYC',
  'R6IJ8HBX': 'WW-BIB-ZGZZFS-2002',
  'FIY5LXY8': 'WW-BIB-QDNSSMZ-JQFS',
  '4YARLC59': 'WW-BIB-ZGXBSSMZ-1993',
  'GLAH8I2M': 'WW-BIB-ZSDFL-ZG',
  'MEPDESAC': 'WW-BIB-FDCAP-1991',
  'K5CVD82B': 'WW-BIB-HFID-1718-1998',
  'R7KEQ75D': 'WW-BIB-HOC-KEMPER',
  'FE429ISP': 'WW-BIB-NTH-2007',
  'TMSKJXJ8': 'WW-BIB-IECF-1550',
  'QKNDBSJZ': 'WW-BIB-DC-FORD-2021',
  'MAP3HS29': 'WW-BIB-FCC-AGES',
  'R42324YA': 'WW-BIB-ENGC',
  'IRDE7WE2': 'WW-BIB-ZGMZFSBL-2001',
  'WFBBKQKF': 'WW-BIB-ZGXFSQ-V6-2005',
  'XGELT9TJ': 'WW-BIB-CHOC',
  'ER5ZAGNQ': 'WW-BIB-COND',
  'DE7NEIPS': 'WW-BIB-CCIC',
  '7UXTP6Y3': 'WW-BIB-DYOCD',
  'MFR4FMWN': 'WW-BIB-ETWG',
  'K6X58EH4': 'WW-BIB-FASHION',
  '47AHRDEJ': 'WW-BIB-HORC',
  'SBJS297J': 'WW-BIB-INSTYLE-CI',
  '8LLJDFQG': 'WW-BIB-INDC',
  '9MU9AN63': 'WW-BIB-C1920S30S',
  '9CVPHIPY': 'WW-BIB-HFCW',
  'MP3I4EWL': 'WW-BIB-RV-1720',
  'IURJU4I2': 'WW-BIB-MCFS-JZMZ',
  'NEHMZMVB': 'WW-BIB-MZFSPSZZ',
  'ZCQTKTWP': 'WW-BIB-OZMZFSGL-2016',
  'LGA2VXJC': 'WW-BIB-20KYF',
  'MF5GXVYN': 'WW-BIB-SSMZMSZL-V2',
  '8MEJKFQM': 'WW-BIB-YNMZTK-HN',
  '9GCG729E': 'WW-BIB-BYZMJGS',
  'YCVU897S': 'WW-BIB-CXYZFSTA',
  'YYM3ZE8P': 'WW-BIB-SSMZMSZL-V1',
  'BF8TIQMT': 'WW-BIB-WSYZFS',
  'VEFZ2KVC': 'WW-BIB-XDMZFSZL-V4',
  '663KMTAJ': 'WW-BIB-XDMZFSZL-V8',
  'JRSEXPCH': 'WW-BIB-YNMZTK-NX',
  'TUFZAQTT': 'WW-BIB-CFD-300',
  'TSYRN468': 'WW-BIB-CRWLED-1995',
  'YK4D8YUY': 'WW-BIB-CDHPW',
  'PBZ3MAMG': 'WW-BIB-ZHMZFS900-2002',
  'BYQV48KL': 'WW-BIB-ZZFSTADG',
  'HL8UUR2J': 'WW-BIB-ZGYZFS-CX-2006',
  'ZW6D5WAG': 'WW-BIB-YNMZTSBM',
  '2JG45DWT': 'WW-BIB-ZXBSSMZSY',
  'J2LMV3PT': 'WW-BIB-YNSSMZFS-YNB',
  'HY6CZCTA': 'WW-BIB-YNSSMZ-FSJQ-2004',
  'Z7V2JX3A': 'WW-BIB-GZMZFQTJ',
  '342ZG6E6': 'WW-BIB-GZSSMZFSYS-2013',
  'XQIPQ5GZ': 'WW-BIB-GZSSMZ-BYZ-1983',
  'TLA2QGL9': 'WW-BIB-NWYY-MZFS',
  'IW9JRN7E': 'WW-BIB-XNYZFS-DL',
  'VF39YVR6': 'WW-BIB-YZYX-GZMZ-2011',
  'HU997E4P': 'WW-BIB-ZJCT-V1-2004',
  'DETGQPL3': 'WW-BIB-ZJSJY-XNFS',
  'MLCLG4F5': 'WW-BIB-GZMJMS-CX1-2008',
  'VUDXXQIM': 'WW-BIB-GZMJMS-CX2-2008',
  'QUF3WVTV': 'WW-BIB-GZMJMS-LR-2008',
  'G96NETVE': 'WW-BIB-ZGSSMZFS-1994',
  'QFFXHELU': 'WW-BIB-ZGSSMZ-TAPS',
  'ZWW8L7QX': 'WW-BIB-ZGXFSQ-V3',
  'Z2DLBIW6': 'WW-BIB-ZGXFSQ-V2',
  '56N2WSWT': 'WW-BIB-ZGXFSQ-V1',
  '3KTTALS8': 'WW-BIB-OWAL-2000',
  'HULSBUMZ': 'WW-BIB-ZJCT-V3-2004',
  'WPCVKKPY': 'WW-BIB-HGDJJ-YNFS-2013',
  'NJSKSH93': 'WW-BIB-LSYZWWTP-2026',
});

// Only copies checked against the imprint belong here. A shared ISBN by itself
// is not a reason to collapse editions or volumes. Keep cover revision keys raw.
export const MERGED_BOOKS = Object.freeze([
  {id:'WW-BIB-YNSSMZFS-YNB',copy:'WW-BIB-YNSSMZFS-2002',ten:'780586845X',thirteen:'9787805868455'},
  {id:'WW-BIB-GZMZFQTJ',copy:'WW-BIB-GZMZFQTJ-2002',ten:'7221059748',thirteen:'9787221059741'}
]);
export const BOOK_ALIASES = Object.freeze(Object.fromEntries(MERGED_BOOKS.flatMap(({id,copy,ten,thirteen})=>{
  const stem=copy.slice(0,-5);
  return [copy,copy.replace('BIB-','BIB-LOCAL-'),id.replace('BIB-','BIB-LOCAL-'),
    'WW-BIB-ISBN10-'+ten,'WW-BIB-ISBN13-'+thirteen,stem+'-ISBN10-'+ten,stem+'-ISBN13-'+thirteen]
    .map(alias=>[alias,id]);
})));

export function canonicalBookId(value) {
  if (typeof value !== 'string') return value;
  if (Object.hasOwn(BOOK_ALIASES,value)) return BOOK_ALIASES[value];
  const match = value.match(/^WW-(?:BIB-)?(?:ZOT-)?([A-Z0-9]{8})$/);
  if (match && Object.hasOwn(LEGACY_BOOK_IDS, match[1])) {
    return LEGACY_BOOK_IDS[match[1]];
  }
  return value.replace(/^WW-(?:BIB-)?ZOT-([A-Z0-9]+)$/, 'WW-BIB-$1');
}

export function canonicalBookRoute(value) {
  if (typeof value !== 'string') return value;
  return value.replace(
    /(?<=[/=?&#]|images-|drawing-)WW-[A-Z0-9]+(?:-[A-Z0-9]+)*(?=$|[/#?&#])/g,
    canonicalBookId
  );
}
