import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/lib/supabase";
import { clearCache } from "@/lib/cache";
import { clearLegacyTicketCache } from "@/lib/attendee-tickets";

const CART_KEY = "ss-cart:v2";
const LOCAL_PREFERENCES_KEY = "street-souk-preferences";
const TICKET_OWNERSHIP_PREFIX = "jetron-ticket-ownership:v1:";

export async function deleteAccount() {
  const userId = (await supabase.auth.getSession()).data.session?.user.id;
  const { data, error } = await supabase.functions.invoke<{ success?: boolean; error?: string }>(
    "delete-account",
    { body: {} },
  );
  if (error) throw new Error(data?.error ?? error.message);
  if (!data?.success) throw new Error(data?.error ?? "Account deletion did not complete.");

  // Remove account-associated and cached data from this device after the
  // server confirms deletion. A failed local cleanup should not undo it.
  try {
    await clearCache();
    await clearLegacyTicketCache();
    const keys = await AsyncStorage.getAllKeys();
    const remove = keys.filter(
      (key) =>
        key === CART_KEY ||
        key === LOCAL_PREFERENCES_KEY ||
        key.startsWith(TICKET_OWNERSHIP_PREFIX),
    );
    if (remove.length) await AsyncStorage.multiRemove(remove);
  } catch (cleanupError) {
    console.warn("Account was deleted, but some local cached data could not be cleared.", cleanupError);
  } finally {
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  }
  return userId;
}
