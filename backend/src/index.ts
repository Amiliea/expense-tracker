import { config } from './config'
import { createApp } from './app'

createApp().listen(config.port, () => {
  console.log(`API запущен: http://localhost:${config.port}/api/health`)
})