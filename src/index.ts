import { Hono } from 'hono'
import { basicAuth } from 'hono/basic-auth'

const app = new Hono()

app.get('/', (c) => {
  return c.text('Hello Hono!')
})

// Health check endpoint
app.get('/health', (c) => {
  return c.text('ok')
})

// Auth endpoint with basic auth middleware
app.use('/auth/*', basicAuth({
  username: 'admin',
  password: 'password',
}))

app.get('/auth', (c) => {
  return c.text('ok')
})

export default app
