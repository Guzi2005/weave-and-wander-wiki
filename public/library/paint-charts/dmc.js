// Mouliné Spécial 117MC · DMC France，2026-12-26。
// 依官网选色器的色系及组内顺序，收录有法文名称的线号（含暂时缺货的 632）。
// 色系的色值只代表分组，不能替代线样。3685 的 swatch 为空。
const groups={
  Gris:[
    ["01","Etain pur"],["02","Etain oxydé"],["03","Souris"],["04","Bitume mouillé"],
    ["168","Souris de ville gris"],["169","Etain"],["27","Gris de lin"],["3022","Gris éléphant"],
    ["3023","Feutre gris"],["3024","Falaise"],["3072","Gris pierre ponce"],["317","Acier"],
    ["318","Granit gris"],["3747","Bleu glacier nacré"],["3861","Taupe clair"],["413","Fer"],
    ["414","Plomb"],["415","Chrome"],["451","Petit gris"],["452","Gris pigeon"],
    ["453","Gris tourterelle"],["53","Nocturne ombré"],["535","Galet"],["644","Chanvre"],
    ["647","Gris rocher"],["648","Poivre blanc"]
  ],
  Beige:[
    ["05","Soie brute"],["06","Velouté de cèpes"],["07","Bois flotté"]
  ],
  Brun:[
    ["08","Cuir tanné"],["09","Brun Bismarck"],["105","Boiseries ombrées"],["167","Praliné"],
    ["300","Acajou"],["301","Écureuil"],["3032","Lin bistre"],["3033","Beige flanelle"],
    ["3045","Café au lait"],["3046","Seigle"],["3047","Bouleau"],["3064","Beige foncé"],
    ["355","Brun rouge"],["356","Terre cuite rosé"],["370","Vert herbes de Provence"],["371","Vert steppe"],
    ["372","Vert cardamome"],["3771","Sable rose"],["3772","Marron glacé"],["3774","Rosée des prés"],
    ["3777","Cuir Rouge"],["3778","Or rose"],["3779","Rose bruni"],["3782","Gingembre"],
    ["3790","Ecorce"],["3826","Marron doré"],["3828","Chêne"],["3829","Terre docre"],
    ["3830","Tuile"],["3857","Cuivre rouge"],["3858","Brun rosé"],["3859","Glaise"],
    ["3860","Taupe foncé"],["3862","Lama"],["3863","Loutre"],["3864","Laine de vigogne"],
    ["400","Marron"],["407","Argile"],["420","Noisette"],["422","Chêne clair"],
    ["433","Chocolat"],["434","Brun cigare"],["435","Tabac"],["436","Teddy"],
    ["437","Camel"],["543","Coquillage"],["610","Brun Castor"],["611","Sisal"],
    ["612","Jute"],["613","Ficelle"],["632","Cacao"],["677","Sable"],
    ["680","Fennec"],["69","Acajou ombré"],["729","Miel"],["738","Sahara"],
    ["739","Dune"],["754","Beige rosé"],["758","Aube rose"],["779","Sépia"],
    ["780","Châtaignier"],["782","Osier"],["801","Vison"],["829","Badiane"],
    ["830","Vert chêne liège"],["831","Vert bronze"],["832","Vert bronze clair"],["833","Laiton"],
    ["834","Tisane verte"],["838","Bois foncé"],["839","Brun racine"],["840","Lièvre"],
    ["841","Daim"],["842","Cordage beige"],["869","Café"],["898","Furet"],
    ["938","Clou de girofle"],["945","Fond de teint"],["948","Plume rose"],["950","Beige"],
    ["951","Beige cachemire"],["975","Châtaigne"]
  ],
  Jaune:[
    ["10","Pâte d'amande"],["11","Euphorbe"],["111","Savane brûlée ombrée"],["12","Absinthe"],
    ["165","Vert tilleul"],["166","Vert absinthe"],["17","Limonite"],["18","Mirabelle"],
    ["307","Citron"],["3078","Jaune pâle"],["3819","Vert anis"],["3820","Maïs"],
    ["3821","Mangue Jaune"],["3822","Camomille"],["3823","Ivoire"],["444","Jaune vif"],
    ["445","Soufre"],["472","Bourgeon vert"],["726","Jaune mimosa"],["727","Litchee"],
    ["728","Houblon"],["90","Jaune soleil ombré"]
  ],
  Orange:[
    ["106","Mercurochrome ombré"],["19","Terre de Provence"],["20","Surimi"],["3341","Pêche"],
    ["352","Saumon"],["3776","Nougatine"],["3825","Mangue"],["3827","Hêtre"],
    ["3852","Paillettes"],["3853","Cuivre"],["3854","Epices"],["3855","Vent de sable orangé"],
    ["3856","Chamois"],["402","Poterie"],["51","Orange citrouille ombré"],["676","Savane"],
    ["721","Papaye orange"],["722","Crevette"],["725","Jaune bouton dor"],["740","Orange"],
    ["741","Mandarine"],["742","Clémentine"],["743","Jaune de Naples"],["744","Jaune pamplemousse"],
    ["745","Jaune banane"],["783","Vieil or"],["922","Terracotta\r"],["970","Orange fluo"],
    ["972","Jaune curry"],["973","Jonquille"],["976","Muscade"],["977","Caramel"]
  ],
  Rouge:[
    ["107","Rose passion ombrée"],["115","Rouge opéra ombré"],["150","Framboise"],["21","Rouge de Bourgogne"],
    ["22","Poudre d'alizarine"],["221","Rouge de Mars"],["304","Rouge laque de Chine"],["309","Rose framboise écrasée"],
    ["321","Rouge Carmin"],["326","Rouge rubis"],["3328","Baies roses"],["3340","Abricot"],
    ["3350","Framboise glacée"],["347","Rouge égyptien"],["349","Piment"],["350","Vermillon"],
    ["351","Corail"],["3685","Ronce"],["3705","Rouge clair"],["3801","Rouge tulipe"],
    ["3831","Fraise des bois"],["3832","Fraise"],["498","Rouge-baiser"],["600","Rose Radis "],
    ["601","Rose impatience"],["606","Rouge vif"],["608","Coquelicot"],["666","Rouge écarlate"],
    ["720","Rouille"],["777","Rouge lie de vin"],["814","Rouge vin"],["815","Cerise noire"],
    ["816","Fruits rouges"],["817","Rouge japonais"],["891","Rose géranium"],["892","Dahlia rose"],
    ["893","Dahlia rose"],["900","Safran"],["902","Grenat"],["918","Brun Palissandre"],
    ["919","Brun tomette"],["920","Ocre terre de Sienne"],["921","Ocre toscane"],["946","Feu"],
    ["947","Soleil couchant"],["99","Rose Redouté ombré"]
  ],
  Bleu:[
    ["121","Bleu Cyclades ombré"],["157","Bleu doux"],["158","Bleu outremer"],["159","Ciel orageux"],
    ["160","Bleu orage"],["161","Cendre bleue"],["162","Eau bleutée"],["28","Fluorine"],
    ["311","Bleu polaire foncé"],["312","Bleu nuit"],["322","Bleu de Delft"],["3325","Bleu d'azur"],
    ["334","Indigo clair"],["336","Bleu indigo"],["341","Bleu hortensia"],["3750","Bleu pétrole foncé"],
    ["3752","Bleu porcelaine clair"],["3753","Bleu clair de lune"],["3755","Bleu pastel"],["3760","Bleu fjord"],
    ["3761","Aigue-marine bleue"],["3765","Bleu canard"],["3766","Bleu vert"],["3768","Tempête"],
    ["3799","Gris anthracite"],["3807","Campanule bleue"],["3808","Bleu pétrole"],["3809","Grotte marine"],
    ["3810","Bleu de Perse"],["3811","Cascade bleue"],["3838","Bleu chardon"],["3839","Bleu méditerranée"],
    ["3840","Fleur de lin bleue"],["3841","Bleu igloo"],["3842","Bleu de Prusse"],["3843","Bleu piscine"],
    ["3844","Lagon"],["3845","Turquoise"],["3846","Bleu navajo"],["500","Vert lierre"],
    ["517","Grand bleu"],["518","Bleu Nattier"],["519","Embruns bleutés"],["597","Banquise bleue"],
    ["598","Lagune turquoise"],["67","Bleu layette ombré"],["747","Brume de mer bleue nacrée"],["775","Pluie d'été bleue"],
    ["791","Lapis"],["792","Bleu de Chine"],["793","Bleuet"],["794","Bleu layette"],
    ["796","Bleu de Sèvres"],["797","Bleu de France"],["798","Bleu de cobalt"],["799","Bleu horizon"],
    ["800","Bleu ciel"],["803","Encre bleue"],["807","Marée turquoise"],["809","Grotte marine"],
    ["813","Bleu gauloise"],["820","Bleu marine"],["824","Bleu océan"],["825","Bleu Gentiane"],
    ["826","Bleu touareg"],["827","Bleu myosotis"],["828","Air marin"],["93","Bleuet ombré"],
    ["930","Ardoise grise"],["931","Bleu gris"],["932","Mouette bleutée"],["995","Bleu caraïbes"],
    ["996","Bleu des mers du Sud"]
  ],
  Vert:[
    ["125","Vert printemps ombré"],["13","Wasabi"],["14","Fruit d'Hellébore"],["15","Vert charme"],
    ["16","Chartreuse"],["163","Vert eucalyptus"],["164","Vert pistache"],["3011","Vert artichaut"],
    ["3012","Vert du marais"],["3013","Vert résine"],["3051","Vert Olivier"],["3052","Vert cendré"],
    ["3053","Vert tweed"],["319","Ombre verte"],["320","Vert fougère"],["3345","Vert menthe"],
    ["3346","Vert du Tyrol"],["3347","Vert scarabée"],["3348","Vert coeur de laitue"],["3362","Vert figuier"],
    ["3363","Vert romarin"],["3364","Vert sauge"],["367","Laurier vert"],["368","Vert Nil"],
    ["369","Vert pousse de bambou"],["3781","Fer forgé"],["3787","Loup Gris"],["3812","Vert Véronèse"],
    ["3813","Vert lichen"],["3814","Vert épicéa"],["3815","Vert amandier"],["3816","Vert sapin"],
    ["3817","Vert peuplier"],["3818","Brocoli"],["3847","Vert chinois"],["3848","Vert canard"],
    ["3849","Vert Turquoise"],["3850","Emeraude"],["3851","Eclat d'émeraude"],["469","Vert mousse dorée"],
    ["470","Vert olive"],["471","Vert estragon"],["501","Vert étang"],["502","Vert amande"],
    ["503","Thym vert"],["505","Vert pinède"],["520","Vert de gris"],["522","Vert treillis"],
    ["523","Cendre verte"],["524","Vert galet"],["561","Vert cyprès"],["562","Malachite"],
    ["563","Vert Céladon"],["564","Vert malachite clair"],["580","Vert cactus"],["581","Vert criquet"],
    ["640","Pavé gris"],["642","Gris terre d'ombre"],["645","Renne gris"],["646","Fumée grise"],
    ["699","Fruits Confits"],["700","Vert prairie"],["701","Vert gazon"],["702","Vert brin dherbe"],
    ["703","Vert printemps"],["704","Citron vert"],["730","Kaki"],["732","Mordoré"],
    ["733","Vert doré"],["734","Olive cassée"],["772","Vert céleri"],["822","Cotonnade"],
    ["890","Vert Forêt noire"],["895","Vert bouteille"],["904","Avocat"],["905","Vert perruche"],
    ["906","Vert pomme"],["907","Granny smith"],["909","Vert Noël"],["910","Vert anglais"],
    ["911","Vert golf"],["912","Vert menthe à l'eau"],["913","Vert jade"],["92","Vert feuillage ombré"],
    ["924","Perle de Tahiti"],["926","Gris vert"],["927","Huître"],["928","Coquille d'huître"],
    ["934","Vert algue"],["935","Vert sous-bois"],["936","Vert mousse de chêne"],["937","Vert mousse"],
    ["94","Vert mousse ombré"],["943","Vert acidulé"],["954","Vert rizière"],["955","Vert pâle"],
    ["958","Vallée verte"],["959","Clair de Véronèse"],["964","Vert deau"],["966","Vert tendre nacré"],
    ["986","Vert buis"],["987","Vert basilic"],["988","Verveine"],["989","Vert fenouil"],
    ["991","Vert empire"],["992","Vert glacier"],["993","Vert clair"]
  ],
  Rose:[
    ["151","Rose guimauve"],["152","Vieux rose"],["223","Bois de rose"],["224","Peau rosée"],
    ["225","Peau de pêche"],["23","Fleur de pommier"],["3326","Rose églantine"],["335","Rose foncé"],
    ["3354","Rose hortensia"],["353","Rose des sables"],["3689","Pétale de rose"],["3706","Flamant rose"],
    ["3708","Rose Azalée"],["3712","Blush rose"],["3713","Quartz rose"],["3716","Rose pivoine"],
    ["3731","Poivre rose"],["3733","Rose trémière"],["3824","Chewing-gum"],["3833","Sorbet fraise"],
    ["48","Rose indien ombré"],["602","Verveine rose"],["603","Rose bonbon"],["604","Jacinthe rose"],
    ["605","Bouton de rose"],["760","Rose Grenadine"],["761","Rose Aurore"],["778","Rose poivré"],
    ["818","Rose poudré nacré"],["894","Rose"],["899","Fard à joue rose"],["956","Rose fluo"],
    ["957","Rose vif"],["961","Roseraie"],["962","Rose ancien"],["963","Rose dragée"],
    ["967","Flamant nacré"]
  ],
  Violet:[
    ["153","Lilas rose"],["154","Prune"],["155","Mauve"],["156","Lavande"],
    ["208","Pensée"],["209","Lilas"],["210","Parme"],["211","Violet de Parme clair nacré"],
    ["24","Sabline pourprée"],["25","Colchique"],["26","Callune"],["29","Moussaka"],
    ["30","Agathe"],["3041","Gris rosé"],["3042","Cendre de rose"],["31","Crépuscule"],
    ["315","Lilas fané"],["316","Bruyère"],["32","Brimbelle"],["327","Violet foncé"],
    ["33","Héliotrope"],["333","Violet"],["34","Orchidée"],["340","Glycine violette"],
    ["35","Violet d'évèque"],["3607","Rose indien"],["3608","Rhododendron rose"],["3609","Cyclamen"],
    ["3687","Vin de framboise"],["3688","Rose Pompadour"],["3721","Terre rose"],["3722","Bois de rose foncé"],
    ["3726","Granit rose"],["3727","Litchee"],["3740","Bois de violette"],["3743","Brume de rose"],
    ["3746","Iris"],["3802","Aubergine"],["3803","Bordeaux"],["3804","Rose Bengale"],
    ["3805","Fuschia"],["3806","OEillet de poète rose"],["3834","Raisin"],["3835","Violet pourpre"],
    ["3836","Fleur de thym parme"],["3837","Violet"],["52","Parfums de violette ombré"],["550","Cassis"],
    ["552","Violette"],["553","Améthyste violette"],["554","Violet pastel"],["718","Rose Magenta"],
    ["915","Bougainvillée"],["917","Rose magenta foncé"]
  ],
  Noir:[
    ["3021","Gris falaise"],["3031","Cachou"],["310","Noir"],["3371","Ebène"],
    ["823","Bleu myrtille"],["844","Lagon"],["939","Bleu sureau"]
  ],
  Blanc:[
    ["3756","Nuage bleu"],["3770","Coquille d'oeuf"],["3865","Edelweiss"],["3866","Blanc d'ail"],
    ["712","Crème"],["746","Vanille nacrée"],["762","Gris perle"],["819","Layette rose"],
    ["B5200","Lumière blanche nacrée"],["BLANC","Blanc"],["ECRU","Ecru"]
  ]
};

export const mouline={
  id:'mouline-special',brand:'DMC',lang:'fr',title:'Mouliné Spécial',model:'117MC-E',
  aliases:'刺绣线 绣线 十字绣 25号线 25番糸 棉线 W100B',
  source:'https://www.dmc.com/FR/fr/products/mouline-stranded-thread/mouline-special',
  shadeCard:'https://www.dmc.com/FR/fr/products/floss-color-card-mouline-pearl-cotton',
  product:'/library/paint-charts/dmc-product.jpg',
  workshop:['百褶裙配色','#/experience/skirt'],
  note:'按法国官网选色器分组，保留法文色名与完整线号。3685 Ronce 暂无线样图。',
  colors:Object.entries(groups).flatMap(([group,rows])=>rows.map(([code,name])=>({
    code,name,group,swatch:code==='3685'?null:'/library/paint-charts/dmc/'+code+'.jpg'
  })))
};
