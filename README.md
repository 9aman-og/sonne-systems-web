# Sonne Systems

[sonnesystems.com](https://sonnesystems.com) is the public site for Sonne Systems. Our work spans personal AI, neural interfaces and models that learn from experience. Contact [aman@sonnesystems.com](mailto:aman@sonnesystems.com).

## Product and research pages

| Page | What visitors can do |
| --- | --- |
| [Lyfe ecosystem](https://sonnesystems.com/ventures.html) | Explore the workspace, Aero, Connect and Aerodeck. |
| [Lyfe](https://sonnesystems.com/lyfe/) | Keep notes and tasks, open Aero and choose which sources to share. Guest work stays in the current browser. |
| [Aero](https://sonnesystems.com/focus/) | Explore the assistant, then edit a draft in the [workspace](https://sonnesystems.com/aero/). |
| [Projects](https://sonnesystems.com/projects/) | Browse the project archive and original releases. |
| [Lyfe Connect](https://sonnesystems.com/lyfe/connect.html) | Create a local Lyfe ID, save posts and share signed links. |
| [People](https://sonnesystems.com/lyfe/people.html) | Record contacts and follow-ups. The contact list is local to the browser. |
| [Aerodeck](https://sonnesystems.com/aerodeck/) | Sketch, undo, redo and export a PNG. |
| [Devices](https://sonnesystems.com/devices/) | Rotate six product models, separate parts and download fit studies. |
| [Research](https://sonnesystems.com/research.html) | Read evaluations and their limits. The EEG results use public recordings. |
| [EOS-WM](https://sonnesystems.com/research/eos-wm/) | Explore world models, methods and the 0.1.0 release. |
| [EOS-F1](https://sonnesystems.com/research/eos-f1/) | Review the pilot and its limits. |
| [Lyfe Store](https://sonnesystems.com/store/) | Download print files and review development status for devices and apparel. |
| [Downloads](https://sonnesystems.com/downloads/) | Open software, fit kits and source packages at their release addresses. |
| [Manuscripts](https://sonnesystems.com/papers.html) | Search the archive and open protected papers locally with the correct key. |

## Local development

Serve the repository root so absolute asset links work. No frontend build step is required.

```sh
python -m http.server 4180 --bind 127.0.0.1
```

Open http://localhost:4180/. Shared navigation, motion and type live under `assets/sonne-home/`. Keep the company mark in `assets/SonneSystemsCompanyLogo.svg` distinct from the Lyfe product mark in `assets/lyfe.svg`.

The CAD viewer reads `assets/engineering/glasses.mesh`, a compressed mesh derived from the R02 fit model. Rotate with a pointer or the arrow keys. Zoom with a pinch, slider or +/- keys. Hardware pages describe mechanical design. Record the dataset, evaluation method and limits alongside any measured result.

The public pages load independently of `backend/`. The Lyfe account service is separate. Keep credentials and plaintext manuscripts out of the repository. The reader on `papers.html` decrypts protected papers in the browser.

## Verification and deployment

```sh
python scripts/checks.py
python -m unittest discover -s scripts -p 'test_renew_pages_certificate.py'
node tests/aero.cjs
node lyfe/aero-core.test.js
node lyfe/cloud.test.js
(cd backend && python -m pytest -q)
```

Test navigation, reduced motion, the device controls, guest storage and drawing at both phone and desktop widths. The Pages source is the root of `main` in [9aman-og/sonne-systems-web](https://github.com/9aman-og/sonne-systems-web). See [deployment and certificate checks](docs/DEPLOYMENT.md).

Optional browser checks use Playwright with headless Chromium. Run `python tests/product_smoke.py` after installing both. Set `CHROMIUM_PATH` to use a specific binary. Tests use disposable storage and block external requests.
