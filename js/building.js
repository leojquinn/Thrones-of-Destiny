class Building extends Entity {
  constructor(x, y, options = {}) {
    super(x, y, options)
    this.width = CONFIG.BUILDING_SIZE
    this.height = CONFIG.BUILDING_SIZE
    this.buildingType = options.buildingType || 'base'
    this.hp = options.hp || CONFIG.BASE_HP
    this.maxHp = options.hp || CONFIG.BASE_HP
    this.isBuilding = true
    this.options = options
  }

  update(dt, game) {
    // buildings can produce units, etc.
  }
}

class ResourcePile extends Entity {
  constructor(x, y, options = {}) {
    super(x, y, options)
    this.width = CONFIG.TILE_SIZE * 1.5
    this.height = CONFIG.TILE_SIZE * 1.5
    this.resourceType = options.resourceType || 'wood'
    this.amount = options.amount || 500
    this.maxAmount = this.amount
    this.isResource = true
    this.alive = true
    this.options = options
  }
}
