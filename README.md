# Snow King's Siege

A 3D snowball-fight game that runs in the browser, built with [three.js](https://threejs.org/). Battle your way through ten winter levels, knocking out guards and evil snowmen, and take on the Snow King at the top of Frostpeak Summit.

## Running the game

The game is plain HTML, CSS and JavaScript. There is no build step and nothing to install.

- **Quickest way:** open `index.html` in a modern browser.
- **Local server (recommended):** from the project folder, run

  ```sh
  python3 -m http.server 8000
  ```

  and go to <http://localhost:8000>.

## How to play

In each level, knock out the guards and then clear every snowman. You have a limited number of snowballs (6 at a time), so duck behind cover to pack more. Take too many hits and the level is over.

### Controls

| Action | Keyboard / mouse |
| --- | --- |
| Move | `W` `A` `S` `D` (or `↑` `↓`) |
| Turn | `←` `→` |
| Throw | `Ctrl` or left-click. Hold longer to throw farther |
| Duck / pack snow | `Space` |
| Aim and show the throw arc | `Enter` or right-click |
| Pause | `Esc` or `P` |

On touch screens, on-screen buttons handle moving, packing and aiming. Use the buttons in the corner of the game area to pause or go fullscreen.

### Stars

Each level awards up to three stars:

1. ★ Clear the level
2. ★ Take 1 hit or fewer
3. ★ Finish under the level's par time

On the main menu you can choose how many hits you can take (3, 5, 8 or 12).

## Levels

Each level you clear unlocks the next one.

| # | Level | What's new |
| --- | --- | --- |
| 1 | Frostwood Lane | The basics: guards first, then snowmen |
| 2 | Glassbrook Pond | Slippery ice, and no snow to pack on it |
| 3 | Whiteout Ridge | Wind pushes your throws sideways; guards rush you |
| 4 | Lanternfall Market | Guards with flashlights, plus Big Frosty (3 hits) |
| 5 | Sledhill Run | Sledders race across the lanes |
| 6 | Harbor Ice | Thin ice that breaks, and a sweeping lighthouse beam |
| 7 | Bastion Hill | Catapults lob giant snowballs at you |
| 8 | Aurora Woods | Guards see farther when the aurora flares |
| 9 | Midnight Toyworks | Conveyor belts carry you and the snowmen |
| 10 | Frostpeak Summit | The Snow King (8 hits), with wind and catapults |

Your progress, stars and best times are saved in the browser's local storage. Use **Reset progress** on the main menu to start over.

**Tip for testing:** add `?level=N` to the URL (for example `index.html?level=7`) to open the menu on that level, even if it is still locked.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Page layout, HUD and menus |
| `style.css` | Styling |
| `game.js` | All game logic, levels and audio |
| `three.min.js` | three.js library |
| `arcade.ttf` | Press Start 2P pixel font |

## Credits and licenses

- **three.js** is © three.js authors and released under the MIT License. See [THREE-LICENSE.txt](THREE-LICENSE.txt).
- **Press Start 2P** font is © The Press Start 2P Project Authors and released under the SIL Open Font License 1.1. See [FONT-LICENSE.txt](FONT-LICENSE.txt).
