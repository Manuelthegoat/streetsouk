import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { ...corsHeaders, "Cache-Control": "no-store" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const accessToken = request.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return json({ error: "Sign in to delete your account." }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceRoleKey) {
    console.error("Account deletion is missing server configuration.");
    return json({ error: "Account deletion is not configured. Please contact support." }, 500);
  }

  const caller = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await caller.auth.getUser(accessToken);
  if (authError || !authData.user) return json({ error: "Your session expired. Sign in and try again." }, 401);

  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const userId = authData.user.id;

  // Supabase Storage prevents deleting an auth user who still owns files.
  // Avatars are stored under the user's UUID folder.
  const bucket = admin.storage.from("avatars");
  for (;;) {
    const { data: files, error: listError } = await bucket.list(userId, {
      limit: 100,
      offset: 0,
      sortBy: { column: "name", order: "asc" },
    });
    if (listError) {
      console.error("Could not list account avatar files.", listError);
      return json({ error: "We couldn't remove your profile image. Please try again." }, 500);
    }
    if (!files?.length) break;
    const paths = files
      .filter((file) => file.id && file.name)
      .map((file) => `${userId}/${file.name}`);
    if (paths.length) {
      const { error: removeError } = await bucket.remove(paths);
      if (removeError) {
        console.error("Could not remove account avatar files.", removeError);
        return json({ error: "We couldn't remove your profile image. Please try again." }, 500);
      }
    }
    if (files.length < 100) break;
  }

  // User-owned rows such as profiles, favorites, saved items, wishlists, and
  // push tokens must have auth.users foreign keys with ON DELETE CASCADE.
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) {
    console.error("Could not delete auth user.", deleteError);
    return json({ error: "We couldn't complete account deletion. Please try again or contact support." }, 500);
  }

  return json({ success: true });
});
