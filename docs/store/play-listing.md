# Google Play listing and release guide

Package: `com.alejox.gamepad` (permanent once published). Version 1.0.0
(versionCode 1). Every later upload needs a higher `versionCode` in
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

## 3. Play Console steps

1. Create app → name "Gamepad for PC", default language, App, Free.
2. Accept Play App Signing (Google keeps the app signing key; the key above
   is only the upload key).
3. Fill in "App content": privacy policy URL, ads (No), app access (all
   functionality available without login; explain that the free host program
   is required), content rating questionnaire, target audience (13+), data
   safety (below).
4. Store listing: texts and graphics below.
5. Upload `app-release.aab` to a testing track first (internal testing is the
   fastest way to confirm the upload and signing work). New personal developer
   accounts must also complete a closed test before production; the console
   shows the exact requirement for your account.

## 4. Data safety form

- Does the app collect or share user data? **No.** Nothing leaves the user's
  local network and nothing reaches the developer.
- Is all data encrypted in transit? Not applicable when no data is collected;
  if the form asks, answer that the local connection is not encrypted.
- Account creation: none. Data deletion request: not applicable.

## 5. Store listing texts

### English (en-US)

**App name (30):** Gamepad for PC

**Short description (80):**
Turn your phone into a Wi-Fi controller for your computer.

**Full description:**

Gamepad turns your Android phone into a game controller for your computer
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
• No account, no ads, no tracking. The app only talks to your own computer
  on your local network.

Note: the connection is local and unencrypted; use it on networks you trust.

### Español (es-419)

**Nombre (30):** Gamepad para PC

**Descripción breve (80):**
Convierte tu teléfono en un control Wi-Fi para tu computadora.

**Descripción completa:**

Gamepad convierte tu teléfono Android en un control de juegos para tu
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
• Sin cuenta, sin anuncios, sin rastreo. La app solo se comunica con tu
  propia computadora en tu red local.

Nota: la conexión es local y sin cifrar; úsala en redes de confianza.

## 6. Graphics checklist

- App icon 512×512 PNG.
- Feature graphic 1024×500.
- At least 2 phone screenshots (landscape, 16:9 or 20:9).
- Do not use third-party console names or logos in texts or graphics.

## 7. Known review risks

- Skins `retro8`, `aurora`, `shapes` and `midnight` resemble commercial
  controllers. The owner decided (2026-12-03) to publish with all skins;
  a rejection or takedown request is possible. Prefer screenshots of the
  `pro` and `neon` skins in the listing.
- The app needs a companion program: say so in the listing and in the
  "App access" notes for reviewers, with the download link.
- Cleartext local traffic is declared in the manifest.
