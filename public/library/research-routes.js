// Catalog entries live below their section, alongside its category pages.
export const researchEntryHref = ({kind,id}) =>
  '#/research/'+kind+'/entries/'+encodeURIComponent(id);
