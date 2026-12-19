// Sets a password for an existing account (e.g. one created before this app
// had password auth). Usage:
//   npm run db:password -- you@example.com "your new password"
import { randomBytes, scryptSync } from 'node:crypto'

process.loadEnvFile('.env')

const { PrismaClient } = await import('@prisma/client')
const prisma = new PrismaClient()

const [rawEmail, password] = process.argv.slice(2)

if (!rawEmail || !password) {
  console.error('Usage: npm run db:password -- <email> <password>')
  process.exit(1)
}
if (password.length < 8) {
  console.error('Password must be at least 8 characters.')
  process.exit(1)
}

const email = rawEmail.trim().toLowerCase()
const salt = randomBytes(16).toString('hex')
const hash = scryptSync(password, salt, 64).toString('hex')

try {
  const user = await prisma.user.update({
    where: { email },
    data: { passwordHash: `scrypt$${salt}$${hash}` },
  })
  console.log(`Password set for ${user.email} (${user.name ?? 'no name'}).`)
} catch {
  console.error(`No account found for ${email}.`)
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
