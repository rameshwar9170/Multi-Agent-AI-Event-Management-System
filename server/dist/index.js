"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const routes_js_1 = require("./routes.js");
const db_js_1 = require("./db.js");
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3001;
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Initialize SQLite DB on startup
(0, db_js_1.getDb)();
app.use('/api', routes_js_1.router);
// Serve static frontend in production if dist exists
const distPath = path_1.default.join(process.cwd(), 'dist');
if (fs_1.default.existsSync(distPath)) {
    app.use(express_1.default.static(distPath));
    app.get('*', (_req, res) => {
        res.sendFile(path_1.default.join(distPath, 'index.html'));
    });
}
app.listen(PORT, () => {
    console.log(`NEXUS API Server running on http://localhost:${PORT}`);
});
