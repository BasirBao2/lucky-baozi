/**
 * 音效管理器 - 使用Web Audio API生成音效，无需外部文件
 */

class AudioManager {
  constructor() {
    this.context = null
    this.enabled = true
    this.volume = 0.3
    this.init()
  }

  init() {
    try {
      this.context = new (window.AudioContext || window.webkitAudioContext)()
    } catch (e) {
      console.warn('Web Audio API不支持', e)
      this.enabled = false
    }
  }

  /**
   * 播放发牌音效
   */
  playDeal() {
    if (!this.enabled) return
    
    const oscillator = this.context.createOscillator()
    const gainNode = this.context.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(this.context.destination)
    
    oscillator.frequency.setValueAtTime(800, this.context.currentTime)
    oscillator.frequency.exponentialRampToValueAtTime(400, this.context.currentTime + 0.1)
    
    gainNode.gain.setValueAtTime(this.volume * 0.3, this.context.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.1)
    
    oscillator.start(this.context.currentTime)
    oscillator.stop(this.context.currentTime + 0.1)
  }

  /**
   * 播放翻牌音效
   */
  playFlip() {
    if (!this.enabled) return
    
    const oscillator = this.context.createOscillator()
    const gainNode = this.context.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(this.context.destination)
    
    oscillator.frequency.setValueAtTime(600, this.context.currentTime)
    oscillator.frequency.exponentialRampToValueAtTime(900, this.context.currentTime + 0.05)
    
    gainNode.gain.setValueAtTime(this.volume * 0.2, this.context.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.05)
    
    oscillator.start(this.context.currentTime)
    oscillator.stop(this.context.currentTime + 0.05)
  }

  /**
   * 播放赢钱音效
   */
  playWin() {
    if (!this.enabled) return
    
    // 创建欢快的和弦音效
    const freqs = [523.25, 659.25, 783.99] // C5, E5, G5
    
    freqs.forEach((freq, index) => {
      const oscillator = this.context.createOscillator()
      const gainNode = this.context.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(this.context.destination)
      
      oscillator.frequency.setValueAtTime(freq, this.context.currentTime + index * 0.08)
      
      gainNode.gain.setValueAtTime(0, this.context.currentTime + index * 0.08)
      gainNode.gain.linearRampToValueAtTime(this.volume * 0.4, this.context.currentTime + index * 0.08 + 0.02)
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + index * 0.08 + 0.3)
      
      oscillator.start(this.context.currentTime + index * 0.08)
      oscillator.stop(this.context.currentTime + index * 0.08 + 0.3)
    })
  }

  /**
   * 播放大赢特效音效（Blackjack）
   */
  playBigWin() {
    if (!this.enabled) return
    
    // 更长的欢庆音效
    const melody = [
      { freq: 523.25, time: 0 },      // C5
      { freq: 659.25, time: 0.1 },    // E5
      { freq: 783.99, time: 0.2 },    // G5
      { freq: 1046.50, time: 0.3 },   // C6
    ]
    
    melody.forEach(note => {
      const oscillator = this.context.createOscillator()
      const gainNode = this.context.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(this.context.destination)
      
      oscillator.frequency.setValueAtTime(note.freq, this.context.currentTime + note.time)
      
      gainNode.gain.setValueAtTime(0, this.context.currentTime + note.time)
      gainNode.gain.linearRampToValueAtTime(this.volume * 0.5, this.context.currentTime + note.time + 0.02)
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + note.time + 0.4)
      
      oscillator.start(this.context.currentTime + note.time)
      oscillator.stop(this.context.currentTime + note.time + 0.4)
    })
  }

  /**
   * 播放输钱音效
   */
  playLose() {
    if (!this.enabled) return
    
    const oscillator = this.context.createOscillator()
    const gainNode = this.context.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(this.context.destination)
    
    oscillator.frequency.setValueAtTime(400, this.context.currentTime)
    oscillator.frequency.exponentialRampToValueAtTime(200, this.context.currentTime + 0.3)
    
    gainNode.gain.setValueAtTime(this.volume * 0.3, this.context.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.3)
    
    oscillator.start(this.context.currentTime)
    oscillator.stop(this.context.currentTime + 0.3)
  }

  /**
   * 播放爆牌音效
   */
  playBust() {
    if (!this.enabled) return
    
    const oscillator = this.context.createOscillator()
    const gainNode = this.context.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(this.context.destination)
    
    oscillator.type = 'sawtooth'
    oscillator.frequency.setValueAtTime(150, this.context.currentTime)
    oscillator.frequency.exponentialRampToValueAtTime(80, this.context.currentTime + 0.4)
    
    gainNode.gain.setValueAtTime(this.volume * 0.4, this.context.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.4)
    
    oscillator.start(this.context.currentTime)
    oscillator.stop(this.context.currentTime + 0.4)
  }

  /**
   * 播放点击音效
   */
  playClick() {
    if (!this.enabled) return
    
    const oscillator = this.context.createOscillator()
    const gainNode = this.context.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(this.context.destination)
    
    oscillator.frequency.setValueAtTime(1000, this.context.currentTime)
    
    gainNode.gain.setValueAtTime(this.volume * 0.2, this.context.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.05)
    
    oscillator.start(this.context.currentTime)
    oscillator.stop(this.context.currentTime + 0.05)
  }

  /**
   * 播放连胜音效
   */
  playStreak(streakCount) {
    if (!this.enabled) return
    
    // 连胜次数越多，音效越激昂
    const baseFreq = 440
    const steps = Math.min(streakCount, 8)
    
    for (let i = 0; i < steps; i++) {
      const oscillator = this.context.createOscillator()
      const gainNode = this.context.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(this.context.destination)
      
      const freq = baseFreq * Math.pow(1.2, i)
      oscillator.frequency.setValueAtTime(freq, this.context.currentTime + i * 0.05)
      
      gainNode.gain.setValueAtTime(0, this.context.currentTime + i * 0.05)
      gainNode.gain.linearRampToValueAtTime(this.volume * 0.3, this.context.currentTime + i * 0.05 + 0.01)
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + i * 0.05 + 0.15)
      
      oscillator.start(this.context.currentTime + i * 0.05)
      oscillator.stop(this.context.currentTime + i * 0.05 + 0.15)
    }
  }

  /**
   * 设置音量
   */
  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume))
  }

  /**
   * 启用/禁用音效
   */
  setEnabled(enabled) {
    this.enabled = enabled
  }

  /**
   * 恢复AudioContext（用户交互后）
   */
  resume() {
    if (this.context && this.context.state === 'suspended') {
      this.context.resume()
    }
  }
}

export default new AudioManager()
