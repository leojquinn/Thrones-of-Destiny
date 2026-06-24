class Unit extends Entity {
  constructor(x, y, options = {}) {
    super(x, y, options)
    this.type = options.type || 'villager'
    this.speed = CONFIG.UNIT_SPEED
    this.targetX = x
    this.targetY = y
    this.targetEntity = null
    this.gatherTarget = null
    this.gatherTimer = 0
    this.carriedResources = { food: 0, wood: 0, gold: 0, stone: 0 }
    this.carryCapacity = 20
    this.state = 'idle' // idle, moving, gathering, attacking
  }

  moveTo(wx, wy) {
    this.targetX = wx - this.width / 2
    this.targetY = wy - this.height / 2
    this.targetEntity = null
    this.gatherTarget = null
    this.state = 'moving'
  }

  update(dt, map, entities) {
    if (!this.alive) return

    switch (this.state) {
      case 'moving':
        this._updateMovement(dt, map)
        break
      case 'gathering':
        this._updateGathering(dt)
        break
      case 'idle':
        break
    }
  }

  _updateMovement(dt, map) {
    const dx = this.targetX - this.x
    const dy = this.targetY - this.y
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist < 2) {
      this.x = this.targetX
      this.y = this.targetY
      this.state = 'idle'
      return
    }

    const speed = this.speed * dt
    const mx = (dx / dist) * speed
    const my = (dy / dist) * speed
    const nx = this.x + mx
    const ny = this.y + my

    const cx = nx + this.width / 2
    const cy = ny + this.height / 2
    if (map.isWalkable(cx, cy)) {
      this.x = nx
      this.y = ny
    } else if (map.isWalkable(cx, this.y + this.height / 2)) {
      this.x = nx
    } else if (map.isWalkable(this.x + this.width / 2, cy)) {
      this.y = ny
    }
  }

  startGathering(resource) {
    this.gatherTarget = resource
    this.state = 'gathering'
    this.targetEntity = null
  }

  _updateGathering(dt) {
    if (!this.gatherTarget || !this.gatherTarget.alive) {
      this.state = 'idle'
      this.gatherTarget = null
      return
    }

    const dist = this.distanceTo(this.gatherTarget)
    if (dist > CONFIG.GATHER_RANGE) {
      this.targetX = this.gatherTarget.x - this.width / 2
      this.targetY = this.gatherTarget.y - this.height / 2
      const dx = this.targetX - this.x
      const dy = this.targetY - this.y
      const d = Math.sqrt(dx * dx + dy * dy)
      if (d > 2) {
        const speed = this.speed * dt
        this.x += (dx / d) * speed
        this.y += (dy / d) * speed
      } else {
        this.x = this.targetX
        this.y = this.targetY
      }
      return
    }

    this.gatherTimer += dt
    if (this.gatherTimer >= CONFIG.GATHER_INTERVAL) {
      this.gatherTimer = 0
      const amount = Math.min(CONFIG.GATHER_AMOUNT, this.gatherTarget.amount)
      if (amount <= 0) {
        this.gatherTarget = null
        this.state = 'idle'
        return
      }
      this.gatherTarget.amount -= amount
      const resType = this.gatherTarget.options.resourceType || 'wood'
      this.carriedResources[resType] = (this.carriedResources[resType] || 0) + amount
    }
  }

  dropResources() {
    const res = { ...this.carriedResources }
    this.carriedResources = { food: 0, wood: 0, gold: 0, stone: 0 }
    return res
  }
}
