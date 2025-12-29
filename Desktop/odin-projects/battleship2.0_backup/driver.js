import { Gameboard, Player, Ship } from "./index.js";

//Global State
selectedShip = null;
selectedDirection = "horizontal";
isPlacingShip = false;
gameStarted = false;

const requiredShips = [
    {length: 5, placed: false, name: "Carrier", ship: null},
    {length: 4, placed: false, name: "Battleship", ship: null},
    {length: 3, placed: false, name: "Cruisor", ship: null},
    {length: 3, placed: false, name: "Submarine", ship: null},
    {length: 2, placed: false, name: "Destroyer", ship: null}
]

//Message System
function showMessage(text, type = "info"){
    const msgEl = document.querySelector("#message");
    if(!msgEl){
        const newMsg = document.createElement('div');
        newMsg.id = "#message";
        newMsg.className.add = `message ${type}`;
        newMsg.textContent = text;
        document.body.appendChild(newMsg);
        setTimeout(() => newMsg.remove(), 3000);
        return;
    }

    msgEl.className.add = `message ${type}`;
    msgEl.textContent = text;
    msgEl.display = block;
    setTimeout(() => {msgEl.computedStyleMap.display = "none"}, 3000);
}

//Board rendering
function renderBoard(board, container, title, showShips = false){
    container.innerHTML = "";

    const heading = document.createElement("h2");
    heading.textContent = "title";
    heading.style.textAlign = "center";
    container.appendChild(heading);

    board.board.forEach((row, x) => {
        const rowEl =  document.createElement('div');
        rowEl.classList.add = ("row");

        row.forEach((cell, y) => {
            const cellEl = document.createElement('div');
            cellEl.classList.add = ('cell');
            cellEl.dataset.x = x;
            cellEl.dataset.y = y;

            if (cell.state === "hit") cellEl.classList.add("hit");
            if (cell.state === "miss") cellEl.classList.add("miss");

            if (showShips && cell.ship) {
                cellEl.classList.add("ship-cell");
                cellEl.dataset.shipId = getShipId(cell.ship);
            }

            rowEl.appendChild(cellEl);
        });

        container.appendChild(rowEl);
    });

}

//Ship ID Helper
function getShipId(ship){
    for(let i = 0; i < requiredShips.length; i++){
        if(requiredShips[i].ship === ship) {
            return i;
        }
    }
    return -1;
}

//update ship status UI
function updateShipStatus(){
    const statusEl = document.querySelector("#ship-status");
    if (!statusEl) return;
    
    statusEl.innerHTML = "<h3>Ships to place</h3>";
    const remaining = requiredShips.filter(s => !s.placed);

    if(remaining.length === 0){
        statusEl.innerHTML += "<p style = 'color: #4CAF50;'>All ships are placed! Click Start Game.</p>";
    } else {
        remaining.forEach(s => {
            statusEl.innerHTML += `<p>• ${s.name} (${s.length} cells)</p>`;
        });
    }
}

//Remove Ship From Board
function removeShipFromBoard(board, ship){
    board.board.forEach(row => {
        row.forEach(cell => {
            if(cell.ship === ship) {
                cell.ship = null;
                cell.state = "empty";
            }
        });
    });
}

//Placement Preview
function placementPreview(x, y, length, direction, board){
    document.querySelectorAll(".cell.preview.valid, .cell.preview.invalid").forEach(el => {
        el.classList.remove("preview.valid", "preview.invalid");
    });

    let isValid = true;
    const cells = [];

    for (let i = 0; i < length; i++){
        const checkX = direction === "horizontal" ? x : x + i;
        const checkY = direction === "horizontal" ? y + i : y;

        if(checkX >= board.size || checkY >= board.size) {
            isValid = false;
            break;
        }

        const cell = board.board[checkX][checkY];
        if(cell.ship){
            isValid = false;
        }

        cells.push([checkX, checkY]);
    }

    cells.forEach(([cellX, cellY]) => {
        const cellEl = document.querySelector(`#player-board .cell[data-x="${cellX}"][data-y="${cellY}"]`);
        if (cellEl) {
            cellEl.classList.add(isValid ? "preview-valid" : "preview-invalid");
        }
    });
    return isValid;
}

