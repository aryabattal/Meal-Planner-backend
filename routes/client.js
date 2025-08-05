const express = require('express');
const router = express.Router();
const { login, signup } = require('../handlers/client-handler');
const authenticate = require('../handlers/auth-middleware');

// POST /login
router.post('/login', login);
// POST /signup
router.post('/signup', signup);

// All routes below require authentication
router.use(authenticate);

// Example protected route (add your protected client routes here)
// router.get('/profile', (req, res) => {
//   res.json({ user: req.user });
// });

module.exports = router;
