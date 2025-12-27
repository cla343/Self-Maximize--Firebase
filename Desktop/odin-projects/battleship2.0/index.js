export class Ship {
    constructor(length) {
        this.length = length;
        this.hits = 0; // Changed from null to 0
        this.sunk = false;
    }

    hit() {
        this.hits++;
        this.isSunk();
    }

    isSunk() {
        // Changed > to >= since hits should equal length to sink
        if (this.hits >= this.length) {
            this.sunk = true;
            return true;
        }
        return false;
    }
}

export class Gameboard {
    constructor() {
        this.ships = [];
        this.size = 10;
        this.board = [];

        for (let i = 0; i < 10; i++) {
            const row = [];
            for (let j = 0; j < 10; j++) { // Fixed: semicolon instead of comma
                row.push({ x: i, y: j, state: "empty", ship: null }); // Fixed: colons instead of =
            }
            this.board.push(row);
        }
    }

    placeShip(ship, startX, startY, direction = "horizontal") { // Fixed: changed position to direction
        const coords = [];

        // Fixed: changed i > to i <, and used ship.length instead of this.ships.length
        for (let i = 0; i < ship.length; i++) {
            let x = startX;
            let y = startY;

            if (direction === "horizontal") y += i;
            else x += i;

            // Fixed: bounds checking and out-of-bounds access
            if (x >= this.size || y >= this.size || x < 0 || y < 0 || this.board[x][y].ship) {
                return false;
            }
            coords.push([x, y]);
        }
        coords.forEach(([x, y]) => {
            this.board[x][y].ship = ship; // Fixed: bracket notation, not comma
        });
        this.ships.push(ship);
        return true;
    }

    receiveAttack(x, y) {
        const cell = this.board[x][y];

        if (cell.ship) {
            if (cell.state !== "empty") return { hit: false, shipSunk: false, alreadyGuessed: true };
            cell.ship.hit();
            cell.state = "hit";
            return { hit: true, shipSunk: cell.ship.sunk }; // Added return value
        } else {
            if (cell.state !== "empty") return { hit: false, shipSunk: false, alreadyGuessed: true };
            cell.state = "miss";
            return { hit: false, shipSunk: false }; // Added return value
        }
    }

    endOfGame() {
        // Fixed: removed extra parenthesis and logic
        return this.ships.length > 0 && this.ships.every(ship => ship.sunk);
    }
}

export class Player {
    constructor(name, type, board) {
        this.name = name;
        this.type = type;
        this.board = board || new Gameboard();

        this.prevHits = [];
        this.cpuGuesses = [];
        this.lastMoveWasHit = false;
        this.lastTarget = null;
        this.targetQueue = [];
    }

    huntMode() {
        if (this.type === "computer") {
            let x, y;

            do {
                x = Math.floor(Math.random() * 10); // Fixed: Math.random() before Math.floor()
                y = Math.floor(Math.random() * 10);
            } while (this.hasGuessed(x, y));

            return [x, y]; // Removed duplicate return
        }
    }

    hasGuessed(x, y) {
        return this.cpuGuesses.some(guess => guess[0] === x && guess[1] === y);
    }

    isValidCoordinate(x, y) {
        // Fixed: added ! before this.hasGuessed
        return x >= 0 && x < 10 && y >= 0 && y < 10 && !this.hasGuessed(x, y);
    }

    targetStrategy() {
        if (this.targetQueue.length > 0) {
            return this.targetQueue.shift();
        }

        // Fixed: Added check for prevHits.length > 0
        if (this.prevHits.length > 0) {
            const [hitX, hitY] = this.prevHits[this.prevHits.length - 1]; // Fixed: defined hitX, hitY

            if (this.prevHits.length >= 2) {
                const direction = this.detectDirection();
                if (direction) {
                    return this.continueInDirection(direction);
                }
            }

            const adjacents = [
                [hitX + 1, hitY],
                [hitX - 1, hitY],
                [hitX, hitY + 1],
                [hitX, hitY - 1]
            ];

            for (const [x, y] of adjacents) {
                if (this.isValidCoordinate(x, y)) {
                    this.targetQueue.push([x, y]);
                }
            }

            if (this.targetQueue.length > 0) { // Fixed: .length instead of just variable
                return this.targetQueue.shift();
            }
        }

        return this.huntMode(); // Fixed: moved inside function and added return
    }

    detectDirection() {
        if (this.prevHits.length < 2) return null; // Fixed: this.prevHits instead of this.hits.prevHits

        const [x1, y1] = this.prevHits[this.prevHits.length - 2];
        const [x2, y2] = this.prevHits[this.prevHits.length - 1];

        if (x1 === x2) return 'vertical';
        if (y1 === y2) return 'horizontal';
        return null;
    }

    continueInDirection(direction) {
        const recentHits = this.prevHits.slice(-2);
        const [x, y] = recentHits[recentHits.length - 1];

        if (direction === 'horizontal') {
            const right = [x + 1, y];
            const left = [x - 1, y];

            if (this.isValidCoordinate(right[0], right[1])) return right;
            if (this.isValidCoordinate(left[0], left[1])) return left;
        } else if (direction === "vertical") {
            const down = [x, y + 1]; // Fixed: y+1 for down
            const up = [x, y - 1];   // Fixed: y-1 for up

            if (this.isValidCoordinate(down[0], down[1])) return down;
            if (this.isValidCoordinate(up[0], up[1])) return up;
        }

        return null;
    }

    getMove() {
        if (this.type !== "computer") {
            return null;
        }

        let move;

        if (this.prevHits.length > 0) {
            move = this.targetStrategy();
        } else {
            move = this.huntMode();
        }

        if (move) {
            this.cpuGuesses.push(move);
        }
        return move;
    }

    recordMoveResult(x, y, wasHit, shipSunk) { // Fixed: typo in function name
        if (wasHit) {
            this.prevHits.push([x, y]);
            this.lastMoveWasHit = true;
        } else {
            this.lastMoveWasHit = false;
        }

        if (shipSunk) {
            this.prevHits = [];
            this.targetQueue = [];
        }
    }
}