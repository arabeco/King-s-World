import { NextResponse } from "next/server";
import { requireAuthenticatedAppUser } from "@/lib/app-user";
import { realmAdviceTopics, type RealmAdviceStatus } from "@/lib/cozy/realm-advice";
import { CozyHttpError, cozyErrorResponse, readCozyWorld } from "@/lib/cozy/server";
import type { CozyState } from "@/lib/cozy/types";
import { isTrustedOrigin } from "@/lib/request-origin";
import { looksLikeUuid, supabaseRpc, supabaseSelect } from "@/lib/supabase-rest";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: { worldId: string } };
type AdviceReceipt = Omit<RealmAdviceStatus, "sponsor"> & { sponsorAfter: string | null };

async function respond(worldId: string, requestId: string | null) {
  const user = await requireAuthenticatedAppUser();
  const world = await readCozyWorld(worldId);
  let options: string[] | null = null;
  if (requestId) {
    const [saved] = await supabaseSelect<{ state_json: CozyState }>("kw_cozy_player_states", new URLSearchParams({
      select: "state_json", world_id: `eq.${world.id}`, user_id: `eq.${user.id}`,
    }));
    const state = saved?.state_json;
    if (!state?.cities.length || state.founding || state.defeat || state.finalizedAt != null || world.status !== "running")
      throw new CozyHttpError("O Conselho está disponível durante um reinado ativo.", 409, "ADVICE_UNAVAILABLE");
    options = realmAdviceTopics(state);
  }

  const receipt = await supabaseRpc<AdviceReceipt | null>("kw_cozy_realm_advice_today", {
    p_user_id: user.id, p_world_id: world.id, p_request_id: requestId, p_options: options,
  });
  if (!receipt) throw new CozyHttpError("O Conselho está disponível para membros deste mundo.", 403, "MEMBERSHIP_REQUIRED");

  const { sponsorAfter, ...status } = receipt;
  // One fixed placement, with no audience profiles, ad SDK or third-party request.
  const name = process.env.COZY_COUNCIL_SPONSOR_NAME?.trim().slice(0, 80);
  const message = process.env.COZY_COUNCIL_SPONSOR_MESSAGE?.trim().slice(0, 180);
  const sponsor = sponsorAfter && name && message ? { after: sponsorAfter, name, message } : null;
  return NextResponse.json({ ...status, sponsor } satisfies RealmAdviceStatus, { headers });
}

function failure(error: unknown) {
  const result = cozyErrorResponse(error);
  return NextResponse.json(result.body, { status: result.status, headers });
}

export async function GET(_request: Request, { params }: Context) {
  try {
    return await respond(params.worldId, null);
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request, { params }: Context) {
  try {
    if (!isTrustedOrigin(request)) throw new CozyHttpError("Origem da ação inválida.", 403, "INVALID_ORIGIN");
    const body = await request.text();
    if (!looksLikeUuid(body)) throw new CozyHttpError("Pedido de conselho inválido.", 400, "INVALID_REQUEST_ID");
    return await respond(params.worldId, body);
  } catch (error) {
    return failure(error);
  }
}
