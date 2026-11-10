// server.js starts the server
import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';
const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        await connectDB(); // wait for db connection before starting the server
        // Start the server after successful DB connection
        app.listen(PORT, () => {
            console.log(`Server is running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error.message);
        process.exit(1); // 1 indicates failure, 0 indicates success
    }
};
startServer();