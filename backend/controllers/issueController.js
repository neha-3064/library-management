const Issue = require("../models/Issue");
const Book = require("../models/Book");

// POST /issue - Issue a book to a student
exports.issueBook = async (req, res) => {
  try {
    const { studentName, studentId, bookId, issueDate } = req.body;

    if (!studentName || !studentId || !bookId || !issueDate) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    if (book.available <= 0) {
      return res.status(400).json({ message: "No copies of this book are currently available" });
    }

    // Reduce available quantity
    book.available -= 1;
    await book.save();

    const issue = new Issue({
      studentName,
      studentId,
      book: book._id,
      bookTitle: book.title,
      issueDate,
      status: "Issued",
    });

    const savedIssue = await issue.save();
    res.status(201).json({ message: "Book issued successfully", issue: savedIssue });
  } catch (error) {
    res.status(500).json({ message: "Failed to issue book", error: error.message });
  }
};

// GET /issue - View all issued books (optionally filter by status)
exports.getIssues = async (req, res) => {
  try {
    const { status } = req.query;
    const query = status ? { status } : {};
    const issues = await Issue.find(query).populate("book", "title author").sort({ createdAt: -1 });
    res.json(issues);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch issue records", error: error.message });
  }
};

// PUT /return/:id - Return a book
exports.returnBook = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({ message: "Issue record not found" });
    }

    if (issue.status === "Returned") {
      return res.status(400).json({ message: "This book has already been returned" });
    }

    issue.status = "Returned";
    issue.returnDate = new Date();
    await issue.save();

    // Increase available quantity on the book
    const book = await Book.findById(issue.book);
    if (book) {
      book.available += 1;
      await book.save();
    }

    res.json({ message: "Book returned successfully", issue });
  } catch (error) {
    res.status(500).json({ message: "Failed to return book", error: error.message });
  }
};