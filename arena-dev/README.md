# BRG · Strikefront

The playable static build is in [arena](../arena). Serve the directory over HTTPS or run `python -m http.server 8080 --directory arena` from the repository root and open http://localhost:8080. Opening a local HTML file directly will block module and asset requests. No bundler, Git LFS download or Firebase login is needed for guest mode. Use a WebGL 2 browser in landscape. The GitHub Actions BRG-Web artifact contains the ready-to-serve site.

## Online configuration

1. Open [Authentication](https://console.firebase.google.com/project/brggame-29300/authentication/providers) and enable Email/Password in Sign-in method. Check the host under Authentication → Settings → Authorized domains. Use a separate test account during development.
2. In [Realtime Database](https://console.firebase.google.com/project/brggame-29300/database), confirm the instance matches the URL in [firebase.js](../arena/firebase.js). Add only the **arena** subtree of [database.rules.json](database.rules.json) under the existing rules object. Preserve unrelated paths. Check that no parent rule grants global read/write, because those grants override child restrictions. Review and publish in the Firebase console. Never put an Admin SDK private key in this repo. This web build uses Firebase JS 11.10.0 bundled locally, without Analytics.
3. Create two accounts in separate browser profiles. Click the ID in the lobby to copy it. Search by full UID under Friends, send a request, then accept on the second account. Requests in both directions indicate friendship. Create a custom room and enter its seven-character code on the second device. The host starts the match. Only the host simulates combat. Use normal mode for bot practice. Ranked needs two, four or eight signed-in players with matching team size. Normal and private games don't award RP.

## Gameplay

WASD movement, Shift sprint, Space jump, C crouch, R reload. Left click fires, hold right click to aim. Drag if mouse lock is unavailable, or aim with arrow keys. Esc unlocks. P opens the menu and pauses offline practice. Touch devices have a left movement pad, right drag aim and a fire pad that doubles as a drag surface. Drag up toward the head for 1.8× base damage. Tap Sprint, Aim or Crouch to toggle. Custom HUD in the lobby or menu lets you drag controls, adjust size, opacity and sensitivity and switch input modes. Save persists on this browser. In a round, wipe the other team or lead on remaining HP at 75 seconds. Ties are draws. All seven maps rotate once per match. The lobby loadout picks a default. Select 1–6 in the first seven seconds of each round. G deploys a 12 second barrier, H uses a healing kit, E revives a nearby downed ally after a two second hold. Tab opens the scoreboard. Ranked wins give 25 RP, losses cost 12 RP with a zero floor.

## Scope and verification

This is a host-simulated web prototype. No anti-cheat server, host migration or guaranteed matchmaking under simultaneous joins. RP is client-writable by the owner. Do not attach prizes or authoritative competitive standing to it. Match updates consume Realtime Database bandwidth. Host departure closes the room. Profiles and game state use UIDs and callsigns. Passwords go to Firebase Authentication.

Run the BRG web checks workflow to test browser rendering and permission rules. The browser test accelerates round endings in a temporary copy after packaging. The emulator uses a demo project. Neither test signs up real accounts or publishes production rules.

The bundled characters, guns and maps derive from the supplied LFS-Uploads files. Crew combines Vanguard clips and an approximate custom skin bind for Standing Man. Playable navigation uses one sampled walkable layer per map. Some upstairs areas, jumps over cover and interior paths are unavailable. HD uses the four supplied GLBs directly and three FBX conversions with PNG textures. Smooth uses smaller versions with simplified materials. HD files under hd are split into 750000 byte pieces. Each round loads its own map. The .glb.00 and following parts are concatenated by the browser. Keep them together. Review the original asset licenses before public distribution. The renderer uses Three.js r174 (see arena/three/LICENSE).

The start screen advances to email access automatically. Use the HD button in the lobby to switch profiles.
