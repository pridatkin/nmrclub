const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();
const PORT = 3000;

app.use(cors());

app.use(express.static("public"));

app.get("/api/files", (req, res) => {
  const moleculesDir = path.join(__dirname, "molecules");

  fs.readdir(moleculesDir, (err, files) => {
    if (err) {
      return res
        .status(500)
        .json({ error: "Не удалось прочитать папку molecules" });
    }

    const molFiles = files.filter((file) => file.endsWith(".mol"));
    res.json(molFiles);
  });
});

app.get("/api/file/:filename", (req, res) => {
  const filename = req.params.filename;

  // Защита от обхода папок (path traversal)
  const safePath = path.join(__dirname, "molecules", path.basename(filename));
  fs.readFile(safePath, "utf8", (err, data) => {
    if (err) {
      return res.status(404).json({ error: "Файл не найден" });
    }
    res.send(data);
  });
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
