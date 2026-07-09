# Internship Web Projects

This workspace contains a collection of small front-end web applications built with HTML, CSS, and JavaScript. Each project is self-contained and can be opened directly in a browser, with one exception: the interactive world map app uses a lightweight local server for its static assets.

## Projects

### 1. Interactive World Map
Location: [interactive_world_map](interactive_world_map)

A visual exploration app for global population data. It includes:
- A choropleth world map
- Country search and region filtering
- Zoom and reset controls
- Population details and ranking panels

Run it from the project folder:

```powershell
cd d:/internship/interactive_world_map
npm run dev
```

Then open the local URL shown in the terminal.

### 2. Sales Dashboard
Location: [sales dashboard](sales%20dashboard)

A responsive dashboard with several chart types generated from sample data using Chart.js.

Open [sales dashboard/index.html](sales%20dashboard/index.html) in a browser to view it.

### 3. Snake Game
Location: [snake-game](snake-game)

A classic Snake game built with the canvas API.

Open [snake-game/index.html](snake-game/index.html) in a browser to play.

### 4. Sudoku Puzzle Generator
Location: [sudoko](sudoko)

A Sudoku app with difficulty selection, notes mode, hints, checking, and puzzle solving features.

Open [sudoko/index.html](sudoko/index.html) in a browser to use it.

### 5. Tic Tac Toe
Location: [tictactoe](tictactoe)

A simple Tic Tac Toe game with turn tracking and restart controls.

Open [tictactoe/index.html](tictactoe/index.html) in a browser to play.

## General Usage

Most projects can be run by opening their HTML file directly in a browser. For the interactive map, a local server is recommended because it serves files more reliably.

## Tech Stack

- HTML5
- CSS3
- JavaScript (vanilla)
- Chart.js for the dashboard
- D3 and TopoJSON for the interactive world map

## Notes

- Folder names with spaces are referenced with URL encoding in the links above.
- No build step is required for these projects.
