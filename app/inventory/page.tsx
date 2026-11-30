import AccountNavigation from "@/components/AccountNavigation";
import Link from "next/link";
import {requireAuthenticatedAppUser} from "@/lib/app-user";
import {persistentWorldsEnabled} from "@/lib/game-modes";
import {CollectionHub} from "@/components/profile/CollectionHub";
import styles from "@/components/sovereign-page.module.css";
export default async function InventoryPage({searchParams}:{searchParams:{season?:string}}) {
  await requireAuthenticatedAppUser();
  return <main className={`${styles.page} kw-scenic-page`} data-kw-scene="account-inventory"><div className={styles.stage}>
    <AccountNavigation active="inventory"/>
    <h1>Inventário</h1>
    {persistentWorldsEnabled() &&<Link className={styles.legacyLink} href="/inventory/legacy">Legado</Link>}
    <CollectionHub mode="inventory" seasonId={typeof searchParams.season==='string'?searchParams.season:undefined}/>
  </div></main>;
}
