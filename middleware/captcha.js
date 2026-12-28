// Optional Google reCAPTCHA v2 ("I'm not a robot" tick) verification.
// Enabled automatically when RECAPTCHA_SECRET_KEY is set in .env;
// otherwise auth endpoints work normally (demo/local dev).
const verifyCaptcha = async (req, res, next) => {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) return next();

  const token = req.body?.captchaToken;
  if (typeof token !== 'string' || !token.trim()) {
    return res.status(400).json({ message: 'Please complete the captcha check' });
  }

  try {
    const params = new URLSearchParams({ secret, response: token });
    if (req.ip) params.append('remoteip', req.ip);
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      body: params
    });
    const data = await response.json();
    if (!data.success) {
      return res.status(400).json({ message: 'Captcha verification failed. Please try again.' });
    }
    return next();
  } catch (err) {
    console.error('Captcha verification error:', err.message);
    return res.status(503).json({ message: 'Could not verify captcha. Please try again.' });
  }
};

module.exports = { verifyCaptcha };
