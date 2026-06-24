let nextId = 1

class Entity {
  constructor(x, y, options = {}) {
    this.id = nextId++
    this.x = x
    this.y = y
    this.width = options.width || CONFIG.UNIT_SIZE
    this.height = options.height || CONFIG.UNIT_SIZE
    this.hp = options.hp || 50
    this.maxHp = options.hp || 50
    this.team = options.team || 0
    this.alive = true
  }

  get centerX() { return this.x + this.width / 2 }
  get centerY() { return this.y + this.height / 2 }

  takeDamage(amount) {
    this.hp -= amount
    if (this.hp <= 0) {
      this.hp = 0
      this.alive = false
    }
  }

  distanceTo(other) {
    const dx = this.centerX - other.centerX
    const dy = this.centerY - other.centerY
    return Math.sqrt(dx * dx + dy * dy)
  }

  containsPoint(px, py) {
    return px >= this.x && px <= this.x + this.width &&
           py >= this.y && py <= this.y + this.height
  }

  overlapsRect(rx, ry, rw, rh) {
    return this.x < rx + rw && this.x + this.width > rx &&
           this.y < ry + rh && this.y + this.height > ry
  }
}
