# Releasing 2.6.0 to the stores: step by step

The GitHub release (tag `v2.6.0`) is published and its builds run on their own. Everything below is yours to click, because it needs your sign-in. Do the steps in order. Store text is in `STORE_LISTING.md` under "Release notes for 2.6.0".

## 0. Before you start

1. Open the GitHub release run and wait until every job is green. Approve the `release` environment if it asks.
2. On Polar, check that the Mac and Linux files show 2.6.0.
3. In a terminal, in the project folder, run `pnpm install`, then `pnpm mobile:sync`. This builds the app and puts it into the iPhone and Android projects. It must come first, so the new device-model plugin is included.

## 1. Microsoft Store (Windows)

1. On the Windows PC, build the packages as written in `MICROSOFT_STORE.md` ("Build the packages on a Windows PC").
2. Partner Center, Vaulted Money, Update, Packages: upload the new package.
3. Paste the release notes from the GitHub release, check every field, and submit.

## 2. Google Play (Android)

1. Open `android/` in Android Studio. Version 2.6.0, code 20600 are already set.
2. Build, Generate Signed App Bundle, Android App Bundle. Use your upload key. The file ends in `.aab`.
3. Play Console, Production, Create new release. Upload the bundle. If it says the version code was already used, choose Add from library instead.
4. Paste the 2.6.0 release notes from `STORE_LISTING.md`. Save as draft.
5. Publishing overview, Send for review. Managed publishing is on, so click Publish after approval.

## 3. App Store (iPhone and iPad)

Apple has approved 2.5.0, so 2.6.0 can go now.

1. Open `ios/App/App.xcworkspace` in Xcode. Check version 2.6.0 and build 16 (General tab).
2. Pick Any iOS Device, then Product, Archive. In the Organizer, Distribute App, App Store Connect, Upload.
3. App Store Connect, Vaulted Money, add version 2.6.0. Choose the new build once processing finishes.
4. Paste the "What's New" text. Open the name, subtitle and keywords fields on a freshly loaded page and compare them with `STORE_LISTING.md` before you submit (2.5.0 once went with the old subtitle).
5. Add for Review, Submit.

## About the .command files

The files in `Vaulted Money Commands` build test apps on your Mac: the Mac app, an unsigned Android `.apk`, and the iOS simulator app. None of them makes the signed `.aab` for Google Play or the iPhone archive for the App Store. Those two use Android Studio and Xcode as above. Number 27 (update Xcode and Android Studio projects) does the same as `pnpm mobile:sync` in step 0.

## After

Tell Claude when each store shows 2.6.0 live, so the status in `STORE_LISTING.md` can be updated.
