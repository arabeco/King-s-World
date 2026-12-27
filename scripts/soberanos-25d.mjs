import assert from "node:assert/strict";

const strategies={
  comerciante:{towns:5, mandates:[["mira","welfare"],["victor","trade"],["maelis","supply"],["tomas","balanced"],["talia","trade"]],
    districts:[["market","stall","library"],["market","market","stall","plaza","monument"],["crop","crop","mill","granary"],["forge","guildhall"],["market","stall","bank"]],
    later:["trade","civic"],legacy:[1],discovery:["survey","cross",1]},
  produtor:{towns:4,mandates:[["maelis","supply"],["tomas","balanced"],["mira","welfare"],["elara","welfare"]],
    districts:[["crop","crop","mill","granary","market"],["forge","forge","guildhall","market","warehouse"],["crop","orchard","mill","library"],["infirmary","market"]],
    later:["trade","gardens"],legacy:[],discovery:null},
  patrono:{towns:4,mandates:[["mira","welfare"],["elara","welfare"],["maelis","supply"],["victor","trade"]],
    districts:[["market","library","monument","plaza","theater"],["library","plaza","monument"],["crop","crop","mill","formal-garden"],["theater","library","monument","plaza"]],
    later:["civic","gardens"],legacy:[0,1,3],discovery:["relic","cross",0]},
  explorador:{towns:4,mandates:[["mira","welfare"],["victor","trade"],["maelis","supply"],["elara","welfare"]],
    districts:[["market","barracks","library","monument"],["market","forge","monument"],["crop","crop","mill","orchard","monument"],["barracks","plaza","library"]],
    later:["civic","trade"],legacy:[0],discovery:["relic","document",2]},
  protetor:{towns:3,mandates:[["elara","welfare"],["mira","welfare"],["maelis","supply"]],
    districts:[["market","library","hospital","formal-garden","aqueduct"],["market","hospital","infirmary","formal-garden","aqueduct"],["crop","crop","mill","orchard","hospital","formal-garden","aqueduct"]],
    later:["gardens","civic"],legacy:[],discovery:null},
};

const milestones=[7,30,90,365];
const round=value=>Math.round(value*100)/100;
const optionalVoyages={
  produtor:[["spring","survey","cross",2],["abbey","relic","cross",1]],
  patrono:[["abbey","survey","document",1]],
  explorador:[["spring","survey","document",2],["abbey","relic","cross",1]],
  protetor:[["spring","survey","document",1]],
};

