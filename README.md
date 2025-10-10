<table style="border-collapse:collapse;border:0;margin:0;padding:0;" cellpadding="0" cellspacing="0">
<tr>
<td valign="middle" style="border:0;padding:0;vertical-align:middle;"><img src="src/assets/logo.png" width="64" alt="Project Logo" style="display:block;border:0;outline:none;"/></td>
<td valign="middle" style="border:0;padding:0 0 0 10px;vertical-align:middle;"><h1 style="margin:0;padding:0;border:0;text-decoration:none;">Snake Game</h1></td>
</tr>
</table>

### A modern implementation of the classic Snake game using vanilla JavaScript with ES6 modules, featuring a clean architecture and automated build system.

## Features

- **Modern JavaScript**: ES6 classes, arrow functions, and modules
- **Clean Architecture**: Separated concerns (Game, Snake, Renderer)
- **Automated Build**: Gulp-based build system with minification
- **Live Reload**: BrowserSync for instant feedback during development
- **Responsive Design**: Adapts to different screen sizes
- **Progressive Difficulty**: Speed increases as you score
- **Intuitive Controls**: Keyboard controls with pause/resume functionality

## Project Structure

```
snake_game/
├── src/                    # Source files
│   ├── css/               # Stylesheets
│   │   └── style.css
│   ├── js/                # JavaScript modules
│   │   ├── Game.js        # Main game logic
│   │   ├── Snake.js       # Snake class
│   │   ├── Renderer.js    # Rendering engine
│   │   └── main.js        # Entry point
│   └── index.html         # HTML template
├── dist/                  # Built files (generated)
├── gulpfile.js           # Build configuration
├── Makefile              # Build commands
└── package.json          # Dependencies

```

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm

### Installation

1. Clone the repository:
```bash
git clone https://github.com/jonathanbrenman/snake-game.git
cd snake-game
```

2. Install dependencies:
```bash
make install
# or
npm install
```

If you are running installs in an environment where package lifecycle scripts may start services (for example CI or a workspace with project scripts), install dependencies without running package scripts:

```bash
npm install --ignore-scripts
```

### Development

Start the development server with live reload:
```bash
make serve
# or
npm run serve
```

The game will be available at `http://localhost:3000`

### Testing

Run the unit tests with Jest. The project uses a development `serve` script which may start a server; to run tests directly use npx:

```bash
npx jest --coverage --runInBand
```

This produces a coverage report under `coverage/` and prints a table in the terminal. Use `--runInBand` when running in CI or when debugging tests locally to avoid parallel runner issues.

Audio (SFX)
------------

This version includes lightweight sound effects:

- A short "peep" when the snake eats food.
- A descending buzzer on game over.

Implementation notes:

- Sounds are implemented with the WebAudio API inside `src/js/Game.js` and are created lazily (the AudioContext is initialized on first play) to comply with browser autoplay/gesture policies.
- In some browsers the first audio playback must follow a user gesture (tap/click/keydown). If you don't hear audio immediately, interact with the page (press Enter or tap) and try again.
- The code degrades gracefully in environments without WebAudio (for example during unit tests or on platforms that block audio) — audio failures are ignored so gameplay is unaffected.

Disable audio during testing or CI:

- The tests included in this repository mock `AudioContext` where needed. If you want to disable audio manually in a browser build, you can modify `src/js/Game.js` or patch `prepareEatSound()`/`prepareGameOverSound()` to no-op, or open the devtools console and set `window.AudioContext = undefined` before loading the page (advanced).

### Build

Build the project for production:
```bash
make build
# or
npm run build
```

### Available Commands

- `make` or `make all` - Install dependencies and build
- `make install` - Install project dependencies
- `make build` - Build the project (minify and optimize)
- `make watch` - Watch for changes and rebuild
- `make serve` - Start development server with live reload
- `make clean` - Remove build artifacts and dependencies
- `make help` - Show available commands

## Controls

- **Arrow Keys**: Move the snake (Up, Down, Left, Right)
- **Space**: Pause/Resume game
- **Enter**: Start/Restart game
- **Start Button**: Begin or restart the game

Notes: The Start button was removed in recent versions — use Enter to start or restart. On mobile, tap to start/pause and swipe to change direction.

## Architecture

The project follows a modular architecture with clear separation of concerns:

- **Snake.js**: Handles snake movement, growth, and collision detection
- **Renderer.js**: Manages all canvas drawing operations
- **Game.js**: Coordinates game state, scoring, and game loop
- **main.js**: Entry point that initializes the game

### Key Design Decisions

1. **ES6 Modules**: Better code organization and dependency management
2. **Class-based Architecture**: Encapsulation and reusability
3. **Arrow Functions**: Consistent `this` binding and cleaner syntax
4. **Separation of Concerns**: Each class has a single responsibility
5. **Build System**: Automated minification and optimization

## Game Rules

1. Control the snake to eat food (yellow, round)
2. Each food eaten increases your score and the snake's length
3. Speed increases every 5 points
4. Game ends if the snake hits the wall or itself
5. Try to achieve the highest score possible!

## Browser Compatibility

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

Note: ES6 modules require a modern browser or build step.

## Linters

This project includes configuration files for JavaScript, CSS and HTML linters. The npm scripts provided run the linters (they require devDependencies to be installed):

- `npm run lint:js` — run ESLint
- `npm run lint:css` — run Stylelint
- `npm run lint:html` — run HTMLHint
- `npm run lint` — run all linters

If you need to install dependencies without triggering package lifecycle scripts, use `npm install --ignore-scripts` as noted above. After installing, run the linting scripts from the project root. You can optionally add `--fix` flags to the linters when supported to auto-fix problems (for example: `npm run lint:js -- --fix`).

## Deployment / CI

This repository includes a GitHub Actions workflow that builds the project and deploys the `dist/` directory to GitHub Pages.

- Workflow file: `.github/workflows/gh-pages.yml`
- Trigger: push to the `main` branch or manual dispatch from Actions tab

What the workflow does:

- Checks out the repository
- Sets up Node.js (18)
- Installs dependencies with `npm ci`
- Runs `npm run build` (this uses the project's Gulp-based build and outputs into `dist/`)
- Uploads the build output as an artifact and deploys it to the `gh-pages` branch using the official Pages deploy action

How to enable GitHub Pages for this repo:

1. Go to your repository Settings → Pages.
2. Under "Build and deployment", select "GitHub Actions".
3. Make sure the `gh-pages` branch is allowed as the deployment source.
4. After the first successful run of the workflow the Pages site will be published.

Notes:

- The workflow uses the repository's `GITHUB_TOKEN` (automatically provided in Actions) to push the deployment branch. No extra secrets are required for basic Pages deployment.
- If you prefer to publish to a custom domain, add the domain in the Pages settings and include a CNAME file in `src/assets` (it will be copied to `dist/assets` by the build).


## License

MIT