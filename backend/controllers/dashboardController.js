const Book = require("../models/Book");
const Issue = require("../models/Issue");

// GET /dashboard - Get summary stats for the dashboard
exports.getDashboardStats = async (req, res) => {
  try {
    const totalBooks = await Book.countDocuments();

    const totalAvailableResult = await Book.aggregate([
      { $group: { _id: null, total: { $sum: "$available" } } },
    ]);
    const availableBooks = totalAvailableResult[0]?.total || 0;

    const issuedBooks = await Issue.countDocuments({ status: "Issued" });

    // Books returned specifically today
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const returnedToday = await Issue.countDocuments({
      status: "Returned",
      returnDate: { $gte: startOfToday, $lte: endOfToday },
    });

    // Unique students who have ever issued a book
    const distinctStudents = await Issue.distinct("studentId");
    const totalStudents = distinctStudents.length;

    res.json({
      totalBooks,
      availableBooks,
      issuedBooks,
      returnedToday,
      totalStudents,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch dashboard stats",
      error: error.message,
    });
  }
};