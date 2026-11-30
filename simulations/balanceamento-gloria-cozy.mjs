import assert from 'node:assert/strict';
import { loadCozyEngine } from './lib/load-cozy-engine.mjs';

const engine = loadCozyEngine();
const catalog = loadCozyEngine('catalog');
const { miniMissionOffer } = loadCozyEngine('mini-missions');
const { sanctuaryAt } = loadCozyEngine('landmarks');
const { foundationSite } = loadCozyEngine('city-foundation');
const { cityWorksPreview } = loadCozyEngine('city-works');
const DAY = 86400000;
const START = 1800000000000;
const PERPETUAL_DAYS = 365;

function play(seed, mode, visits, budget, portal, persistent = false) {
  const world = { id: `glory-${seed}`, name: 'Simulação da Glória', mode, status: 'running',
    startsAt: START, economyVersion: 3, influenceVersion: 2, foundingOnboarding: true, cityBuildings: true, persistent };
  let { state, shared } = engine.settleCozyState(
    engine.createCozyState(world, 'player', 'Jogador', START), engine.createCozyShared(world), world, START);
  let actions = 0;
  const rejected = {};
  const commands = {};
  function act(action, now) {
    try {
      ({state,shared} = engine.applyCozyAction(state, shared, world, action, now));
      commands[action.type] = (commands[action.type] ?? 0) + 1;
      actions++;
      return true;
    } catch (error) {
      if (!(error instanceof engine.CozyRuleError)) throw error;
      const key = `${action.type}: ${error.message}`;
      rejected[key] = (rejected[key] ?? 0) + 1;
      return false;
    }
  }
  const site = engine.getCozyTiles(state, shared, world).find(tile=>tile.foundation?.canFound);
  for (const action of [
    {type:'king_choose',profileId:'builder',nickname:'Construtor'},
    {type:'counselor',slot:0,counselorId:'helena'},
    {type:'counselor',slot:1,counselorId:'bento'},
    {type:'found_capital',name:'Vale Verde',q:site.q,r:site.r},
  ]) assert(act(action, START),JSON.stringify(rejected));

  const view = now => engine.getCozyComputed(state, shared, world, now);
  const duration = persistent ? START + PERPETUAL_DAYS * DAY : view(START).endsAt;
  const first = {glory1500:null,glory2500:null,tenCities:null,crossing:null};
  const history = [];
  const affordable = cost => Object.entries(cost ?? {}).every(([resource,value])=>state.resources[resource]>=value);
  function observe(now) {
    const c = view(now);
    if(c.influence.total>=1500)first.glory1500??=c.day;
    if(c.influence.total>=2500)first.glory2500??=c.day;
    if(state.cities.length===10)first.tenCities??=c.day;
    if(state.portalCrossedAt!==null)first.crossing??=c.day;
    return c;
  }

  function choices(c, now) {
    const options = [];
    const offer = (priority, action) => options.push({priority,action});
    const capital = state.cities.find(city=>city.capital);
    const chapter = c.kingdomBook;
    const founder = chapter[0].goals.every(goal=>goal.complete) && !state.kingdomBook.founderRewardClaimed;
    const armyBusy = state.orders.some(order=>order.kind==='attack');
    const freeHero = state.heroes.find(hero=>hero.cityId===null&&!state.orders.some(order=>order.heroId===hero.id));
    const expand = state.cities.length<(portal?4:10);
    const needGold = state.resources.gold < (portal?750:1500);
    const careRemaining=(state.progression.council.sources?.local??0)<140||(state.kingdomBook.localRequests??0)<5;
    let tiles;
    const worldTiles = () => tiles ??= engine.getCozyTiles(state,shared,world);
    const landing = expand ? worldTiles().filter(tile=>tile.foundation?.canFound).sort((a,b)=>a.distance-b.distance)[0] : null;
    const deposits = worldTiles().filter(tile=>tile.kind==='gold'&&tile.area&&tile.deposit?.remaining>0)
      .sort((a,b)=>a.distance-b.distance);
    if (c.canEnterPortal) offer(1,{type:'portal'});
    for(const rescue of state.councilRescues??[])
      if(!rescue.reaction||rescue.reaction.availableAt<=now)offer(2,{type:'council_claim_rescue',id:rescue.id});
    if (founder && state.heroes.length<10) offer(3,{type:'book_founder_reward',role:'general'});
    if(landing&&freeHero&&!armyBusy&&affordable({materials:landing.foundation.materials,supplies:landing.foundation.supplies}))
      offer(4,{type:'found_city',q:landing.q,r:landing.r,heroId:freeHero.id});
    const supplyReserve=landing&&freeHero?landing.foundation.supplies:0;
    if(!state.kingdomBook.recruited&&affordable({materials:5*c.troopCosts.militia}))
      offer(5,{type:'recruit',troop:'militia',amount:5});
    if(!state.cityCelebrations?.festivalDay&&affordable({supplies:100}))
      offer(6,{type:'city_royal_order',cityId:capital.id,order:'festival'});
    if(state.cities.length>=2&&!state.cityCelebrations?.sameDay){
      const royalOrders=c.cityLife[capital.id].royalOrders;
      const festival=royalOrders.find(order=>order.id==='festival');
      const fair=royalOrders.find(order=>order.id==='fair');
      if(!fair.readyAt&&affordable(fair.cost)){
        if(state.cityCelebrations?.festivalDay===c.day)offer(10,{type:'city_royal_order',cityId:capital.id,order:'fair'});
        else if(!festival.readyAt&&affordable(festival.cost))offer(10,{type:'city_royal_order',cityId:capital.id,order:'festival'});
      }
    }
    if(c.decree) {
      const option=c.decree.options.filter(choice=>affordable(choice.cost))
        .sort((a,b)=>(needGold?(b.effects.gold??0)-(a.effects.gold??0):0)||
          (b.effects.satisfaction??0)-(a.effects.satisfaction??0))[0];
      if(option)offer(7,{type:'decree',decreeId:c.decree.id,optionId:option.id});
    }
    const mission = miniMissionOffer(state,world,now);
    if(mission&&!armyBusy&&c.armyPower>0&&affordable({supplies:mission.suppliesCost+supplyReserve})&&
      ((state.missionWins??0)<6||(c.day<97&&needGold&&!deposits.length)))
      offer(portal&&(state.missionWins??0)<6?8:12,{type:'mini_mission',id:mission.id,accept:true});
    if(state.heroes.length<(portal?4:10)&&!freeHero&&!founder&&affordable({gold:c.heroCost}))
      offer(expand?9:22,{type:'hire',role:state.heroes.length<4?'general':'administrator'});

    for(const [index,city] of state.cities.entries()){
      const life=c.cityLife[city.id];
      if (life.decision) {
        const cared=state.progression.council.episodes.includes(`local:${city.q},${city.r}:${Math.floor((c.day-1)/6)}`);
        for(const option of life.decision.options){
          if(!affordable(option.cost)||((option.cost.supplies??0)>0&&state.resources.supplies-option.cost.supplies<supplyReserve)||
            option.contentment<0||option.loyalty<0)continue;
          const helps=(option.contentment>0&&life.contentment<100)||option.productionBonus>0||option.integrityRestore>0||option.communityCare;
          const earnsGold=(option.rewards?.gold??0)>(option.cost.gold??0);
          // An unanswered letter stays in the inbox and blocks the next local request.
          const clearInbox=persistent&&careRemaining&&!cared&&!option.chance;
          const priority=life.contentment<70&&helps?0:careRemaining&&!cared&&helps?9:needGold&&earnsGold?10:clearInbox?23.5:24;
          if(priority<24||earnsGold)offer(priority,{type:'city_decision',cityId:city.id,decisionId:life.decision.id,optionId:option.id});
        }
      }
      if(!city.capital&&!city.cityClass)offer(16,{type:'city_class',cityId:city.id,cityClass:'posto_avancado'});
      if(freeHero&&!expand&&!city.capital&&!city.heroId)offer(19,{type:'assign',cityId:city.id,heroId:freeHero.id});
      const ready=life.royalOrders?.find(order=>order.id==='visit');
      if(life.loyalty<80&&!ready?.readyAt&&affordable({supplies:(ready?.cost.supplies??0)+supplyReserve}))
        offer(21,{type:'city_royal_order',cityId:city.id,order:'visit'});
      if(!state.orders.some(order=>order.kind==='upgrade'&&order.cityId===city.id)){
        const batch=portal&&index<2 ? cityWorksPreview(state,city,c.dayMs,now,c.endsAt) : null;
        if(batch&&batch.works.length>=2&&batch.arrivesAt<=c.endsAt)
          offer(index===0?6.5:8.5,{type:'plan_city_works',cityId:city.id,works:batch.works});
        for(const sector of ['economy','recruitment','administration','defense','society']){
          if(city.sectors[sector]===3||!affordable({materials:c.upgradeCosts[city.id][sector]}))continue;
          if(portal){
            let cost=0, duration=0, steps=0;
            for(let level=city.sectors[sector];level<3;level++){
              cost+=catalog.cityUpgradeCost(state,city,level);
              const projected={...city,sectors:{...city.sectors,[sector]:level}};
              duration+=catalog.getCozyUpgradeDurationMs(state,projected,sector,c.dayMs);
              if(cost>state.resources.materials||now+duration>c.endsAt)break;
              steps++;
            }
            if(steps)offer(sector==='economy'?7:city.capital&&sector==='recruitment'?8:14,
              {type:'plan_upgrade',cityId:city.id,sector,steps});
            continue;
          }
          const priority=sector==='economy'?city.sectors.economy<2?7:11:
            sector==='recruitment'&&city.capital?15:sector==='administration'||sector==='recruitment'?19:23;
          offer(priority,{type:'upgrade',cityId:city.id,sector});
        }
      }
      if(catalog.cityReadyForMonument(city)&&c.influenceDetails.conquests.wonders<2&&affordable({materials:c.wonderCost}))
        offer(portal?6:13,{type:'wonder',cityId:city.id});
    }

    const readyGold=deposits.find(tile=>tile.area.canAnnex);
    if(readyGold)offer(3,{type:'area_annex',q:readyGold.q,r:readyGold.r});
    const goldToCollect=deposits.find(tile=>tile.area.canCollect);
    if(needGold&&goldToCollect&&!state.orders.some(order=>order.kind==='collect'))
      offer(3,{type:'collect',q:goldToCollect.q,r:goldToCollect.r});
    const route = c.tradeRoute;
    if (persistent && needGold && route && route.arrivesAt === null && now >= route.nextAt &&
      affordable({supplies: route.supplies + supplyReserve}))
      offer(8, {type:'trade_route'});
    if(!state.orders.some(order=>order.kind==='research')){
      for(const research of ['military','economy','exploration'])
        if(state.research[research]<3&&!catalog.researchRequirement(state,world,research,state.research[research]+1)&&
          affordable({gold:c.researchCosts[research]})&&
          (!expand||c.day>=70||state.resources.gold>=c.researchCosts[research]+2*c.heroCost||portal&&research==='military'))
          offer(portal&&research==='military'?8:13,{type:'research',research});
    }
    if(!state.orders.some(order=>order.kind==='explore')){
      const unfinishedGold=deposits.find(tile=>tile.deposit.surveys<3&&affordable({supplies:tile.exploreCost+supplyReserve}));
      if(needGold&&unfinishedGold)offer(8,{type:'explore',q:unfinishedGold.q,r:unfinishedGold.r});
      const surveyed=worldTiles().filter(tile=>tile.kind!=='portal'&&!tile.ownerId&&!state.explored.includes(tile.id)&&
        (!persistent||tile.terrainVisible)&&!sanctuaryAt(tile)&&affordable({supplies:tile.exploreCost+supplyReserve}));
      const settlement=expand&&!landing?surveyed.filter(tile=>tile.clue.includes('pelos campos')&&
        !foundationSite(state,shared,tile)).sort((a,b)=>a.distance-b.distance)[0]:null;
      if(settlement)offer(7,{type:'explore',q:settlement.q,r:settlement.r});
      const hint=tile=>needGold&&tile.clue.includes('brilho quente')?2:tile.clue.includes('Pedras antigas')?1:0;
      const target=surveyed.sort((a,b)=>hint(b)-hint(a)||
        a.distance-b.distance)[0];
      if(target)offer(founder||state.kingdomBook.exploredPoints?.length<5||!state.kingdomBook.exploredPoints?11:needGold?14:24,
        {type:'explore',q:target.q,r:target.r});
    }
    const armySize=Object.values(state.army).reduce((sum,count)=>sum+count,0);
    const reserve=portal&&c.influenceDetails.conquests.wonders<2?c.wonderCost:0;
    const recruits=5*Math.floor(Math.min(c.armyCapacity-armySize,
      (state.resources.materials-reserve)/c.troopCosts.machinery)/5);
    if (state.research.military>=3&&(portal||c.day>=95)&&!armyBusy&&recruits>=5&&c.influence.military<500)
      offer(portal?15:17,{type:'recruit',troop:'machinery',amount:portal?recruits:'max'});
    for(const group of chapter)for(const goal of group.goals)
      if(goal.complete&&!goal.claimed)offer(25,{type:'book_goal_reward',goalId:goal.id});
    for(const group of chapter)
      if(['growth','glory'].includes(group.id)&&group.goals.every(goal=>goal.complete)&&!state.kingdomBook.chaptersClaimed?.[group.id])
        offer(portal?3:13,{type:'book_chapter_reward',chapter:group.id});
    return options.sort((a,b)=>a.priority-b.priority).map(entry=>entry.action);
  }

  let finalAt = duration;
  for(let now=START; now<duration; now+=DAY/visits){
    ({state,shared} = engine.settleCozyState(state,shared,world,now));
    for(let n=0;n<budget;n++)if(!choices(observe(now),now).some(action=>act(action,now)))break;
    const c=observe(now);
    if(portal&&state.portalCrossedAt!==null)break;
    if(c.day===1 || Math.floor((now-START)/(DAY/visits))%Math.max(1,15*visits/(mode==='express'?4:1))<1)
      history.push({day:c.day,cities:state.cities.length,total:c.influence.total});
    if(persistent&&c.influence.total===2500){
      finalAt=now;
      break;
    }
  }
  ({state,shared} = engine.settleCozyState(state,shared,world,finalAt));
  const final=observe(finalAt);
  if(persistent){
    assert.equal(state.finalizedAt,null);
    assert.equal(state.ascension,undefined);
    assert.equal(final.endsAt,null);
    if(first.glory2500)assert.deepEqual(Object.values(final.influence),[500,500,500,500,500,2500]);
  } else {
    assert.equal(final.day,120);
    assert.equal(final.influence.total,state.finalScore);
  }
  return {seed,mode,visits,budget,actions,first,...(persistent?{persistent,day:final.day}:{}),cities:state.cities.length,seal:state.portalCrossedAt!==null,
    influence:final.influence,resources:state.resources,research:state.research,wins:state.missionWins??0,
    council:state.progression.council.sources,
    pendingGoals:final.kingdomBook.flatMap(chapter=>chapter.goals.filter(goal=>!goal.complete).map(goal=>goal.id)),
    commands,rejected,history};
}

const portal=process.argv.includes('--portal');
const persistent=process.argv.includes('--perpetual');
assert(!(portal&&persistent),'Use --portal ou --perpetual.');
const seeds=process.argv.slice(2).filter(arg=>arg!=='--portal'&&arg!=='--perpetual');
for(const seed of seeds.length?seeds:['a','b'])
  for(const mode of persistent?['classic']:['classic','express'])
    for(const [visits,budget] of persistent?[[1,4],[1,12]]:portal?(mode==='express'?[[1,3],[1,4],[1,6]]:[[1,3],[1,4]]):[[1,4],[mode==='express'?4:1,12],[mode==='express'?16:4,12]])
      console.log(JSON.stringify(play(seed,mode,visits,budget,portal,persistent)));
