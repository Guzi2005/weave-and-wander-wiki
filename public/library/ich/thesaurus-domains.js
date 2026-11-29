// UNESCO Thesaurus topical domains, matched by English preferred/alternative label
// and official microthesaurus membership or a broader concept. Source:
// https://vocabularies.unesco.org/exports/thesaurus/latest/unesco-thesaurus.rdf
// UNESCO Thesaurus, CC BY-SA 3.0 IGO: https://creativecommons.org/licenses/by-sa/3.0/igo/
// Values are local ICH-vocabulary identifiers, not UNESCO Thesaurus concept URIs.
export const thesaurusDomains = [
  {id:'unesco-domain1', label:'教育', terms:'10 17 344 543 1012 1165 1630 3056 5080 5688 5803 5813 5938 5959 5960 5962 5970 5971 5972 5973 7214 7241 7383 7429 8473 9951 10561 10965 11114 11740 12025 12861 77252 83379 83537 84739'},
  {id:'unesco-domain2', label:'科学', terms:'9 347 482 1750 2823 2932 2939 5248 5297 5647 5807 6337 6720 7198 7199 7844 8566 8781 8793 10596 10597 12042 13979 71519 78400 86685'},
  {id:'unesco-domain3', label:'文化', terms:'1 8 18 26 134 147 180 190 202 252 254 301 304 385 472 473 492 515 522 538 539 542 544 995 996 997 1000 1003 1008 1124 1154 1163 1450 1456 1459 1565 1572 1573 1675 1693 1694 1712 1722 1870 1880 1881 1882 1991 1992 2037 2053 2108 2143 2144 2212 2401 2485 2826 2829 2874 2941 2999 3000 3044 3067 3082 3085 3121 3264 3325 3333 3335 3351 3477 3497 4434 5033 5087 5200 5269 5282 5285 5293 5307 5328 5394 5639 5685 5852 5869 6178 6286 6379 7019 7280 7347 7355 7379 7491 7791 9002 9791 10463 11869 14777 17794 64212 78450 78603 79469 86183'},
  {id:'unesco-domain4', label:'社会与人文科学', terms:'122 204 345 384 1009 1156 1310 1666 1673 1734 1765 1899 1927 1997 2051 2057 2105 2123 2391 2404 2472 2537 2542 2584 2586 2613 2633 2947 3058 3108 3160 3184 5393 5603 5655 5808 6073 6192 6366 6522 7101 7126 7132 7207 7427 7593 7804 7937 8590 10183 71364 71531 83369 84873 86150 86469 86591'},
  {id:'unesco-domain5', label:'信息与传播', terms:'2883 5368 5642 5686 6122 7284 7388 9507 10527 10711'},
  {id:'unesco-domain6', label:'政治、法律与经济', terms:'4 23 257 346 1982 2063 2295 2385 2387 2395 2573 2650 2731 2732 2734 2921 2940 2954 3078 3095 3096 3131 3137 3182 3256 5289 5382 5437 5674 5699 5983 6011 6297 6995 7139 7259 7354 7357 7378 7665 7891 7955 9664 10698 11781 13384 19446 79495 86626'},
];
const domainsByTerm=new Map();
for(const domain of thesaurusDomains){
  for(const term of domain.terms.split(' ')){
    const id='vocabulary_thesaurus_'+term;
    if(!domainsByTerm.has(id))domainsByTerm.set(id,[]);
    domainsByTerm.get(id).push(domain.id);
  }
}
export function conceptTopics(concept){
  if(concept.type!=='unesco')return [concept.type];
  return domainsByTerm.get(concept.id)||['unesco-unsorted'];
}
