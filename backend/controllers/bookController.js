const Book = require("../models/Book");

// POST /books - Add a new book
exports.addBook = async (req, res) => {
  try {
    const { title, author, category, isbn, year, quantity } = req.body;

    if (!title || !author || !category || !isbn || !year || quantity === undefined) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const existing = await Book.findOne({ isbn });
    if (existing) {
      return res.status(409).json({ message: "A book with this ISBN already exists" });
    }

    const book = new Book({
      title,
      author,
      category,
      isbn,
      year,
      quantity,
      available: quantity, // new book starts fully available
    });

    const savedBook = await book.save();
    res.status(201).json({ message: "Book added successfully", book: savedBook });
  } catch (error) {
    res.status(500).json({ message: "Failed to add book", error: error.message });
  }
};

// GET /books or /books?search=java - View all books / search
exports.getBooks = async (req, res) => {
  try {
    const { search } = req.query;
    let query = {};

    if (search) {
      const regex = new RegExp(search, "i");
      query = {
        $or: [{ title: regex }, { author: regex }, { category: regex }],
      };
    }

    const books = await Book.find(query).sort({ createdAt: -1 });
    res.json(books);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch books", error: error.message });
  }
};

// GET /books/:id - Get single book
exports.getBookById = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }
    res.json(book);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch book", error: error.message });
  }
};

// PUT /books/:id - Update book details
exports.updateBook = async (req, res) => {
  try {
    const { title, author, category, quantity } = req.body;
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    // If quantity changes, adjust available proportionally
    if (quantity !== undefined && quantity !== book.quantity) {
      const issuedCount = book.quantity - book.available;
      const newAvailable = quantity - issuedCount;

      if (newAvailable < 0) {
        return res.status(400).json({
          message: "New quantity is less than the number of books currently issued",
        });
      }
      book.available = newAvailable;
      book.quantity = quantity;
    }

    if (title !== undefined) book.title = title;
    if (author !== undefined) book.author = author;
    if (category !== undefined) book.category = category;

    const updatedBook = await book.save();
    res.json({ message: "Book updated successfully", book: updatedBook });
  } catch (error) {
    res.status(500).json({ message: "Failed to update book", error: error.message });
  }
};

// DELETE /books/:id - Delete a book
exports.deleteBook = async (req, res) => {
  try {
    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }
    res.json({ message: "Book deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete book", error: error.message });
  }
};