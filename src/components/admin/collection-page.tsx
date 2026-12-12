import { CollectionManager } from "@/components/admin/collection-manager";
import { PageHeader } from "@/components/admin/sidebar";
import { getAdminState } from "@/lib/admin/auth";
import { COLLECTIONS, type CollectionKey } from "@/lib/admin/collections";

/** Server wrapper: loads every row (RLS lets admins see hidden ones too). */
export async function CollectionPage({ collection }: { collection: CollectionKey }) {
  const admin = await getAdminState();
  if (admin.state !== "ok") return null;
  const def = COLLECTIONS[collection];
  let query = admin.supabase.from(def.table).select("*");
  if (collection === "skills") query = query.order("category");
  const { data, error } = await query.order("sort_order").order("created_at");

  return (
    <>
      <PageHeader title={def.title} description={def.description} />
      {error ? (
        <p className="panel p-6 text-sm text-red-300">Could not load {def.title.toLowerCase()}: {error.message}</p>
      ) : (
        <CollectionManager collection={collection} items={data ?? []} />
      )}
    </>
  );
}
