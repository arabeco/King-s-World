"use client";

import { useEffect, useRef, useState } from "react";
import { Gem } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { GEM_SALES_ENABLED, PLAY_PACKAGE_NAME } from "@/lib/premium-config";
import {
  isNativeAndroidBillingAvailable, loadGemProductOffers, pendingGemTransactions,
  purchaseGemPack, type PremiumProductOffer,
} from "@/lib/native-purchases-client";
import { PLAY_GEM_PRODUCTS } from "../../supabase/functions/_shared/play-gems";
import styles from "./collection-hub.module.css";

export function PlayGemPacks({ onWalletChanged }: { onWalletChanged: () => void }) {
  const [offers, setOffers] = useState<PremiumProductOffer[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const lock = useRef(false);
  const available = GEM_SALES_ENABLED && isNativeAndroidBillingAvailable();

  useEffect(() => {
    if (!available) return;
    let active = true;
    setLoading(true);
    loadGemProductOffers().then(products => { if (active) setOffers(products); })
      .catch(() => { if (active) setError("Não foi possível consultar os preços da Google Play."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [available]);

  async function checkout(productId?: string) {
    if (!available || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const transactions = productId ? [await purchaseGemPack(productId)] : await pendingGemTransactions();
      if (!transactions.length) {
        setMessage("Saldo atualizado. Nenhuma compra pendente na Google Play.");
        return;
      }
      let pending = false;
      for (const transaction of transactions) {
        if (!transaction.purchaseToken) throw new Error("A compra ainda está pendente na Google Play.");
        const { data, error } = await getSupabaseBrowserClient().functions.invoke("verify-google-play-purchase", {
          body: { packageName: PLAY_PACKAGE_NAME, productId: transaction.productIdentifier, purchaseToken: transaction.purchaseToken },
        });
        if (error || !data?.success || data.kind !== "gems")
          throw new Error("Não foi possível confirmar a compra. Confira novamente em Verificar compras.");
        pending ||= Boolean(data.consumptionPending);
      }
      setMessage(pending ? "Gemas verificadas. A finalização na Google Play ainda está pendente." : "Compra verificada. Saldo atualizado.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível verificar a compra.");
    } finally {
      onWalletChanged();
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <section id="gem-packs">
      <h2><Gem size={20} /> Gemas</h2>
      <div className={styles.packs}>
        {Object.entries(PLAY_GEM_PRODUCTS).map(([id, amount]) => {
          const price = offers.find(offer => offer.productIdentifier === id)?.priceString;
          return <article key={id}><Gem aria-hidden="true" /><strong>{amount}</strong>
            <button type="button" disabled={!available || loading || busy || !price}
              aria-label={price ? `Comprar ${amount} Gemas por ${price}` : undefined}
              onClick={() => void checkout(id)}>
              {price || (!GEM_SALES_ENABLED ? "Em preparação" : loading ? "Consultando…" : "Indisponível")}
            </button>
          </article>;
        })}
      </div>
      {available
        ? <button type="button" disabled={busy} onClick={() => void checkout()}>Verificar compras</button>
        : <small>Preços e compra dos pacotes pela Google Play no app Android.</small>}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
