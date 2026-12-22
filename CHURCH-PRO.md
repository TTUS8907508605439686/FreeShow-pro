# FreeShow Church Pro

FreeShow Church Pro is a church production workspace built on FreeShow. It retains the original FreeShow presentation editor, libraries, project playlists, Bible search, media, templates, timers, stage layouts and output configuration. FreeShow remains available under the included GPL-3.0 license.

## Operator workflow

1. Open a service project or create an editable show using **Church starters** in the left sidebar. Worship, sermon, announcement and speaker introduction starters can be edited and reused.
2. Select a slide in the center to prepare it in **Preview**. Select **Take live** to send it through the normal FreeShow output and slide-action workflow. Preview mode does not execute slide actions.
3. Turn off **Preview mode** for the original one-click live behavior. Existing FreeShow keyboard shortcuts continue to control live output.
4. Use **Clear slide**, **Background off**, or **Blackout** for the active audience outputs. **Restore output** removes blackout and reveals the current output content. Stage outputs are excluded from blackout.
5. Configure audience, stage and stream outputs in FreeShow’s display settings. Use the template and media drawers for reusable styles and backgrounds. The speaker starter uses a lower-third layout that can be customized for a stream output.

The preview resolves slide and inherited media backgrounds. Actions that change overlays, timers, audio or other live state run when the slide is taken. A lower third needs a suitable transparent or composited stream output configured in FreeShow.

## Windows x64 build

Use Node.js 22 and the Windows native build prerequisites required by FreeShow’s dependencies, including Python and Visual Studio C++ build tools when prebuilt binaries are unavailable.

```powershell
npm ci
npm run test:unit
npm run build:church-installer
```

The unsigned NSIS installer is written to `dist/`. The **Church Pro Windows installer** GitHub Actions workflow also builds an x64 installer on the `church-pro` branch and uploads it as a workflow artifact.
