import { NextResponse } from "next/server";
import { requireAuthenticatedAppUser } from "@/lib/app-user";
import { persistentWorldsEnabled, pvpEnabledOnServer } from "@/lib/game-modes";
import { supabaseSelect } from "@/lib/supabase-rest";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await requireAuthenticatedAppUser();
    const settings = await supabaseSelect<{world_id:string;password_hash:string|null}>("kw_cozy_lobby_settings",new URLSearchParams({select:"world_id,password_hash",listed:"eq.true"}));
    if (!settings.length) return NextResponse.json({worlds:[]});
    const ids = settings.map(s=>s.world_id);
    const worlds = await supabaseSelect<{id:string;slug:string;name:string;status:string;season_mode:string;combat_mode?:string;persistent_cozy?:boolean;player_cap:number;starts_at:string;runtime_anchor_started_at:string|null}>("worlds",new URLSearchParams({select:"*",id:`in.(${ids.join(",")})`,rules_version:"eq.2"}));
    const members = await supabaseSelect<{world_id:string;is_ai:boolean;status:string}>("world_players",new URLSearchParams({select:"world_id,is_ai,status",world_id:`in.(${ids.join(",")})`}));
    const directory = worlds.filter(w=>w.status!=="finalized"&&(w.combat_mode!=="competitive"||pvpEnabledOnServer())&&
      (!w.persistent_cozy||persistentWorldsEnabled())).map(world => {
      const occupied = members.filter(member => member.world_id===world.id && (!world.persistent_cozy || member.status!=="archived"));
      return {
        slug:world.slug,name:world.name,status:world.status,mode:world.season_mode,
        combatMode:world.combat_mode==="competitive"?"competitive":"cozy",
        persistent:world.persistent_cozy,capacity:world.player_cap,
        players:occupied.filter(member=>!member.is_ai).length,
        ...(world.persistent_cozy ? {full:occupied.length>=world.player_cap} : {}),
        startsAt:world.runtime_anchor_started_at??world.starts_at,
        locked:Boolean(settings.find(setting=>setting.world_id===world.id)?.password_hash),
      };
    });
    return NextResponse.json({worlds:directory},{headers:{"Cache-Control":"private, no-store"}});
  } catch { return NextResponse.json({error:"Não foi possível buscar mundos."},{status:503}); }
}
