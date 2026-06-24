const TILE_GRASS = 0
const TILE_TREE = 1
const TILE_WATER = 2
const TILE_GOLD = 3
const TILE_STONE = 4
const TILE_PATH = 5

class GameMap {
  constructor(cols, rows) {
    this.cols = cols
    this.rows = rows
    this.tiles = new Uint8Array(cols * rows)
    this.resources = [] // for gold/stone piles
    this.generate()
  }

  generate() {
    const { cols, rows, tiles } = this

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x
        const isEdge = x < 2 || x >= cols - 2 || y < 2 || y >= rows - 2
        tiles[i] = isEdge ? TILE_WATER : TILE_GRASS
      }
    }

    this._scatter(TILE_TREE, 300, (x, y) => {
      return this.getTile(x, y) === TILE_GRASS && x > 4 && x < cols - 4 && y > 4 && y < rows - 4
    })

    const villageX = Math.floor(cols / 2)
    const villageY = Math.floor(rows / 2)

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const tx = villageX + dx
        const ty = villageY + dy
        if (tx >= 0 && tx < cols && ty >= 0 && ty < rows) {
          this.setTile(tx, ty, TILE_PATH)
        }
      }
    }

    this._scatter(TILE_GOLD, 8, (x, y) => this._isBuildable(x, y))
    this._scatter(TILE_STONE, 12, (x, y) => this._isBuildable(x, y))

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x
        if ((tiles[i] === TILE_GOLD || tiles[i] === TILE_STONE) && Math.random() < 0.3) {
          tiles[i] = TILE_GRASS
        }
      }
    }
  }

  _scatter(type, count, predicate) {
    let placed = 0
    let attempts = 0
    while (placed < count && attempts < count * 10) {
      const x = 2 + Math.floor(Math.random() * (this.cols - 4))
      const y = 2 + Math.floor(Math.random() * (this.rows - 4))
      attempts++
      if (predicate(x, y)) {
        this.setTile(x, y, type)
        if (type === TILE_GOLD || type === TILE_STONE) {
          this.resources.push({ x, y, type, amount: 500 + Math.floor(Math.random() * 500) })
        }
        placed++
      }
    }
  }

  _isBuildable(x, y) {
    if (!this.isInBounds(x, y)) return false
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!this.isInBounds(x + dx, y + dy)) return false
        if (this.getTile(x + dx, y + dy) !== TILE_GRASS) return false
      }
    }
    return true
  }

  isInBounds(x, y) {
    return x >= 0 && x < this.cols && y >= 0 && y < this.rows
  }

  getTile(x, y) {
    if (!this.isInBounds(x, y)) return TILE_WATER
    return this.tiles[y * this.cols + x]
  }

  setTile(x, y, type) {
    if (!this.isInBounds(x, y)) return
    this.tiles[y * this.cols + x] = type
  }

  isWalkable(x, y) {
    const t = this.getTile(Math.floor(x / CONFIG.TILE_SIZE), Math.floor(y / CONFIG.TILE_SIZE))
    return t !== TILE_WATER && t !== TILE_TREE
  }
}
