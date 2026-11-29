# Building the APK from a phone

See the root README.md for the full steps. In short: Actions tab, Build APK, Run workflow, download the `orbit-debug-apk` artifact when green, unzip, install.

Workflow summary: checkout, unpack ZIP if present, Node 20, Java 17, `npm install`, `npx cap add android`, `npx cap sync android`, `./gradlew assembleDebug`, upload APK.