export function compareSovereigns({game,seed,start,dayMs,found,buildTo,adapt=false,cadence=3,adaptationDay=45,afterImperialExploration=false,paveOnRoyal=false}){
  const reigns=Object.fromEntries(Object.entries(strategies).map(([name,strategy])=>[name,play(name,strategy)]));
  assert.ok(Object.values(reigns).every(reign=>reign.samples.length===milestones.length));
  assert.equal(new Set(Object.values(reigns).map(reign=>JSON.stringify(reign.samples.at(-1).cities.map(city=>city.buildings)))).size,5);
  if(adapt&&cadence===3&&adaptationDay===45){
    assert.ok(Object.values(reigns).every(reign=>reign.samples.at(-1).rank==="imperial"&&reign.projects.length>0));
    assert.ok(reigns.comerciante.trade.some(decision=>decision.kind==="market"&&decision.route===1));
    assert.ok(reigns.comerciante.ascensions.at(-1).routes.includes("regional-trade"));
    assert.ok(reigns.produtor.ascensions.at(-1).routes.includes("regional-production"));
    assert.ok(reigns.patrono.ascensions.at(-1).routes.includes("regional-heritage"));
    assert.equal(reigns.explorador.samples.at(-1).discovery.object,"inscription");
    assert.equal(reigns.protetor.samples.at(-1).cities.length,3);
    assert.deepEqual(reigns.protetor.ascensions.at(-1).routes,["three-cities"]);
    if(afterImperialExploration){
      assert.equal(reigns.produtor.samples.at(-1).discoveries.spring.object,"irrigation");
      assert.equal(reigns.patrono.samples.at(-1).discoveries.abbey.object,"folio");
      assert.equal(reigns.explorador.samples.at(-1).discoveries.abbey.object,"matrix");
      assert.equal(reigns.protetor.samples.at(-1).discoveries.spring.object,"watershed");
    }
  }
  return {seed,adapt,cadence,adaptationDay,afterImperialExploration,paveOnRoyal,reigns};

  function play(name,strategy){
    return game.withValleyGeography(seed,()=>{
      const realm={...game.campaignOpening(seed),places:game.campaignPlaces([]),council:{},valleySeed:seed};
      const run={realm,state:game.newCampaign(start),foundations:[],works:[]};
      const ascensions=[],orders=[],trade=[],projects=[],samples=[],paving=[];
      const townTarget=adapt&&name==="comerciante"?4:strategy.towns;
      for(let day=0;day<=365;day++){
        const now=start+day*dayMs;
        if(day%cadence===0){
          run.state=game.settleCampaign(run.state,realm,now,true);
          if(realm.places.length<townTarget&&day>=realm.places.length*6)found(run,day);
          for(const [index,city] of realm.places.entries()){
            const [hero,priority]=strategy.mandates[index];
            run.state=game.inviteHero(run.state,hero);
            const saveForExpedition=adapt&&name==="comerciante"&&hero==="tomas"&&!run.state.adventure.discoveries.bridge;
            const governor=!saveForExpedition&&run.state.history.court[hero]?.invitedAt!==undefined&&run.state.adventure.order?.hero!==hero?hero:null;
            if(governor&&realm.council[city.id]?.governor!==governor)
              run.state=game.registerAppointment(run.state,city.id,governor);
            realm.council=game.updatePolicy(realm.council,city.id,{governor,priority,budget:0},realm.places);
            const plan={house:name==="protetor"?3:2,crop:1,garden:1,fountain:1};
            const focus={};
            for(const kind of strategy.districts[index])focus[kind]=(focus[kind]??0)+1;
            if(adapt&&day>=adaptationDay&&["royal","imperial"].includes(run.state.rank)){
              if(name==="comerciante"&&index>0)focus.infirmary=1;
              if(name==="comerciante"&&index===3)focus.market=1;
              if(name==="produtor"&&index<=1){focus.forge=2;focus.infirmary=1;}
              if(name==="explorador"){
                if(index===1)focus.infirmary=1;
                if(index===2)focus.library=1;
              }
            }
            for(const [kind,total] of Object.entries(focus))plan[kind]=Math.max(plan[kind]??0,total);
            for(const [kind,total] of Object.entries(plan))buildTo(run,city,kind,total,day);
          }
          if(["comerciante","produtor"].includes(name)&&run.state.rank!=="rustic"){
            for(const road of realm.roads.filter(road=>road.material==="earth")){
              if(name==="produtor"&&road.id!==realm.places[1]?.id)continue;
              if(adapt&&name==="comerciante"&&road.id===realm.places[1]?.id&&
                !(paveOnRoyal&&run.state.rank==="royal")&&!trade.some(decision=>decision.city===road.id&&decision.kind==="market"))continue;
              const paid=game.spend(run.state,game.pavementCost("earth","gravel"));
              if(!paid)continue;
              run.state=paid;
              paving.push({day,city:road.id,cost:game.pavementCost("earth","gravel")});
              realm.roads=realm.roads.map(item=>item===road?{...item,material:"gravel"}:item);
            }
          }
          if(strategy.discovery)explore(run,"bridge",strategy.discovery,day,orders);
          if(afterImperialExploration&&run.state.rank==="imperial"){
            const optional=(optionalVoyages[name]??[]).find(([id])=>!run.state.adventure.discoveries[id]?.showcase);
            if(optional){
              const [id,objective,choice,host]=optional;
              buildTo(run,realm.places[host],"monument",1,day);
              explore(run,id,[objective,choice,host],day,orders);
            }
          }
          const priorities=name==="comerciante"?["market","barter"]:name==="produtor"?["works","provisions"]:["fair","celebration"];
          for(const decision of game.mandateProposals(run.state,realm).filter(item=>priorities.includes(item.kind))){
            const next=game.approveMandate(run.state,realm,decision.cityId,decision.kind);
            if(next!==run.state)trade.push({day,city:decision.cityId,kind:decision.kind,cost:decision.cost,reward:decision.reward,
              route:game.realmEconomy(realm).find(stats=>stats.city.id===decision.cityId)?.routeQuality});
            run.state=next;
          }
          const economy=game.realmEconomy(realm);
          const quote=game.ascensionQuote(run.state,economy);
          const promoted=game.celebrateAscension(run.state,economy);
          if(promoted!==run.state){
            const routes=[];
            if(quote.qualified>=quote.cities)routes.push(...(quote.paths??[]).filter(path=>path.ready).map(path=>path.id));
            if(quote.specializedReady)routes.push(...quote.specialized.paths.filter(path=>path.ready).map(path=>"regional-"+path.id));
            if(quote.compact&&quote.compact.qualified>=quote.compact.cities)routes.push("three-cities");
            const investment={food:0,materials:0,gold:0};
            for(const cost of [...run.works.map(work=>game.buildingCosts[work.kind]),...paving.map(item=>item.cost),
              ...run.foundations.map(()=>game.foundationCost),...ascensions.map(item=>item.cost),quote.cost])
              for(const key of Object.keys(investment))investment[key]+=cost[key];
            ascensions.push({day,rank:promoted.rank,routes,cost:quote.cost,investment,
              works:run.works.length,roads:paving.length,decisions:trade.length});
          }
          run.state=promoted;
          if(run.state.rank==="imperial"&&day%12===0){
            for(const [index,city] of realm.places.entries()){
              for(const project of strategy.later){
                const finish=game.completeUrbanInvestment(run.state,realm.pieces,city,project);
                if(!finish)continue;
                run.state=finish.state;
                realm.pieces=finish.pieces;
                projects.push({day,city:city.name,project,count:finish.quote.targets.length});
                break;
              }
              if(strategy.legacy.includes(index))run.state=game.dedicateLegacy(run.state,game.realmEconomy(realm),city.id);
            }
          }
        }
        if(milestones.includes(day)){
          const state=game.settleCampaign(run.state,realm,now,false);
          const economy=game.realmEconomy(realm);
          const cities=economy.map(stats=>{
            const id=stats.city.id, city=game.cityStatus(state,stats);
            const buildings={};
            for(const piece of realm.pieces)if(game.buildingCosts[piece.kind]&&game.cellsOf(piece).every(cell=>game.contains(stats.city.bounds,cell)))
              buildings[piece.kind]=(buildings[piece.kind]??0)+1;
            return {name:stats.city.name,buildings,governor:realm.council[id]?.governor,mandate:realm.council[id]?.priority,
              residents:Math.floor(city.population+.0001),satisfaction:round(city.structuralSatisfaction),food:round(city.food-city.demand),
              materials:round(city.materials),gold:round(city.gold),route:stats.routeQuality,services:stats.serviceTypes,landmarks:game.landmarkTypes(state,stats)};
          });
          const quote=game.ascensionQuote(state,economy);
          const exhibits=Object.entries(state.adventure.discoveries).flatMap(([mission,record])=>{
            const stats=economy.find(entry=>entry.city.id===record.showcase);
            if(!stats)return [];
            const effects=game.exhibitProspect(state,stats,mission);
            return [{mission,object:record.object,city:stats.city.name,
              ...Object.fromEntries(Object.entries(effects).map(([name,value])=>[name,round(value)]))}];
          });
          samples.push({day,rank:state.rank,cities,stock:state.stock,legacies:[...state.legacyCities],
            decisions:trade.length,projects:projects.length,discovery:state.adventure.discoveries.bridge??null,
            discoveries:state.adventure.discoveries,exhibits,
            next:quote&&{qualified:quote.qualified,required:quote.cities,paths:quote.paths,compact:quote.compact,specialized:quote.specialized}});
        }
      }
      return {samples,ascensions,trade,orders,projects,paving};
    });
  }

  function explore(run,mission,[objective,choice,host],day,orders){
    const {realm}=run;
    const capital=realm.places[0];
    buildTo(run,capital,"barracks",1,day);
    const discovery=run.state.adventure.discoveries[mission];
    if(discovery){
      const destination=realm.places[host];
      if(destination&&!discovery.showcase)
        run.state=game.exhibitDiscovery(run.state,realm,mission,destination.id);
      return;
    }
    if(run.state.adventure.order){
      if(run.state.adventure.order.mission!==mission)return;
      const next=game.chooseInField(run.state,choice);
      if(next!==run.state)orders.push({day,mission,decision:choice});
      run.state=next;
      return;
    }
    run.state=game.recruitCrew(run.state,realm,objective==="relic"&&choice==="cross"?"guard":"scouts");
    run.state=game.inviteHero(run.state,"talia");
    run.state=game.inviteHero(run.state,"tomas");
    const hero=game.freeHeroes(run.state,realm).find(id=>id==="talia"||id==="tomas");
    if(!hero)return;
    const next=game.launchJourney(run.state,realm,mission,capital.id,hero,
      objective==="relic"&&choice==="cross"?"guard":"scouts",objective);
    if(next!==run.state)orders.push({day,mission,hero,objective});
    run.state=next;
  }
}
