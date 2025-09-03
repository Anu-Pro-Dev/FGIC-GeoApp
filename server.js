const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const cors = require('cors');

const dev = process.env.NODE_ENV !== 'production';
const port = process.env.PORT || 3000;
const app = next({ dev });
const handle = app.getRequestHandler();

// CORS middleware configuration
const corsOptions = {
  origin: 'http://localhost:3000', // Allow requests from localhost:8000 (your front-end)
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.prepare().then(() => {
  createServer((req, res) => {
    // Apply CORS middleware before handling the request
    cors(corsOptions)(req, res, () => {
      // Handle Next.js dynamic pages after CORS is applied
      const parsedUrl = parse(req.url, true);
      handle(req, res, parsedUrl);
    });
  }).listen(port, (err) => {
    if (err) {
      console.error('Error starting server:', err);
      throw err;
    }
    console.log(`> Ready on http://localhost:${port}`);
  });
});
