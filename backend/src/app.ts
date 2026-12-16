import cors from 'cors'
import express from 'express'
import { config } from './config'
import { requireAuth } from './middleware/auth'
import { errorHandler, notFound } from './middleware/errors'
import { healthRouter } from './routes/health'
import { summaryRouter } from './routes/summary'
import { transactionsRouter } from './routes/transactions'

export function createApp() {
  const app = express()
  app.use(cors({ origin: config.corsOrigin }))
  app.use(express.json())

  app.use('/api', healthRouter)
  app.use('/api/summary', requireAuth, summaryRouter)
  app.use('/api/transactions', requireAuth, transactionsRouter)

  app.use(notFound)
  app.use(errorHandler)
  return app
}