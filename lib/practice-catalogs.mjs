// Keep full archive descriptions and unrelated metadata out of the quiz.
export function practiceCatalogs(families,plates,entries,approved){
  return {
    motif:{
      families:families.map(({slug,title,tags,variants})=>({
        slug,title,tags,variants:variants.map(({name,number})=>({name,number}))
      })),
      plates:Object.fromEntries(Object.entries(plates).map(([key,{image,cover,cols,rows}])=>[key,{image,cover,cols,rows}]))
    },
    heritage:{entries:entries.map(({id,title,area,batch,year,category,protectionUnit})=>({
      id,title,area,batch,year,category,protectionUnit
    }))},
    approved:{approved}
  };
}
