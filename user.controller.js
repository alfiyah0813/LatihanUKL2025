import md5 from "md5";
import { PrismaClient } from "@prisma/client"; 
const prisma = new PrismaClient();

export const addUser = async (req, res) => {
  try {
    const { name, username, email, password, role  } = req.body;

    if (!name || !username || !email || !password) {
  return res.status(400).json({
    success: false,
    message: "Name, username, email, dan password harus diisi"
  });
}

    const exist = await prisma.user.findFirst({
      where: {
        OR: [
          { username },
          { email }
        ]
      }
    });

    if (exist) {
      return res.status(400).json({
        success: false,
        message: "Username atau email sudah digunakan!"
      });
    }

    const hashedPassword = md5(password);

    const newUser = await prisma.user.create({
  data: {
    name,       
    username,
    email,
    password: md5(password),
    role: role || "user"
  }
});

    res.status(201).json({
      success: true,
      message: "User berhasil ditambahkan",
      data: newUser
    });
  } catch (error) {
    console.log("Error addUser:", error);
    res.status(500).json({
      success: false,
      message: "Gagal menambahkan user"
    });
  }
};

export const editUser = async (req, res) => {
  try {
    const userId = Number(req.params.id); // id dari URL
    const { name, username, email, password, role } = req.body;

    if (!username || !email) {
      return res.status(400).json({
        success: false,
        message: "Username dan email harus diisi"
      });
    }

    const updatedUser = await prisma.user.update({
      where: { userID: userId }, // <--- sesuaikan dengan primary key di schema
      data: {
        name,
        username,
        email,
        password: password ? md5(password) : undefined,
        role
      }
    });

    res.status(200).json({
      success: true,
      message: "User berhasil diubah",
      data: updatedUser
    });
  } catch (error) {
    console.log("Error editUser:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengubah user"
    });
  }
};

export const getUserById = async (req, res) => {
  try {
    const userId = Number(req.params.id); 

    const user = await prisma.user.findUnique({
      where: { userID: userId }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan"
      });
    }

    res.status(200).json({
      success: true,
      message: "Data berhasil ditemukan",
      data: user
    });

  } catch (error) {
    console.log("Error getUserById:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data user"
    });
  }
};