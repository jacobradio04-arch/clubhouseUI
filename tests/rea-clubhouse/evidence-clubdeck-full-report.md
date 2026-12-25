# Clubdeck Reverse-Engineering Report

Target: **Clubdeck 2.6.5** (Electron desktop client for Clubhouse, by TenPercent / clubdeck.app)
Source: `Clubdeck.Setup.2.6.5.exe` — https://github.com/clubdeck/clubdeck.github.io/releases/download/release/Clubdeck.Setup.2.6.5.exe
Note: no Linux (AppImage/deb) assets are published anymore; the main `clubdeck/clubdeck` repo is now private (404), so the app was extracted from the Windows NSIS installer: `$PLUGINSDIR/app-64.7z` → `resources/app.asar` (138,831,730 bytes), unpacked with `@electron/asar`.
Extraction workspace: `/root/scan-clubdeck/app_asar/` (main bundle: `main.prod.js`, renderer: `dist/renderer.prod.js`).

Caveat: both bundles are **string-obfuscated** (javascript-obfuscator style: giant `_0x…` string arrays with `arrayWithOffset` decoding), so symbol names below come from the decoded string tables and readable require() calls. `package.json` (unobfuscated) confirms the dependency set.

---

## 1. API endpoints used

Base: `https://www.clubhouseapi.com/api` (`main.prod.js`, literal in string table; an SSL-cert check (`get-ssl-certificate`) is performed against `clubhouseapi.com` before choosing a `userAgent` v1/v2 pair — i.e. Clubdeck impersonates the iOS/Android apps and switches UA/headers depending on a runtime certificate probe; `CH-DeviceId` header literal also present).

~197 REST endpoints extracted from the main bundle string table (full list: `/root/scan-clubdeck/endpoints_main_raw.txt`). Highlights:

