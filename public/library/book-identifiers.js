/** Bibliography imports previously included their collection tool in the record ID. */
export function canonicalBookId(value) {
  return value.replace(/^WW-(?:BIB-)?ZOT-([A-Z0-9]+)$/,'WW-BIB-$1');
}

export function canonicalBookRoute(value) {
  return value.replace(/(?<=[/=?&#]|images-|drawing-)WW-(?:BIB-)?ZOT-([A-Z0-9]+)(?=$|[/#?&#])/g,'WW-BIB-$1');
}
