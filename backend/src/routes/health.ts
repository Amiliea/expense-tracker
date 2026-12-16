import { Router } from 'express'

export const healthRouter = Router()

healthRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'expense-tracker-api',
    time: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
  })
})