import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const origin=process.argv[2]??"http://127.0.0.1:5174";
const candidate=process.argv.find(arg=>arg.startsWith("--candidata="))?.split("=")[1];
const browser=await chromium.launch({channel:"chromium"});
const reviewed={
  citadel:"Novas vistas próprias · fixar planta, volumes e coroamentos por patamar",
  hall:{
    prosperous:"Novas vistas próprias · manter duas águas com contagens distintas de lucarnas, janelas e estandartes",
    noble:"Novas vistas próprias · fixar torre, entrada e relação com a praça",
    royal:"Novas vistas próprias · fixar torre, entrada e relação com a praça",
    imperial:"Novas vistas próprias · fixar torre, entrada e relação com a praça",
  },
  monument:"Novas vistas próprias · fixar faces, inscrição e guarda do pedestal",
  "bronze-statue":"Nova vista · cavalo e pedestal orientam o monumento",
  aqueduct:"Perspectiva · calibrar o eixo do canal e o perfil dos apoios no lote 3 × 1",
  house:{royal:"Nova vista · falta o verso da casa"},
  guildhall:{prosperous:"Perspectiva · candidato de verso altera o volume do frontão e repete o alpendre"},
  forge:{prosperous:"Perspectiva · conferir a mesma implantação nas duas frentes"},
  market:{prosperous:"Nova vista · galpão aberto e mercado de alvenaria são projetos diferentes"},
  fountain:{rustic:"Nova vista · cobertura e balde têm lados fixos",noble:"Nova vista · brasão e floreiras têm lados fixos"},
  "marble-fountain":{rustic:"Nova vista · cerca aberta em faces específicas"},
  stall:"Nova vista · exposição de mercadorias só pela frente",
  crop:"Nova vista · sulcos ou galpão orientam o lote",
  orchard:{
    rustic:"Perspectiva · conferir a base e o eixo do canal",
    noble:"Perspectiva · recalibrar frente e verso para o mesmo ângulo de base e do canal",
    royal:"Perspectiva · a vista traseira altera a base e acrescenta uma travessa ao canal",
    imperial:"Perspectiva · a vista traseira altera a inclinação da base e acrescenta uma travessa ao canal",
  },
  quarry:{
    rustic:"Nova vista · guindaste e escavação assimétricos",
    noble:"Nova vista · o verso desloca a escadaria e fecha o recorte da escavação",
    royal:"Nova vista · a escadaria deixa de ligar a cava à galeria e reaparece na fachada traseira",
    imperial:"Nova vista · os degraus de acesso à cava reaparecem como escada externa para as arcadas",
  },
  plaza:"Perspectiva · conferir braços e acessos com o eixo viário",
  garden:"Perspectiva · conferir a escala entre canteiros e pavilhões",
  "formal-garden":"Perspectiva · conferir o plano do piso e os portais",
  well:"Nova vista · manivela, cobertura ou brasões orientam a peça",
  bank:{prosperous:"Nova vista · falta o verso do banco"},
  warehouse:{prosperous:"Nova vista · falta o verso do armazém"},
  hospital:{prosperous:"Nova vista · falta o verso do hospital"},
  temple:{prosperous:"Nova vista · falta o verso da nave"},
  cathedral:"Novas vistas próprias · torre e nave de edifício monumental",
  palace:"Novas vistas próprias · alas e pátio de edifício monumental",
  embassy:{prosperous:"Nova vista · falta o verso da embaixada"},
  noblehouse:{prosperous:"Nova vista · falta o verso da mansão"},
  mill:{prosperous:"Perspectiva · o verso novo acerta a cobertura e as pás, mas ainda altera a altura na largura calibrada"},
  sawmill:{prosperous:"Nova vista · candidato repete a frente com a máquina no mesmo vão"},
  university:{rustic:"Perspectiva · duas imagens repetem o lado do pátio",prosperous:"Nova vista · falta o verso do pátio"},
  barracks:"Perspectiva · pátio e torres mudam entre as imagens",
  theater:"Perspectiva · conferir arquibancada, palco e fundação antes de parear",
  library:{rustic:"Nova vista · salão de leitura com face definida",prosperous:"Perspectiva · o segundo verso acerta a quina, mas alarga o volume e altera a cumeeira do salão",noble:"Nova vista · salão de leitura com face definida",royal:"Nova vista · salão de leitura com face definida",imperial:"Nova vista · salão de leitura com face definida"},
  infirmary:"Nova vista · fachada de atendimento tem face definida",
  port:{rustic:"Perspectiva · confirmar o cais e o acesso pela água",prosperous:"Perspectiva · confirmar o cais e o acesso pela água",royal:"Perspectiva · o candidato interrompe a plataforma de madeira junto à fachada"},
  granary:"Nova vista · escada e acesso orientam o celeiro",
  watchtower:{
    rustic:"Nova vista · bandeira e acesso têm lados fixos",
    imperial:"Nova vista · o candidato desloca a janela do corpo principal para a quina",
  },
};
const reviewFor=(kind,luxury)=>{
  const review=reviewed[kind];
  return typeof review==="string"?review:review?.[luxury]??"Triagem pendente";
};
const productionGroups=[
  ["Residências",["house","townhouse","noblehouse"]],
  ["Comércio e oficinas",["market","stall","tavern","forge","guildhall","warehouse","granary","sawmill","mill","quarry","bank"]],
  ["Edifícios cívicos médios",["hall","library","infirmary","hospital","university","temple","embassy","barracks","theater","watchtower"]],
  ["Monumentais",["citadel","palace","cathedral","monument","bronze-statue"]],
];
const productionGroup=kind=>productionGroups.find(([,kinds])=>kinds.includes(kind))?.[0]??"Paisagem e infraestrutura";
try {
  const page=await browser.newPage();
  await page.goto(origin+"/campanha-25d.html?playtest=novo");
  const catalog=await page.evaluate(async ()=>{
    const {buildingFamilies}=await import("/prototype/buildingCatalog.ts");
    const {loadArt,pieceArtKey}=await import("/prototype/landscape.ts");
    const {luxuryLevels,name:names}=await import("/prototype/valley.ts");
    const {campaignSpriteSet,paintedPiece}=await import("/prototype/campaignPainted.ts");
    const art=await loadArt();
    const {buildingRule}=await import("/prototype/buildingCatalog.ts");
    return buildingFamilies.map(({variants,category})=>({
      category,
      variants:variants.map(kind=>({
        kind,label:names[kind],unlock:buildingRule(kind).unlock,tiers:Object.entries(luxuryLevels).map(([luxury,label])=>{
          const piece={kind,luxury,x:0,y:0,facing:0};
          const set=campaignSpriteSet(piece);
          if(set){
            const views=set.views.map(view=>view.asset.slice(1));
            const family=kind+"/"+set.luxury;
            return {luxury,label,family,views,authoredFor:set.luxury,reuse:set.reuse,mirrored:set.views.some(view=>view.mirror)};
          }
          const modularBridge=paintedPiece(piece,{x:4,y:1},art).bridgeLuxury===luxury;
          return {luxury,label,modularBridge,views:[0,1].map(facing=>{
            const key=pieceArtKey({...piece,facing},art);
            return art[key]?key:undefined;
          })};
        }),
      })),
    }));
  });
  assert.equal(catalog.length,30);
  for(const entry of catalog)assert.ok(entry.variants.every(variant=>variant.tiers.length===5));
  const variants=catalog.flatMap(family=>family.variants);
  const packs=new Map();
  for(const {kind,tiers} of variants)for(const tier of tiers){
    if(tier.family){packs.set(tier.family,tier);continue;}
    assert.ok(tier.views.every(Boolean),kind+" · "+tier.label);
  }
  const files=new Set([...packs.values()].flatMap(tier=>tier.views));
  for(const path of files){
    const response=await page.request.get((candidate??origin)+"/"+path);
    assert.ok(response.ok()&&response.headers()["content-type"]?.includes("image"),path);
  }
  const rows=catalog.flatMap(({category,variants},index)=>variants.map(({kind,label,unlock,tiers})=>
    "| "+(index+1)+" | "+category+" | "+(label??kind)+" | "+tiers.find(tier=>tier.luxury===unlock).label+" | "+tiers.map(tier=>{
      if(tier.family){
        const images=[...new Set(tier.views)].map(path=>"`"+path.split("/").at(-1)+"`");
        const mode=tier.reuse==="paired"?"2 imagens + reflexos":tier.reuse==="symmetric"?
          (tier.mirrored?"1 imagem simétrica + reflexo":"1 imagem simétrica"):"4 imagens próprias";
        return "**4 giros** · "+mode+(tier.authoredFor===tier.luxury?"":" de outro patamar")+" · "+images.join(" / ");
      }
      if(tier.modularBridge)return "**Ponte modular** · 2 eixos de travessia";
      return reviewFor(kind,tier.luxury)+" · "+[...new Set(tier.views)].map(id=>"`"+id+"`").join(" / ");
    }).join(" | ")+" |"));
  const tiers=variants.flatMap(entry=>entry.tiers);
  const count=tiers.filter(tier=>tier.family).length;
  const multiple=catalog.filter(family=>family.variants.length>1);
  const additional=variants.length-catalog.length;
  const belowUnlock=variants.reduce((sum,variant)=>sum+variant.tiers.findIndex(tier=>tier.luxury===variant.unlock),0);
  const playable=variants.flatMap(variant=>variant.tiers.slice(variant.tiers.findIndex(tier=>tier.luxury===variant.unlock)));
  const playableReview={};
  const productionQueue=new Map();
  for(const variant of variants){
    const first=variant.tiers.findIndex(tier=>tier.luxury===variant.unlock);
    for(const tier of variant.tiers.slice(first)){
      if(tier.family||tier.modularBridge)continue;
      const status=reviewFor(variant.kind,tier.luxury).split(" · ")[0];
      playableReview[status]=(playableReview[status]??0)+1;
      const group=productionQueue.get(status)??new Map();
      const work=group.get(variant.kind)??{label:variant.label,levels:[]};
      work.levels.push(tier.label);
      group.set(variant.kind,work);
      productionQueue.set(status,group);
    }
  }
  const completeFamilies=catalog.filter(family=>family.variants.every(variant=>variant.tiers.every(tier=>tier.family)));
  const shared=variants.filter(entry=>new Set(entry.tiers.map(tier=>tier.views[0])).size<5).map(entry=>entry.kind);
  const body=[
    "# Inventário de arte da campanha 2.5D",
    "",
    "O catálogo do jogo resolve "+catalog.length+" famílias, "+variants.length+" variantes funcionais e "+tiers.length+" combinações de variante e patamar.",
    "A conta original tem "+catalog.length+" × 5 = "+catalog.length*5+" células de família e patamar. "+multiple.length+" famílias têm uma segunda construção funcional. Elas acrescentam "+additional+" × 5 = "+additional*5+" células. As duplas são "+multiple.map(family=>family.variants.map(variant=>variant.label).join(" e ")).join(", ")+".",
    "O inventário inclui "+belowUnlock+" células abaixo do patamar mínimo de desbloqueio da peça. A contagem mede a resolução de arte no catálogo. As regras da campanha determinam quais peças o jogador pode construir.",
    "A campanha usa "+packs.size+" conjuntos com quatro giros em "+count+" combinações e "+files.size+" arquivos únicos nesses conjuntos. A validação confirma que os arquivos são servidos pelo localhost.",
    "Nas "+playable.length+" células a partir do patamar de desbloqueio, "+playable.filter(tier=>tier.family).length+" têm quatro giros ativos. Famílias com os cinco patamares ativos para todas as suas construções: "+(completeFamilies.map(family=>family.variants.map(variant=>variant.label).join(" e ")).join(", ")||"nenhuma")+".",
    "Há "+playable.filter(tier=>tier.modularBridge).length+" combinações de ponte modular com dois eixos de travessia. A geometria acompanha os lotes e as margens e tem contagem própria.",
    Object.keys(playableReview).length
      ? "Pendências nas células utilizáveis: "+Object.entries(playableReview).map(([status,count])=>count+" em "+status.toLowerCase()).join(", ")+"."
      : "Todas as combinações utilizáveis têm quatro giros ou travessia modular.",
    "Quatro giros significa que o conjunto está ativo e os arquivos foram verificados. Nova vista registra a arte que falta. Perspectiva registra incompatibilidade ou conferência geométrica prioritária. Triagem pendente reserva o julgamento para o próximo lote. As células abertas mantêm a arte legada indicada.",
    "",
    "Variantes que reutilizam a mesma frente entre patamares incluem "+shared.map(kind=>"`"+kind+"`").join(", ")+".",
    "",
    "| Família | Categoria | Construção | Desbloqueio | Rústico | Próspero | Nobre | Real | Imperial |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## Lotes para as combinações utilizáveis pendentes",
    "",
    "Cada linha é trabalhada como lote de patamares da mesma construção. Os motivos e os arquivos de referência ficam na matriz.",
    "",
    ...[...productionQueue].flatMap(([status,group])=>[
      "### "+status,"",
      ...[...productionGroups.map(([label])=>label),"Paisagem e infraestrutura"].flatMap(label=>{
        const works=[...group].filter(([kind])=>productionGroup(kind)===label);
        return works.length?["#### "+label,"",...works.map(([,work])=>"- **"+work.label+"** · "+work.levels.join(", ")),""]:[];
      }),
    ]),
  ].join("\n");
  if(!candidate)await writeFile(new URL("../docs/VALE_INVENTARIO_ARTE_25D.md",import.meta.url),body,"utf8");
  console.log(JSON.stringify({families:catalog.length,variants:variants.length,tiers:tiers.length,packs:packs.size,covered:count,files:files.size,shared}));
}finally {
  await browser.close();
}