- Auth/onboarding: `/start_phone_number_auth`, `/resend_phone_number_auth`, `/complete_phone_number_auth`
- Channels/rooms: `/join_channel`, `/leave_channel`(?), `/become_speaker`, `/invite_speaker`, `/uninvite_speaker`, `/reject_speaker_invite`, `/accept_speaker_invite`, `/remove_from_channel`, `/mute_and_move_to_audience`, `/make_channel_private`, `/make_channel_public`, `/make_channel_social`, `/end_channel`, `/set_channel_title`, `/update_channel_topics`, `/get_channel`, `/get_channels`, `/get_channel_messages`, `/delete_channel_message`, `/enable_channel_messages`, `/disable_channel_messages`, `/disable_channel_clips`, `/block_from_channel`, `/hide_channel`, `/join_replay_channel`, `/get_channel_replayers`, `/get_channel_shares`, `/get_recent_channels_speakers`, `/get_create_channel_targets`, `/get_create_game_channel_targets`, `/channel_advance_game`(renderer), `/update_speaker_call_status`
- Replay: `/get_replays`, `/get_saved_replays`, `/save_replay`, `/unsave_replay`, `/delete_replay`, `/disable_replay`, `/hide_replay`, `/hide_self_from_replay_audience`, `/replay_active_ping`, `/download_replay_audio`, `/get_replay_chunk`-style chunking (renderer: `getReplayChunk`, `chunks[0].chunk_id`, `audio_m3u8_url`)
- Social graph: `/follow`, `/unfollow`, `/follow_club`, `/get_following`, `/get_followers_to_follow`, `/block…`
- Clubs & "Social Clubs" (Clubdeck-specific sub-houses): `/create_club`, `/delete_club`, `/add_club_admin`, `/add_club_leader`, `/add_club_member`, `/approve_social_club_waitlist_user`, `/add_social_club_pinned_chat`, `/create_social_club_event`, `/join_social_club`, `/leave_social_club_waitlist`, `/set_social_club_public_channel_settings`, `/grant_social_club_invites`, etc. (Clubdeck's own "Houses" layer built on the Clubhouse API)
- DMs: `/create_chat`, `/get_chats`, `/archive_chat`, `/send_conversation_emoji_reaction`, `/add_conversation_segment_attachment`
- Misc: `/get_activities`, `/expand_activities`, `/search`, `/ignore_actionable_notification`, `/report_incident`, `/invite_to_app`, `/update_bio`, `/get_settings`, waves (`/send_wave`, `/cancel_wave`, `/accept_wave`, `/suspend_wave`)

Evidence snippets (path inside asar → `main.prod.js` string table):
```
'https://www.clubhouseapi.com/api'
'/download_replay_audio' , '/join_replay_channel' , '/replay_active_ping'
'/hide_self_from_replay_audience'
'com.tenpercent.clubdeck' , 'refresh_token' , 'access_token'
```

## 2. Auth flow

- **Phone-number → SMS-code flow**, same as the mobile apps: renderer literals `requestMobileAuth`, `completeMobileAuth` and UX strings `Authentication failed, are you sure you're sure about the verification number ?`, `pending_verification_code_confirmation`, `Verification code` (renderer `dist/renderer.prod.js`). Endpoints `/start_phone_number_auth`, `/resend_phone_number_auth`, `/complete_phone_number_auth`.
- Token model: `access_token` + `refresh_token` literals, plus `renewToken`/`renewTokenTimeout` in renderer — tokens auto-renew on a timer.
- Headers: `Authorization: Token <access_token>` (`'Authorization'`, `'Token '` literals), `CH-DeviceId` header, `User-Agent` spoofing — `main.prod.js` builds a UA from profile data and picks between a `v2` UA set and a fallback after an **SSL certificate check on clubhouseapi.com** (anti-MITM/heuristics: `_0x27ad14['sslCheck']` … `_0x21b6cd['sslCheck']('clubhouseapi.com')`, then `userAgent=v2…`).
- Token storage: local storage dir `com.tenpercent.clubdeck` (`electron-json-storage`) with `access_token`/`refresh_token`; the `ncrypt-js` dependency is present and referenced in the main bundle (tokens/preferences encrypted at rest rather than plaintext). Twitter share OAuth pair literals `twitter_token`/`twitter_secret` also exist.
- The app refuses login unless the account has logged in on a mobile app at least once (`Please make sure you've logged in at least once on the iOS or android app before using Clubdeck.` — renderer string).

## 3. Security mechanisms (client-side)

- **OAuth-ish API access is entirely user-token based.** No signature/request-signing layer (no CH-Signature/time-based HMAC literals); requests are plain HTTPS + token headers, UA/`CH-DeviceId` spoofed to look like the mobile apps.
- Token at rest: obfuscated via `ncrypt-js` into `electron-json-storage` (`com.tenpercent.clubdeck` namespace) — weak protection: the key is embedded in the bundle, so any local process/user can decrypt.
- Update channel: `electron-updater` (auto-update) + manifest from `https://www.clubdeck.app/release/version.json?v=` and notices from `…/release/notice.json`.

## 4. Telemetry / analytics

- **Amplitude** (server-side node SDK): `main.prod.js` contains `require('@amplitude/node').init(<key>)` with 60 s flush timeout — evidence: `…require('@amplitude/node')[…init…](…)…'main.prod.js'` at ~offset 0x9d1c80 region; dependency `@amplitude/node@^1.9.1` in `package.json`. Event payload literals include `event_type`, `action_name`, `view_name`, `Add download event` (release notes).
- Two 32-hex IDs embedded in `main.prod.js` string table: `938de3e8055e42b281bb8c6f69c21f78` (this is Clubhouse's **Amplitude API key**, also present in `/root/rea-clubhouse-v2/keys_found.txt`) and `37b8f15903f99f12e6167793e51386c7` (matches Clubhouse's known **Agora App ID** pattern; used to init the Agora RTC engine).
- **No Sentry, Mixpanel, Bugsnag, PostHog or Segment** literals anywhere in either bundle (0 hits for all).
- `electron-log` + `electron-json-storage` keep local logs; `electron-updater` phones home to `clubdeck.app` for updates.

## 5. Realtime stack: PubNub & Agora

- **PubNub** (`pubnub@^4.29.11` + `pubnub-react`, `@pubnub/react-chat-components`):
  - Publish key `pub-c-6878d382-5ae6-4494-9099-f930f938868b`
  - Subscribe key `sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d`
  - Origin `https://clubhouse.pubnub.com` (all in `main.prod.js` string table; renderer also has `initPubNub`, `pubnubListenerFactory`, `onBackchannelPubnubClientCreated`, `pubnub_origin`, `addPubNubListener`, `subscribe`, `publish`). Used for backchannel chat, presence, reactions, hand-raise, "friends speaking/listening" highlights.
- **Agora** (`agora-electron-sdk@3.5.0-rc.4-build.1011`, prebuilt for Electron 12): renderer literals `initializeAgoraRtcEngine`, `addRtcEngineListeners`, `setClientRole`, `muteLocalAudioStream`, `enableLocalAudio`, `setRemoteVoicePosition`, `remoteAudioStateChanged`, spatial audio options `{"che.audio.stereo.capture": true}`, `{"che.audio.bypass.apm": true}`, `startAudioMixing`, voice-effect presets, `setAudioProfile`. Agora App ID candidate: `37b8f15903f99f12e6167793e51386c7`.

## 6. Replay download & media features

- Replay playback: `/join_replay_channel`, `getReplayChunk`, `getNextChunkData`, `audio_m3u8_url`, HLS/DASH/FLV loaders (hls.js, dash.js, flv.js from CDN), `replayPlayerRef`, playback-rate toggle, chunk precaching (`ENABLE_CHUNK_PRECACHING`, `SECONDS_BEFORE_REQUIRING_CHUNK_UPDATE`).
- **Replay download**: `/download_replay_audio` endpoint literal + `ffmpeg-static` + `export-from-json`; renderer strings `Download this replay`, `Save this replay`, export to WAV/MP3/M4A ("Lossless: Split you/other speakers, Stereo, 1411 kbps, WAV (~20 MB/min)"), `ffmpegData`, `onffmpegClose`.
- **Room recording & clips**: `Record the room`, `stopRecording`, `recordingFilePath`, clip generation with `libx264`, `-filter_complex`, "highlight video" generation (`isGeneratingHighlightVideo`, `isGeneratingHighlightVideo`, MP4 concat).
- **Restream.io live-streaming**: renderer literals `restream.io`, `startStreaming`, `stopStreaming`, `Stream key`, `streamUrl`, overlay waveform on stream picture — records the room audio and pushes it to an RTMP restream target.
- **YouTube sound-effect import**: `ytdl-core` (renderer) + ffmpeg (`expr:gte(t,n_forced*2)` filter literal) to cut sound effects from YouTube videos.

## 7. Hidden / debug commands

- `electron-debug@^3.1.0` is a production dependency → devtools/`F12` shortcuts available in packaged builds; `removeDevToolsExtension` also called in main.
- Renderer command-style handlers (`*Command` literals): `justListeningCommand`, `moveToAudienceCommand`, `muteCommand`, `makeModeratorCommand`, `inviteSpeakerCommand`, `blockFromChannelCommand`, `handleChannelCommand`, `handleUserCommand` — Clubdeck supports typed room **slash commands** (e.g. `/justlistening` toggles listener-only mode, `/mute`, `/p` move-to-audience, `/h` hand-raise "PTR (CTRL+p)"). The literal `'justlistening'` string confirms the hidden command name.
- Keyboard-shortcut registry (`https://www.clubdeck.app/#shortcuts`, `listenToShortcuts`, `CommandOrControl+R`).
- Debug helpers: `setupDevelopmentEnvironment`, `is_sandbox` flag, `plugin.clubdeck.is_speaking` notification channel, `refreshChannels_old` (dead code left in bundle), `unmonkeypatch`.

## 8. Abuse surfaces

- **Silent / stealth listening**: joining a channel is audio-only by default; renderer has `hideSelfFromReplayAudience` + endpoint `/hide_self_from_replay_audience` ("Hide me from the audience — your name and photo will be removed… Speakers will still see you") and a `/justlistening` command mode. Combined with PubNub listeners, a scripted client can subscribe to a room's PubNub topics and Agora audio stream **without ever appearing as an active listener** (Clubhouse's own "just listening" is server-side visible, but the replay/`hide_self` path and headless automation make passive eavesdropping feasible). `replay_active_ping` automation could also inflate replay listener counts.
- **Multi-account**: nothing multi-account in the UI (single `com.tenpercent.clubdeck` storage namespace), but since auth is just a bearer token + spoofable UA/`CH-DeviceId` and there is no client-side binding, N accounts can be run by N copies/containers; `userAgentAuth`/`userAgentStatic`/`v2` UA-switching logic makes profile fingerprinting trivial to forge.
- **Automation hooks**: ① ~197 REST endpoints invoked with a static token + UA → full headless automation is possible with any HTTP client; ② PubNub publish key is embedded → a client can publish to room topics (chat, reactions) directly, bypassing the UI; ③ renderer runs with `nodeIntegration: true, contextIsolation: false, enableRemoteModule: true, webviewTag: true` (see §8 below) → the renderer can execute arbitrary Node, so an injected script can drive the full API surface (mass DM, mass follow, scripted room moderation); ④ `shelljs`, `say` (TTS), `ffmpeg`, `ytdl-core`, `electron-prompt`, `electron-debug` are all available to renderer code (no contextIsolation), which also powers the "Assistant" that TTS-reads answers into the room.
- **Abuse-relevant UI features**: mass "Ping users to this room", bulk invites (`/get_suggested_invites`, `is_automatic_invites_enabled`), audience stats export (`Export to audio effects`/`startExporting users stats`), `analyseGenders` (gender-detection lib over attendees), multilang sentiment + wordcloud over chat (`multilang-sentiment`, `stopword`) — audience profiling data exfiltration surface.