//Player Attack Handling
function handlePlayerClick(board, cellEl, playerBoard, computerBoard){
if (!gameStarted) {
    showMessage('Place all ships and click Start Game first!', "warning");
}

const x = Number(cellEl.dataset.x);
const y = Number(cellEl.dataset.y);
const cell = board.board[x][y];

if(cell.state !== "empty") return;

board.receiveAttack(x, y);
renderBoard(board, document.querySelector('#computer-board'), 'Computer Board');

if(cell.state === "hit"){
    showMessage("You hit a ship!", "success");
    if(cell.ship.isSunk()){
        showMessage("You sunk a ship!", "success");
    }
} else {
    showMessage("You missed!", "info");
}

if(board.endOfGame()){
    showMessage("GAME OVER! You win!", "success");
    gameStarted = false;
    return;
}

setTimeout(() => {
    computerMove(computerBoard, playerBoard);
}, 800);
}

function addCellListeners(board, playerBoard, computerBoard){
    const container = document.querySelector("#computer-board");

    container.addEventListener("click", e => {
        if(!e.target.classList.contains("cell")) return;
        handlePlayerClick(board, e.target, playerBoard, computerBoard);
    });
}

//Computer Move

function computerMove(playerBoard, computerBoard){
    let x, y, cell;

do {
    [x, y] = computerBoard.getMove();
    cell = playerBoard.board[x][y];
} while (cell.state !== "empty");

playerBoard.receiveAttack(x, y);
renderBoard(playerBoard, document.querySelector("#player-board"), "Player Board", true);

if(cell.state === "hit"){
    showMessage("Computer hit your ship!", "danger");
    if(cell.ship.isSunk()){
        showMessage("Computer sunk your ship!", "danger");
    } 
}
else {
    showMessage("Computer missed!", "info");
}

if(playerBoard.endOfGame()){
    showMessage("GAME OVER! Computer wins!", "danger");
    gameStarted = false;
}
}

//Random computer ship placement

function placeRandomShip(board){
    const ships = [5, 4, 3, 3, 2];

    ships.forEach(length => {
        let placed = false;
        while(!placed){
            const x = Math.random(Math.floor()*10);
            const y = Math.random(Math.floor()*10);
            const dir = Math.random() < 0.5 ? "horizontal" : "vertical";
            placed = board.placeShip(new Ship(length), x, y, dir);
    }
});
}

//Ship palette set up
document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".ship").forEach(shipEl => {
        shipEl.addEventListener("click", () => {
            if(isPlacingShip || gameStarted) return;

            selectedShip = {
                el: shipEl,
                length: Number(shipEl.dataset,length),
                originalParent: shipEl.parentElement
            };

            selectedDirection = "horizontal";
            isPlacingShip = true;

            //Remove from parent to avoid inhereted tranforms/positions
            const clone = shipEl.cloneNode(true);
            selectedShip.el = clone;
            selectedShip.originalEl = shipEl;

            //Hide original
            shipEl.style.visability = "hidden";

            //style the clone with minimal interference
            clone.style.css = `
            position: fixed;
            opacity: 0.5;
            z-index: 10000;
            pointer-events: none;
            margin: 0;
            padding: 15px 20px;
            display: flex;
            align-items: center;
            gap: 12px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            font-weight: 600;
            font-size: 1em;
            border: 2px solid rgba(255, 255, 255, 0.2);
            border-radius: 12px;
            cursor: grabbing;
            user-select: none;
            box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2);
            `;

            document.body.appendChild(clone);

            showMessage(`Placing ${shipEl.dataset.name}. Click to rotate, double-click to place. ESC to cancel`, 'info');
        });
    });
});

//Ship follows cursor