# FreeShow Church Pro

FreeShow Church Pro is a church production workspace built on FreeShow. It retains the original FreeShow presentation editor, libraries, project playlists, Bible search, media, templates, timers, stage layouts and output configuration. FreeShow remains available under the included GPL-3.0 license.

## Operator workflow

1. Open a service project or create an editable show using **Church starters** in the left sidebar. Worship, sermon, announcement and speaker introduction starters can be edited and reused.
2. Click a slide to send it live using the original FreeShow controls. The original output monitors remain in the right sidebar.
3. Use the FreeShow clear controls or **Blackout** for the active audience outputs. **Restore** reveals the current output content. Stage outputs are excluded from blackout.
4. Configure audience, stage and stream outputs in FreeShow’s display settings. Use the template and media drawers for reusable styles and backgrounds.

## Guided stream setup

Open **Stream setup** in the right sidebar. Choose OBS Studio or direct streaming, select a quality preset, and follow the final step to create the output template. Creating a template does not start a broadcast.

For OBS, the wizard creates or updates an **OBS Program** output window. Keep it open and unminimized. In OBS, add a Window Capture source for that window, fit it to the canvas, and set the video resolution and frame rate in OBS settings. Add your microphone or mixer as an Audio Input Capture source. Enter your platform details in **Settings → Stream**, then start streaming in OBS when ready.

For direct streaming, enter the server URL and stream key from your platform. The wizard saves a **Church Stream** output. Check audio routing and the platform preview before selecting **Start stream**. Direct streaming may require FFmpeg on first use. Stream keys are saved with the output configuration.

## Windows x64 build

Use Node.js 22 and the Windows native build prerequisites required by FreeShow’s dependencies, including Python and Visual Studio C++ build tools when prebuilt binaries are unavailable.

```powershell
npm ci
npm run test:unit
npm run build:church-installer
```

The unsigned NSIS installer is written to `dist/`. The **Church Pro Windows installer** GitHub Actions workflow also builds an x64 installer on the `church-pro` branch and uploads it as a workflow artifact.
