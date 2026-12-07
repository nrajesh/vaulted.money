<p align="center">
  <a href="https://vaulted.money/ledgers?demo=1">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="documentation/readme/hero-dark.png">
      <img src="documentation/readme/hero-light.png" alt="Vaulted Money: Secure, private money tracker. The app turning the sentence 'groceries over 50 last month' into date, amount and category filters." width="820" />
    </picture>
  </a>
</p>

<h1 align="center">Vaulted Money</h1>

<p align="center">
  <b>A money tracker that lives on your device, not on someone else's server.</b><br/>
  No account. No cloud. Open source. Search it in plain English, with no AI needed.
</p>

<p align="center">
  <a href="https://vaulted.money/ledgers?demo=1"><b>▶ Try it with demo data</b></a>
  &nbsp;·&nbsp;
  <a href="marketing/search-demo/final/vaulted-money-search.mp4">Watch the search demo</a>
  &nbsp;·&nbsp;
  <a href="documentation/INSTALL.md">Download</a>
  &nbsp;·&nbsp;
  <a href="documentation/README.md">All docs</a>
</p>

[![CircleCI Build](https://img.shields.io/circleci/build/github/nrajesh/vaulted.money/main?logo=circleci&style=for-the-badge)](https://app.circleci.com/pipelines/github/nrajesh/vaulted.money)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

## How it differs

|                              | Most finance apps                   | Vaulted Money                                                    |
| ---------------------------- | ----------------------------------- | ---------------------------------------------------------------- |
| 🔒 **Where your data lives** | On the company's servers            | On your device. It leaves only through features you turn on.     |
| 👤 **Signing up**            | Email, password, often a bank login | Nothing. Open it and start.                                      |
| 🔎 **Finding things**        | Filters and dropdowns               | Type "groceries over 50 last month". No AI or cloud involved.    |
| 🤖 **AI**                    | Increasingly built in by default    | Off until you switch it on, with your own key or your own agent. |
| 🧰 **Automation**            | Rarely scriptable                   | A desktop Local API with OpenAPI and a Postman collection.       |
| 📖 **Trust**                 | Take their word for it              | Read the code. MIT licensed.                                     |

## Get it

| Where           | How                                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Browser         | Open [vaulted.money](https://vaulted.money). Free, nothing to install.                                                         |
| Desktop         | Free from [GitHub releases](https://github.com/nrajesh/vaulted.money/releases/latest), or buy on Polar to support the project. |
| Android         | Free APK from [GitHub releases](https://github.com/nrajesh/vaulted.money/releases/latest). Google Play coming soon.            |
| iPhone and iPad | [TestFlight beta](https://testflight.apple.com/join/U96ZgPyY). App Store coming soon.                                          |

Which file to pick, which features work where, and how to check a download: [Install and check your download](documentation/INSTALL.md).

## Docs

Every page is also published, with a menu and search, at [docs.vaulted.money](https://docs.vaulted.money).

- [Getting started](documentation/GETTING_STARTED.md) and the [User guide](documentation/USER_GUIDE.md)
- [Where your data goes](documentation/DATA_FLOWS.md)
- [Local API](documentation/API.md) for scripts, and [AI agents](mcp/README.md) (desktop)
- [Setup and builds](documentation/SETUP.md) and [Architecture](documentation/ARCHITECTURE.md) for developers
- [Every page](documentation/README.md)

## Support the project

The app is free everywhere. Buying it makes installing easier and funds development.

| Channel                                                                                                                    | Status      |
| -------------------------------------------------------------------------------------------------------------------------- | ----------- |
| [Buy the desktop app on Polar](https://buy.polar.sh/polar_cl_E7s1fI8QHCxTneRzbXv2aSxcn0FpUuoBISI7M0cpuNB) (€9.99 one-time) | Active      |
| [GitHub Sponsors](https://github.com/sponsors/nrajesh)                                                                     | Active      |
| Apple App Store (€9.99 one-time)                                                                                           | Coming soon |
| Google Play Store (€9.99 one-time)                                                                                         | Coming soon |

## Privacy

Your ledger stays in your browser or app storage, and there is no Vaulted Money server to send it to. Your records leave your device only through features you turn on: AI suggestions, sync to your own cloud folder, an AI agent, or an export. The currency screens also fetch exchange rates, which sends no ledger data. [Where your data goes](documentation/DATA_FLOWS.md) lists each one.

## License

[MIT](LICENSE).
