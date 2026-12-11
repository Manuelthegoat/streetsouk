# Account deletion release setup

The app calls the authenticated `delete-account` Edge Function from Settings.
The function removes avatar files from the user's `avatars/<user-id>/` folder,
then deletes the Supabase Auth user. User-owned database rows must be configured
to cascade from `auth.users`; this includes profiles, favorites, saved items,
wishlists, and push tokens. The existing push-token and wishlist migrations use
`ON DELETE CASCADE`. Confirm the same for the other tables in the deployed
project before publishing.

## Deploy the function

Deploy `delete-account` to the same Supabase project as the app. Keep JWT
verification enabled. Supabase supplies `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` to Edge Functions; never put the service-role key in
the app or a public website.

## Google Play external deletion link

Deploy the Expo web app so the `/delete-account` route is publicly reachable.
Enter its full URL in the Play Console account deletion URL field. The page asks
the user to sign in to the account they want removed, then submit the deletion
request. Keep the page and endpoint available even if the native app is
uninstalled.

The external page is a route in this app; it is not live until the web app is
deployed to a stable public domain and the Supabase function is deployed.

## Ticket-provider records

Deleting a Street Souk account does not cancel or refund ticket orders. Jetron
may retain order records needed to provide ticketing services or meet legal
obligations. Make sure the published privacy policy describes this retention
and provides the appropriate contact route for requests concerning those
records.
