import { Router, type Request, type Response } from 'express'
import { simulateAcousticField } from '../services/simulation.js'

const router = Router()

router.post('/', (req: Request, res: Response): void => {
  try {
    const { probe, focus, media, grid } = req.body

    if (!probe || !focus || !media || !grid) {
      res.status(400).json({
        success: false,
        error: '缺少必要参数：probe, focus, media, grid',
      })
      return
    }

    const result = simulateAcousticField({ probe, focus, media, grid })

    res.status(200).json({
      success: true,
      data: result,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知错误'
    console.error('仿真计算错误:', message)

    const statusCode = message.startsWith('参数校验失败') ? 400 : 500

    res.status(statusCode).json({
      success: false,
      error: message,
    })
  }
})

export default router
