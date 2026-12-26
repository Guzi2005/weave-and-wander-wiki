// Alternate fits on the printed sheet, before any further trimming in the editor.
// Piece, wearer, cutout top left (pixels), clockwise tilt (degrees).
const fittings={
  india:[
    ['turban','dolly',694,-21,-6],
    ['bonnet','dalim',148,571,-1],
    ['grey','dalim',177,833]
  ],
  egypt:[
    ['turban','dolly',182,69,-7],
    ['robe','dolly',131,317]
  ],
  italy:[
    ['hat','dolly',566,-70,3],
    ['scarf','beppo',137,624,2],
    ['guitar','dolly',555,222],
    ['costume','beppo',86,788]
  ],
  tyrol:[
    ['hat','hans',693,762,-3],
    ['bonnet','hans',725,722,4],
    ['hans-hat','dolly',78,-8,-5]
  ],
  spain:[
    ['juan-hat','dolly',80,38,-5],
    ['mantilla','juan',444,452,-4],
    ['hat','juan',439,431,4]
  ],
  france:[['ribbon','zouave',883,740,-6]],
  holland:[
    ['cap','hansie',132,592,87],
    ['hat','hansie',90,643,-6]
  ],
  scotland:[
    ['bonnet','mary',187,612,-16],
    ['hat','mary',112,596,6],
    ['right-shoe','mary',182,1199],
    ['left-shoe','mary',288,1198],
    ['costume','mary',140,897],
    ['dress','mary',148,904]
  ],
  ireland:[
    ['hat','peggy',717,682,6],
    ['cloak','peggy',707,749]
  ]
};

export function applyWorldFittings(plates){
  for(const page of plates){
    for(const [id,who,x,y,angle] of fittings[page.id]||[]){
      const piece=page.pieces.find(p=>p.id===id);
      (piece.fits??={})[who]={fit:[x,y,1,1],...angle?{angle}:{}};
    }
  }
}
