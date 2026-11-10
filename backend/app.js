// app.js creates server and configure it
import express from 'express';
const app = express();
app.use(express.json());

app.get('/', (req, res) => {
    res.send('Welcome to cashphit backend server!');
});

export default app;