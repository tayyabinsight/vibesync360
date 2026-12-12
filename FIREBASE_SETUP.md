# Firebase Realtime Database Setup & Security Rules

VibeSync 360 includes built-in real-time WebSocket multiplayer rooms out of the box on port `3000` (`/ws/party`) plus a Local Party Mode fallback.

If you wish to pair an external **Firebase Realtime Database** project for serverless cross-region party sync:

1. Create a Firebase project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Anonymous Authentication** under *Authentication -> Sign-in method*.
3. Provision **Realtime Database** and deploy the security rules included in `/database.rules.json`:
   ```bash
   firebase deploy --only database
   ```
4. Populate the optional `VITE_FIREBASE_*` keys in `.env` (see `.env.example`).

## Included Security Rules Summary (`database.rules.json`)
- Authenticated reads (`auth != null`) scoped per `$roomCode`.
- Host-only writes for `meta` (`bpm` bounded `60..180`, `crowdEnabled` boolean).
- Participant writes scoped to `auth.uid` or the room host.
- Bounded string lengths for display names (`<= 24` chars) and reaction emojis (`<= 4` chars).
- Energy meter clamped strictly between `0` and `100`.