## 9. Security posture (client-side) findings

- **CRITICAL Electron config**: main window `webPreferences` in `main.prod.js`: `nodeIntegration: true`, `contextIsolation: false`, `enableRemoteModule: true`, `webviewTag: true`, no `preload`, no CSP enforcement found. Any XSS (e.g. via remote content rendered in webviews: Telegram/WhatsApp/Discord/Instagram/Twitter embeds are loaded — `https://webz.telegram.org/`, `https://web.whatsapp.com/`, `discord.com/login`, embedly/player SDKs from CDNs) escalates to full Node RCE inside the app process.
- **Third-party embed surface**: renderer loads many remote JS players (YouTube, Twitch, Vimeo, Wistia, Vidyard, Mixcloud, SoundCloud, Dailymotion via `api.dmcdn.net`, embed.ly, noembed.com, Giphy, Facebook SDK). All of them run inside a nodeIntegration-enabled window → supply-chain XSS becomes RCE.
- Update channel over HTTPS but no signature validation visible beyond electron-updater defaults.
- Cert-check on `clubhouseapi.com` uses `get-ssl-certificate` before choosing the spoofed UA set (a weak integrity "mechanism" — client-side only).

## Evidence files
- `/root/scan-clubdeck/endpoints_main_raw.txt` — 197 endpoint paths from main bundle
- `/root/scan-clubdeck/strings_keys.txt` — auth/token/key literals
- `/root/scan-clubdeck/urls_main.txt`, `/root/scan-clubdeck/urls_renderer.txt` — embedded URLs
- Extracted app: `/root/scan-clubdeck/app_asar/` (from `app64/resources/app.asar` in `/root/scan-clubdeck/app64/`)
