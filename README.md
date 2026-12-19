# Dead Air

[Play Dead Air in your browser](https://dead-air.jimjam6579.chatgpt.site/)

The camera is recording. The fans are running. Every desk is empty.

Dead Air is a first-person browser game set in an endless data center. Follow the hum of server racks through fluorescent aisles, abandoned offices, and dark corridors. Some rooms hide undead technicians. If one touches you, the recording stops and the run ends.

![Dead Air title screen viewed through a VHS camcorder in a green-lit server aisle](docs/title.jpg)

## Play

Use a WebGL 2 browser and select **Enter**. Headphones help you locate server fans and flickering lights by sound.

**Light sensitivity warning** — The game includes flickering fluorescent fixtures, blinking LEDs, and VHS tracking effects.

| Action | Desktop |
| --- | --- |
| Move | W, A, S, D |
| Look | Mouse or arrow keys. Drag if mouse capture is unavailable. |
| Walk faster | Hold left Shift |
| Pause | Esc or P |
| Resume | Select Resume |
| Toggle sound | M |
| Toggle fullscreen | Fullscreen icon on the menu, where supported |

On a touchscreen, move with the left joystick, drag on the right to look, and tap the pause icon to stop. Reloading starts you at the original aisle. Progress lasts for the current session.

## Survive the encounter

The first few rooms are safe. Listen for a low rasp as you explore. Zombies approach when they have a clear path to you. Break their line of sight behind a rack or retreat through the doorway. You can outrun them.

Contact ends the game immediately. Select **Restart** to return to the opening aisle with a fresh clock and encounter history.

## Run locally

Install Node.js 22 or newer and npm. From the repository root, run

```sh
npm ci
npm test
npm run build
```

Open `dist/index.html` in your browser. The build embeds the scripts, textures, fonts, and third-party license notices in one file. You can copy that file to another machine and play offline.

If your browser restricts local files, you can serve the build with Python 3.

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Visit [localhost on port 3000](http://127.0.0.1:3000/). Rebuild and refresh after changing the source.

## Publish on GitHub Pages

1. Push the project to the repository's default branch, including `.github/workflows/pages.yml`.
2. In **Settings → Pages**, under **Build and deployment**, set **Source** to **GitHub Actions**.
3. In **Actions**, select **Publish Dead Air to GitHub Pages** and choose **Run workflow** on the default branch.
4. Open the deployment URL shown in the completed run. Run the workflow again when you want to release an update.

The [manual workflow](.github/workflows/pages.yml) installs locked dependencies, runs the maze tests, builds the game, and publishes only `dist/`. Ordinary pushes leave the live version unchanged. For other static hosts, upload the contents of `dist/` to the web root.

## How it works

- [maze.js](maze.js) builds a moving 3×3 neighborhood. Coordinates determine the room layout and exits, so backtracking recreates the same rooms. V1 uses four room types with variations.
- [game.js](game.js) handles movement, camera controls, collisions, and VHS effects.
- [creatures.js](creatures.js) builds and animates the zombies and handles room selection, pursuit, and lethal contact.
- [sound.js](sound.js) uses Web Audio to synthesize ventilation, electrical hum, server fans, drive activity, footsteps, and fluorescent buzz. Distance and camera orientation affect the mix.
- [menu.html](menu.html) contains the title screen, controls, and camcorder display.
- [build.cjs](build.cjs) bundles the game with esbuild. Edit the source files and rebuild to change the output.
- [test.js](test.js) checks 121 rooms for matching exits and verifies that the player can reach each open doorway from the room center. It also checks the safe opening, pursuit, obstructions, lethal contact, and restart.

## Credits

The game uses Three.js, Anton, and Space Mono. The opening image and texture atlas are AI-generated. The build includes the third-party license texts from the installed packages.
