import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export const addAttendance = async (req, res) => {
  try {
    const { userID, date, status, latitude, longitude } = req.body;

    if (!userID || !date || !status || latitude === undefined || longitude === undefined) {
      return res.status(400).json({
        success: false,
        message: "userID, date, status, latitude, dan longitude harus diisi"
      });
    }

    const userExist = await prisma.user.findUnique({
      where: { userID: Number(userID) }
    });

    if (!userExist) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan"
      });
    }

    const exist = await prisma.attendance.findFirst({
      where: {
        userID: Number(userID),
        date: new Date(date)
      }
    });

    if (exist) {
      return res.status(400).json({
        success: false,
        message: "User sudah melakukan presensi hari ini"
      });
    }

    const currentTime = new Date().toLocaleTimeString('en-GB', { hour12: false })

    const newAttendance = await prisma.attendance.create({
      data: {
        userID: Number(userID),
        date: new Date(date),
        time: currentTime,
        status,
        latitude: Number(latitude),
        longitude: Number(longitude)
      }
    });

    res.status(201).json({
      success: true,
      message: "Presensi berhasil dicatat",
      data: newAttendance
    });

  } catch (error) {
    console.log("Error addAttendance:", error)
    res.status(500).json({
      success: false,
      message: "Gagal melakukan presensi"
    });
  }
}

export const getAttendanceHistory = async (req, res) => {
  try {
    const userID = Number(req.params.user_id);

    const userExist = await prisma.user.findUnique({
      where: { userID }
    });

    if (!userExist) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan"
      });
    }

    const history = await prisma.attendance.findMany({
      where: { userID },
      orderBy: { date: 'desc' } 
    });

    res.status(200).json({
      success: true,
      message: "Riwayat presensi berhasil diambil",
      data: history
    });

  } catch (error) {
    console.log("Error getAttendanceHistory:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil riwayat presensi"
    });
  }
}

export const getMonthlySummary = async (req, res) => {
  try {
    const userID = Number(req.params.user_id);

    const userExist = await prisma.user.findUnique({
      where: { userID }
    });

    if (!userExist) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan"
      });
    }

    const attendance = await prisma.attendance.findMany({
      where: { userID },
      orderBy: { date: 'asc' }
    });

    const summary = {};

    attendance.forEach((a) => {
      const dateObj = new Date(a.date);
      const monthYear = `${dateObj.getMonth() + 1}-${dateObj.getFullYear()}`; // mm-yyyy
      if (!summary[monthYear]) summary[monthYear] = { hadir: 0, izin: 0, sakit: 0 };
      if (a.status === "Hadir") summary[monthYear].hadir += 1;
      else if (a.status === "Izin") summary[monthYear].izin += 1;
      else if (a.status === "Sakit") summary[monthYear].sakit += 1;
    });

    res.status(200).json({
      success: true,
      message: "Rekap kehadiran bulanan berhasil diambil",
      data: summary
    });

  } catch (error) {
    console.log("Error getMonthlySummary:", error)
    res.status(500).json({
      success: false,
      message: "Gagal mengambil rekap kehadiran bulanan"
    })
  }
}

export const analyzeAttendance = async (req, res) => {
  try {
    const { startDate, endDate, role } = req.body;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "startDate dan endDate harus diisi"
      });
    }

    const users = await prisma.user.findMany({
      where: role ? { role } : {}
    });

    if (!users || users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Tidak ada user yang sesuai kriteria"
      });
    }

    const analysis = [];

    for (const user of users) {
      const totalAttendance = await prisma.attendance.count({
        where: {
          userID: user.userID,
          date: {
            gte: new Date(startDate),
            lte: new Date(endDate)
          }
        }
      });

      const start = new Date(startDate)
      const end = new Date(endDate)
      const totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1

      const percentage = ((totalAttendance / totalDays) * 100).toFixed(2)

      analysis.push({
        userID: user.userID,
        name: user.name,
        role: user.role,
        totalDays,
        hadir: totalAttendance,
        percentage: Number(percentage)
      });
    }

    res.status(200).json({
      success: true,
      message: "Analisis kehadiran berhasil",
      data: analysis
    });

  } catch (error) {
    console.log("Error analyzeAttendance:", error)
    res.status(500).json({
      success: false,
      message: "Gagal melakukan analisis kehadiran"
    })
  }
}