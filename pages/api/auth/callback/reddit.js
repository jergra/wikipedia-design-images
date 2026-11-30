export default function handler(req, res) {
    const { code, state, error } = req.query;
  
    if (error) {
      return res.status(400).json({ error: `OAuth error: ${error}` });
    }
  
    if (!code) {
      return res.status(400).json({ error: 'No authorization code received' });
    }
  
    // Log the code for now (you'll use it to get the refresh token)
    console.log('Authorization Code:', code);
    res.status(200).json({ code, message: 'Code received, proceed to exchange for refresh token' });
  }