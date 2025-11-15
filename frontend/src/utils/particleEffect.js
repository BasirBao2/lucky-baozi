/**
 * 粒子特效系统 - Canvas实现
 */

class Particle {
  constructor(x, y, type = 'coin') {
    this.x = x
    this.y = y
    this.type = type
    
    // 随机运动参数
    this.vx = (Math.random() - 0.5) * 8
    this.vy = (Math.random() - 0.5) * 8 - 5
    this.gravity = 0.3
    this.rotation = Math.random() * Math.PI * 2
    this.rotationSpeed = (Math.random() - 0.5) * 0.3
    this.size = 20 + Math.random() * 15
    this.life = 1.0
    this.decay = 0.015 + Math.random() * 0.01
    
    // 颜色
    if (type === 'coin') {
      this.color = `hsl(${45 + Math.random() * 15}, 100%, ${60 + Math.random() * 20}%)`
    } else if (type === 'star') {
      this.color = `hsl(${Math.random() * 360}, 100%, 70%)`
    }
  }

  update() {
    this.x += this.vx
    this.y += this.vy
    this.vy += this.gravity
    this.rotation += this.rotationSpeed
    this.life -= this.decay
    
    return this.life > 0
  }

  draw(ctx) {
    ctx.save()
    ctx.globalAlpha = this.life
    ctx.translate(this.x, this.y)
    ctx.rotate(this.rotation)
    
    if (this.type === 'coin') {
      // 绘制金币
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size)
      gradient.addColorStop(0, '#ffd700')
      gradient.addColorStop(0.5, '#ffed4e')
      gradient.addColorStop(1, '#d4af37')
      
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(0, 0, this.size, 0, Math.PI * 2)
      ctx.fill()
      
      // 内圈
      ctx.strokeStyle = '#aa8c2d'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(0, 0, this.size * 0.7, 0, Math.PI * 2)
      ctx.stroke()
      
      // $ 符号
      ctx.fillStyle = '#aa8c2d'
      ctx.font = `bold ${this.size}px Arial`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('$', 0, 0)
    } else if (this.type === 'star') {
      // 绘制星星
      ctx.fillStyle = this.color
      ctx.beginPath()
      for (let i = 0; i < 5; i++) {
        const angle = (i * 4 * Math.PI) / 5
        const x = Math.cos(angle) * this.size
        const y = Math.sin(angle) * this.size
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
      ctx.fill()
    }
    
    ctx.restore()
  }
}

class ParticleEffect {
  constructor() {
    this.particles = []
    this.canvas = null
    this.ctx = null
    this.animationId = null
  }

  init(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    
    // 设置画布大小
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }

  resize() {
    if (!this.canvas) return
    
    this.canvas.width = this.canvas.offsetWidth
    this.canvas.height = this.canvas.offsetHeight
  }

  /**
   * 创建金币爆炸特效
   */
  createCoinBurst(x, y, count = 30) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, 'coin'))
    }
    this.startAnimation()
  }

  /**
   * 创建星星爆炸特效
   */
  createStarBurst(x, y, count = 20) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, 'star'))
    }
    this.startAnimation()
  }

  /**
   * 创建胜利特效
   */
  createWinEffect(x, y) {
    this.createCoinBurst(x, y, 40)
    this.createStarBurst(x, y, 25)
  }

  /**
   * 创建大赢特效（Blackjack）
   */
  createBigWinEffect(x, y) {
    this.createCoinBurst(x, y, 60)
    this.createStarBurst(x, y, 40)
    
    // 延迟再来一波
    setTimeout(() => {
      this.createCoinBurst(x, y, 30)
    }, 200)
  }

  startAnimation() {
    if (this.animationId) return
    
    const animate = () => {
      if (!this.ctx || !this.canvas) return
      
      // 清空画布
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
      
      // 更新和绘制粒子
      this.particles = this.particles.filter(particle => {
        const alive = particle.update()
        if (alive) particle.draw(this.ctx)
        return alive
      })
      
      // 如果还有粒子，继续动画
      if (this.particles.length > 0) {
        this.animationId = requestAnimationFrame(animate)
      } else {
        this.animationId = null
      }
    }
    
    animate()
  }

  clear() {
    this.particles = []
    if (this.animationId) {
      cancelAnimationFrame(this.animationId)
      this.animationId = null
    }
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    }
  }

  destroy() {
    this.clear()
    if (this.canvas) {
      window.removeEventListener('resize', () => this.resize())
    }
  }
}

export default ParticleEffect
