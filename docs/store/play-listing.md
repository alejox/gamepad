# Google Play listing and release guide

Package: `com.alejox.gamepad` (permanent once published). Version 1.1.0
(versionCode 2). Every later upload needs a higher `versionCode` in
`apps/mobile/android/app/build.gradle`.

## 1. Create the upload key (once)

Run from `apps/mobile/android`. You choose and type the passwords; keep the
`.jks` file and the passwords backed up outside the repo.

```bash
/opt/homebrew/opt/openjdk@21/bin/keytool -genkeypair -v \
  -keystore upload-keystore.jks -alias upload \
  -keyalg RSA -keysize 2048 -validity 10000
```

Then copy `keystore.properties.example` to `keystore.properties` and fill in
the two passwords. Both files are ignored by git.

## 2. Build the signed bundle

```bash
npm run build -w @gamepad/mobile
cd apps/mobile && npx cap sync android
cd android && JAVA_HOME=/opt/homebrew/opt/openjdk@21 ./gradlew bundleRelease
# -> app/build/outputs/bundle/release/app-release.aab
```

Without `keystore.properties` the bundle is built unsigned and Play rejects it.

The build prints a warning when it still uses Google's test AdMob app id; set
the real ids first (see "AdMob setup" below).

## 3. Play Console steps

1. Create app → name "Stream Gamepad", default language, App, Free.
2. Accept Play App Signing (Google keeps the app signing key; the key above
   is only the upload key).
3. Fill in "App content": privacy policy URL, ads (**Yes, contains ads**), app access (all
   functionality available without login; explain that the free host program
   is required), content rating questionnaire, target audience (13+), data
   safety (below).
4. Store listing: texts and graphics below.
5. Upload `app-release.aab` to a testing track first (internal testing is the
   fastest way to confirm the upload and signing work). New personal developer
   accounts must also complete a closed test before production; the console
   shows the exact requirement for your account.

## 4. Data safety form

The app itself collects nothing: controller input, device name, PIN and
settings never leave the local network. The answers below exist only because
of the Google Mobile Ads SDK (AdMob).

- Does the app collect or share user data? **Yes** (through the ads SDK).
- Is all data encrypted in transit? **Yes** for the declared data (the SDK
  uses TLS). The local controller connection is unencrypted but carries none
  of the declared data types.
- Account creation: none. Data deletion: no account data exists; users can
  reset or delete their advertising ID in Android settings.

Data types to declare, each as collected **and** shared, not optional, for
the purposes "Advertising or marketing", "Analytics" and "Fraud prevention,
security and compliance":

| Play category | Data type | Why |
| --- | --- | --- |
| Device or other IDs | Device or other IDs | Android advertising ID, app set ID |
| App activity | App interactions | App launches, taps, ad interactions |
| App info and performance | Diagnostics (and Crash logs if offered) | Launch time, hang rate, energy use, crash logs |
| Location | Approximate location | The IP address may be used to estimate general location |

The owner must confirm every answer against Google's own guidance before
submitting, because the list changes with SDK versions: "Prepare for Google
Play's data disclosure requirements" for the Google Mobile Ads SDK,
https://developers.google.com/admob/android/privacy/play-data-disclosure

Also in "App content": declare the **Advertising ID** as used, with the
reason "Advertising or marketing" (the manifest includes the
`com.google.android.gms.permission.AD_ID` permission).

## 5. Store listing texts

### English (en-US)

**App name (30):** Stream Gamepad

**Short description (80):**
Turn your phone into a Wi-Fi controller for your computer.

**Full description:**

Stream Gamepad turns your Android phone into a game controller for your computer
over your home Wi-Fi. No cables, no extra hardware.

REQUIRES THE FREE HOST PROGRAM on your computer (Windows, macOS or Linux).
Download it from https://github.com/alejox/gamepad — the app does nothing on
its own.

How it works
• Start the host program on your computer.
• Open the app, find your computer on the same Wi-Fi and enter the PIN.
• Approve the phone on the computer and play.

Features
• D-pad, face buttons, shoulders and two analog sticks with multitouch.
• On Windows and Linux the phone appears as a real game controller.
• On macOS the phone sends keyboard and mouse input, with editable key
  mapping.
• Right stick can move the mouse pointer.
• Several skins, and a layout editor to move, resize or hide any button.
• Vibration feedback and latency indicator.

Privacy
• No account. Your controller input only goes to your own computer on your
  local network.
