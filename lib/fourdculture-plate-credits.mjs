// Upstream publications named by the figure captions. A book's authorship or a
// website's credit does not imply that its authors personally took the photo.
const book=(author,title,site,date,language)=>({author,title,site,date,language,documentType:'M'});
const online=(author,title,url,language,extra={})=>({author,title,url,language,accessed:'2026-12-04',...extra});
const bulgarianCostumes=book('A. Komitska, A. Borisova','Bulgarian National Costumes','Sofia: National Museum of Ethnography, Bulgarian Academy of Science; Aniko','2005','en');
const sorbianDress=book('Brunhilde Miehe','Der Tracht treu geblieben: Studien zum regionalen Kleidungsverhalten in der Lausitz','Bautzen: Domowina-Verlag','2003','de');
const catholicDress=online('Sorbischer Kulturtourismus e.V.','Katholische Tracht der Sorben','https://www.tourismus-sorben.com/katholische-tracht.html','de');
const references={
  'BG-FIG-08':[online('Славян Стоянов','Свастиката – забраненият символ, закодиран в шевиците','https://istoryavshevici.blogspot.com/2017/01/blog-post.html','bg',{site:'История в шевици',date:'2017-01-06'})],
  'BG-FIG-09':[online('A. Bezovska','Bulgarian embroideries and their symbols','https://old-news.bnr.bg/en/post/100132687/bulgarian-embroideries-and-their-symbols','en',{site:'Bulgarian National Radio',date:'2011'})],
  'BG-FIG-10':[online('Д. Семковска','Тайните послания на българските пафти','https://old-news.bnr.bg/post/101157456','bg',{site:'Българско национално радио',date:'2019'})],
  'BG-FIG-22':[online('Darik','Осмата хоротека в Бранище с амбицията за най-голямото добруджанско хоро','https://darik.bg/osmata-horoteka-v-braniste-s-ambiciata-za-nai-golamoto-dobrudzansko-horo','bg',{date:'2022'})],
  'BG-FIG-23':[online('Кирил Асенов','Танцова формация „Заря“ – шопски костюм','https://www.balkanfolk.com/bg/gallery.php?id=162&picid=1959','bg',{site:'Balkanfolk',date:'2012-06-12'})],
  'BG-FIG-24':[online('DarikNews','На Коледа земята трепти в ритъма на ямболския коледарски буенек','https://dariknews.bg/regioni/sliven/na-koleda-zemiata-trepti-v-rityma-na-iambolskiia-koledarski-buenek-2069056','bg',{date:'2017'})],
  'DE-FIG-01':[
    online('Trachtenkulturberatung des Bezirks Schwaben','Trachtenlandschaft Bayerisch-Schwabens','https://trachten.bezirk-schwaben.de/trachten-in-schwaben/trachtenregionen/','de',{section:'a'}),
    online('Klaus Rosnau','Figure Bremer Costume 1650','http://klausrosnau.de/tracht1.htm','en',{section:'b'}),
    online('Heimatverband Mecklenburg-Vorpommern','Volkstrachten aus Mecklenburg und Pommern','https://www.heimatverband-mv.de/unsere-themen/trachten-und-tanz/volkstrachten-in-mecklenburg-und-vorpommern.html','de',{section:'c',passage:'Die Mönchguter Tracht'})
  ],
  'DE-FIG-02':[
    {...book('Volker D. Laturell','Trachten in und um München: Geschichte – Entwicklung – Erneuerung','Buchendorfer Verlag','1998','de'),section:'a'},
    {...book('Tobias Appl, Johann Wax','Tracht im Blick: Die Oberpfalz packt aus','Verlag Friedrich Pustet','2016','de'),section:'b'},
    {...book('Luise Gerbing','Die Thüringer Trachten','Böhlau Verlag','1998','de'),section:'c'}
  ],
  'DE-FIG-03':[online('Spurwechsel','Die Tracht in München – Bayrisch zum Anziehen','https://www.spurwechsel-muenchen.de/muenchner-tracht/','de')],
  'DE-FIG-04A':[catholicDress], 'DE-FIG-04B':[catholicDress],
  'DE-FIG-05':[book('Jan Meschgang, Lotar Balke','Die Tracht der katholischen Sorben','Bautzen. Sorbische Volkstrachten, Bd. 2','1984','de')],
  'DE-FIG-06':[sorbianDress], 'DE-FIG-07':[sorbianDress], 'DE-FIG-08':[sorbianDress],
  'DE-FIG-09':[catholicDress],
  'DE-FIG-10':[book('Erich Krawc-Schneider, Lotar Balke','Die Tracht der Sorben um Hoyerswerda','Bautzen. Sorbische Volkstrachten','1983','de')],
  'DE-FIG-11':[online('Folkloretanzensemble „Thea Maass“','Auftritt beim diesjährigen churfürstlichen Weinbergfest in Hoflößnitz','https://tu-te.de/auftritt-beim-diesjaehrigen-churfuerstlichen-weinbergfest-in-hofloessnitz/','de')],
  'DE-FIG-12':[online('Folkloreensemble „Richard Wossidlo“','Folkloreensemble','http://www.folklore-ribnitz.de/Folklore/index.html','de')],
  'DE-FIG-13':[online('Deutsche Digitale Bibliothek','XVG2MKQPRNCTEQTDQ22GIEFO5NCHKINT','https://www.deutsche-digitale-bibliothek.de/item/XVG2MKQPRNCTEQTDQ22GIEFO5NCHKINT',undefined,{section:'4DCulture 所列数字馆藏标识'})],
  'GR-FIG-07':[online('enikos.gr','25η Μαρτίου: Η στρατιωτική παρέλαση μέσα από 13 συγκλονιστικές ΦΩΤΟ','https://www.enikos.gr/society/25i-martiou-i-stratiotiki-parelasi-mesa-apo-13-sygklonistikes-pho/1549880/','el')],
  'GR-FIG-08':[online('PameMegara','Ο χορός της Τράτας','https://pamemegara.gr/ethima-ke-paradosis/o-choros-tis-tratas/','el')],
  'GR-FIG-09':[online('Μηχανή του Χρόνου','Πυρρίχιος. Ο πολεμικός χορός των αρχαίων Ελλήνων που χόρεψαν οι μυθικοί δαίμονες Κουρήτες για να σώσουν τον νεογέννητο Δία από τα χέρια του Κρόνου. Διασώθηκε από τους Πόντιους','https://www.mixanitouxronou.gr/pirrichios-o-polemikos-choros-ton-archeon-ellinon-pou-chorepsan-i-mithiki-demones-kourites-gia-na-sosoun-ton-neogennito-dia-apo-ta-cheria-tou-kronou-diasothike-apo-tous-pontious-pou-ton-chorevoun-o/','el')],
  'GR-FIG-10':[online('Katerina El Raheb, Michele Buccoli, Massimiliano Zanoni, Akrivi Katifori, Aristotelis Kasomoulis, Augusto Sarti, Yannis Ioannidis','Towards a general framework for the annotation of dance motion sequences','https://doi.org/10.1007/s11042-022-12602-y','en',{site:'Multimedia Tools and Applications, 82, 3363–3395',date:'2022-07-04',documentType:'J/OL'})],
  'GR-FIG-11':[online('Lori Kougioumtzian, Katerina El Raheb, Akrivi Katifori, Maria Roussou','Blazing fire or breezy wind? A story-driven playful experience for annotating dance movement','https://doi.org/10.3389/fcomp.2022.957274','en',{site:'Frontiers in Computer Science, 4, 957274',date:'2022-09-23',documentType:'J/OL'})],
  'PT-ABELHEIRA':[online('Emigdio Freitas','Lavradeiras da Abelheira','https://hemerotecadigital.cm-lisboa.pt/OBRAS/IlustracaoPort/1919/N709/N709_master/N709.pdf#page=1','pt',{site:'Ilustração Portugueza, 2.ª série, n.º 709',date:'1919-09-22',documentType:'J/OL'})],
  'PT-FIG-WEDDING-DANCE':[online('Pieter Bruegel the Elder','The Wedding Dance','https://dia.org/collection/wedding-dance/35573','en',{site:'Detroit Institute of Arts',date:'1566',section:'30.374'})]
};

export function plateCredits(key){
  const rows=/^BG-FIG-0[1-7]$/.test(key)?[bulgarianCostumes]:references[key]||[];
  return rows.map(reference=>({...reference}));
}
