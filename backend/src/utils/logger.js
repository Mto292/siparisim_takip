// Basic logger implementation
module.exports = {
  info: (...args) => console.log(`[INFO]`, ...args),
  warn: (...args) => console.warn(`[WARN]`, ...args),
  error: (...args) => console.error(`[ERROR]`, ...args),
  debug: (...args) => process.env.DEBUG ? console.log(`[DEBUG]`, ...args) : null,
};