• The app is free and shows banner ads (Google AdMob) on its Connect and
  Settings screens, never on the controller. You can review your ad choices
  in Settings → Privacy options.

Note: the connection is local and unencrypted; use it on networks you trust.

### Español (es-419)

**Nombre (30):** Stream Gamepad

**Descripción breve (80):**
Convierte tu teléfono en un control Wi-Fi para tu computadora.

**Descripción completa:**

Stream Gamepad convierte tu teléfono Android en un control de juegos para tu
computadora a través del Wi-Fi de tu casa. Sin cables ni hardware adicional.

REQUIERE EL PROGRAMA GRATUITO en tu computadora (Windows, macOS o Linux).
Descárgalo en https://github.com/alejox/gamepad — la app no funciona sola.

Cómo funciona
• Inicia el programa en tu computadora.
• Abre la app, busca tu computadora en el mismo Wi-Fi e ingresa el PIN.
• Aprueba el teléfono en la computadora y juega.

Funciones
• Cruceta, botones, gatillos y dos sticks analógicos con multitouch.
• En Windows y Linux el teléfono aparece como un control de juegos real.
• En macOS el teléfono envía teclado y mouse, con mapeo de teclas editable.
• El stick derecho puede mover el puntero del mouse.
• Varios diseños y un editor para mover, redimensionar u ocultar botones.
• Vibración e indicador de latencia.

Privacidad
• Sin cuenta. Las pulsaciones del control solo se envían a tu propia
  computadora en tu red local.
• La app es gratuita y muestra anuncios de tipo banner (Google AdMob) en las
  pantallas de conexión y de ajustes, nunca en el control. Puedes revisar tus
  preferencias de anuncios en Ajustes → Opciones de privacidad.

Nota: la conexión es local y sin cifrar; úsala en redes de confianza.

## 6. AdMob setup

The repository ships with Google's test ids, which only show test ads and
earn nothing. Before publishing:

1. Create an AdMob account at https://admob.google.com (the owner does this;
   it needs payment and tax details).
2. Add an app: platform Android. Before the first Play release choose "not
   listed on a supported app store yet".
3. Create one **Banner** ad unit.
4. Copy `apps/mobile/.env.example` to `apps/mobile/.env.local` (git-ignored)
   and set `VITE_ADMOB_APP_ID` (the id with `~`) and `VITE_ADMOB_BANNER_ID`
   (the id with `/`). Then rebuild the web bundle and the Android bundle
   (section 2) so both pick the ids up.
5. In AdMob → Privacy & messaging, create and publish a GDPR ("European
   regulations") message for the app, with the privacy policy URL. Without a
   published message the consent form and the in-app "Privacy options" entry
   have nothing to show.
6. After the app is live on Play, link it in AdMob (App settings → App
   stores → add `com.alejox.gamepad`). Ad serving is limited until the app is
   linked and reviewed.
7. app-ads.txt: publish the line AdMob shows under Apps → app-ads.txt at the
   root of the developer website set in the Play listing
   (`https://<developer-site>/app-ads.txt`). The Play listing therefore needs
   a developer website on a domain you control.

Never tap real ads in your own app. For a build installed on your own device
set `VITE_ADMOB_TEST_ADS=true` in `.env.local`, or register the device as a
test device in AdMob.

## 7. Graphics checklist

- App icon 512×512 PNG.
- Feature graphic 1024×500: `docs/store/graphics/feature-graphic-1024x500.png` (source: `graphics/source/feature-graphic.html`, rendered in Chromium at 1024×500).
- At least 2 phone screenshots (landscape, 16:9 or 20:9): `docs/store/graphics/screenshots/` has 5 at 1920×1080 (Pro and Neon skins, Connect, Settings, layout editor), captured from the app running in Chromium.
- Do not use third-party console names or logos in texts or graphics.

## 8. Known review risks

- Skins `retro8`, `aurora`, `shapes` and `midnight` resemble commercial
  controllers. The owner decided (2026-12-03) to publish with all skins;
  a rejection or takedown request is possible. Prefer screenshots of the
  `pro` and `neon` skins in the listing.
- The app needs a companion program: say so in the listing and in the
  "App access" notes for reviewers, with the download link.
- Cleartext local traffic is declared in the manifest.
- Ads: the listing, the "Contains ads" declaration, the data safety form and
  the privacy policy must all agree. Ads are limited to the Connect and
  Settings screens to avoid accidental taps on the controller.
