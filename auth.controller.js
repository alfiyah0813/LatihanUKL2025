import md5 from 'md5'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const secretKey = 'moklet'

// ✅ REGISTER
export const register = async (req, res) => {
    let { name, username, password, email, role } = req.body

    if (!role) role = 'user' // default role

    try {
        const existingUser = await prisma.user.findUnique({
            where: { username }
        })

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "Username already exists"
            })
        }

        const newUser = await prisma.user.create({
            data: {
                name,
                username,
                password: md5(password),
                email,
                role
            }
        })

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: newUser
        })

    } catch (err) {
        console.error(err)
        res.status(500).json({ message: err.message })
    }
}

// ✅ LOGIN
export const authenticate = async (req, res) => {
    const { username, password } = req.body

    try {
        const user = await prisma.user.findFirst({
            where: {
                username,
                password: md5(password)
            }
        })

        if (!user) {
            return res.status(401).json({
                success: false,
                logged: false,
                message: "Username or password invalid"
            })
        }

        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            secretKey,
            { expiresIn: "1d" }
        )

        res.status(200).json({
            success: true,
            logged: true,
            message: "Login success!",
            token,
            data: user
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({ message: error.message })
    }
}

// ✅ MIDDLEWARE TOKEN CHECK
export const authorize = (req, res, next) => {
    const bearer = req.headers.authorization

    if (!bearer)
        return res.status(403).json({ message: "Token missing" })

    const token = bearer.split(" ")[1]

    jwt.verify(token, secretKey, (err, decoded) => {
        if (err)
            return res.status(401).json({ message: "Invalid token" })

        req.user = decoded
        next()
    })
}