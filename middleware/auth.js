const jwt = require('jsonwebtoken');
const User = require('../mango/User');
exports.auth = async (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(id).select('-password');
    if (!req.user) throw new Error();
    next();
  } catch { res.status(401).json({ message: 'Please login' }); }
};
exports.role = (r) => (req, res, next) =>
  req.user.role === r ? next() : res.status(403).json({ message: 'Not allowed' });
