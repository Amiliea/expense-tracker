export type Goal = {
  id: string
  title: string
  target: number
  saved: number
  deadline: string | null
  color: string | null
}

export type GoalInput = {
  title: string
  target: number
  deadline: string | null
  color: string
}