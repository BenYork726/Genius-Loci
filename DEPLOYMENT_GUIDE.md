# Genius Loci - Deployment Guide

This guide will help you deploy your Genius Loci project to Render.com for free web access from your phone.

## 📋 Prerequisites

- GitHub account
- Render.com account (free tier)
- Claude API key from https://console.anthropic.com/

## 🚀 Deployment Steps

### Step 1: Push Code to GitHub

1. **Initialize git repository** (if not already done):
   ```bash
   cd "/Users/benraby/Desktop/General Coding"
   git init
   git add .
   git commit -m "Add Genius Loci with Claude integration"
   ```

2. **Create a new repository on GitHub**:
   - Go to https://github.com/new
   - Name it: `genius-loci`
   - Make it Public or Private (your choice)
   - Don't initialize with README (you already have files)

3. **Push to GitHub**:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/genius-loci.git
   git branch -M main
   git push -u origin main
   ```

### Step 2: Deploy to Render.com

1. **Sign up/Login to Render**: https://render.com

2. **Create a new Web Service**:
   - Click "New +" → "Web Service"
   - Connect your GitHub account
   - Select the `genius-loci` repository

3. **Configure the Web Service**:
   - **Name**: `genius-loci` (or any name you prefer)
   - **Region**: Choose closest to your location
   - **Branch**: `main`
   - **Runtime**: `Python`
   - **Build Command**: `pip install -r backend/requirements.txt`
   - **Start Command**: `cd backend && gunicorn app:app`
   - **Instance Type**: `Free`

4. **Add Environment Variables**:
   In the "Environment" section, add:

   | Key | Value |
   |-----|-------|
   | `CLAUDE_API_KEY` | Your Claude API key from console.anthropic.com |
   | `PYTHON_VERSION` | `3.11.0` |
   | `DEBUG` | `False` |
   | `MEMORY_DAYS` | `7` |

5. **Create PostgreSQL Database**:
   - In Render dashboard, click "New +" → "PostgreSQL"
   - **Name**: `genius-loci-db`
   - **Database**: `genius_loci`
   - **User**: `genius_loci_user`
   - **Instance Type**: `Free`
   - Click "Create Database"

6. **Link Database to Web Service**:
   - Go back to your Web Service settings
   - In "Environment" section, add:

   | Key | Value |
   |-----|-------|
   | `DATABASE_URL` | [Internal Database URL from PostgreSQL instance] |

   To get the Internal Database URL:
   - Go to your PostgreSQL instance page
   - Copy the "Internal Database URL" (starts with `postgresql://`)
   - Paste it as the value for `DATABASE_URL`

7. **Deploy**:
   - Click "Create Web Service"
   - Render will automatically build and deploy
   - First deployment takes 2-5 minutes

### Step 3: Get Your App URL

Once deployed, Render gives you a URL like:
```
https://genius-loci.onrender.com
```

This is your live website! You can access it from any device, including your phone.

## 📱 Accessing from Your Phone

1. Open your phone's browser (Chrome, Safari, etc.)
2. Navigate to your Render URL: `https://genius-loci.onrender.com`
3. Allow location access when prompted
4. Connect to ESP32 sensor via Bluetooth (if available)
5. Click "Speak with the Spirit" to commune!

### First Request Delay

⚠️ **Important**: On the free tier, Render spins down your service after 15 minutes of inactivity. The first request after inactivity will take 30-50 seconds to "wake up" the server. Subsequent requests will be instant.

The loading bar and "Communing with the spirit..." message will show during this time.

## 🧪 Local Development & Testing

### Option 1: Test Backend Locally (Recommended)

1. **Install Python dependencies**:
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. **Set up local environment**:
   ```bash
   cp .env.example .env
   ```

3. **Edit `.env` file**:
   ```bash
   CLAUDE_API_KEY=sk-ant-your-actual-key-here
   DATABASE_URL=postgresql://user:password@localhost:5432/genius_loci
   DEBUG=true
   ```

   **Note**: You need PostgreSQL installed locally, OR you can temporarily use Render's database URL for testing.

4. **Run Flask locally**:
   ```bash
   python app.py
   ```

   Server will run on `http://localhost:5000`

5. **Open the frontend**:
   - Open `index2.html` in your browser
   - Or use a simple HTTP server:
     ```bash
     # In the project root (not backend folder)
     python3 -m http.server 8000
     ```
   - Navigate to `http://localhost:8000/index2.html`

6. **Test the integration**:
   - Click "Speak with the Spirit"
   - Check browser console for logs
   - Spirit should respond with observations

### Option 2: Test with Deployed Backend

If you don't want to set up PostgreSQL locally, you can test the frontend locally but use the deployed backend:

1. Update `spirit.js` temporarily:
   ```javascript
   const API_BASE_URL = 'https://genius-loci.onrender.com';
   ```

2. Open `index2.html` in browser

3. Remember to revert this change before deploying (or make it conditional)

## 🔧 Troubleshooting

### Backend won't start
- Check Render logs: Go to your service → Logs tab
- Verify `CLAUDE_API_KEY` is set correctly
- Verify `DATABASE_URL` is set

### "Spirit is silent" error
- Check that backend is awake (visit `/health` endpoint)
- Check browser console for detailed errors
- Verify location permission is granted

### Database connection errors
- Make sure PostgreSQL instance is running on Render
- Verify `DATABASE_URL` is the Internal URL (not External)
- Check database logs on Render

### CORS errors (local testing)
- Make sure Flask backend is running
- CORS is enabled in `app.py` for development

### Biodiversity data not loading
- This requires geolocation permission
- GBIF API might be slow - wait 10-20 seconds
- Check browser console for errors

## 📊 Monitoring

### Check Backend Health
Visit: `https://your-app.onrender.com/health`

Should return:
```json
{
  "status": "healthy",
  "timestamp": "2025-01-15T12:00:00Z",
  "service": "genius-loci-backend"
}
```

### View Spirit Observations
You can query historical observations:
`https://your-app.onrender.com/api/history/<location_id>?days=30`

## 🔄 Updates & Redeployment

Render automatically redeploys when you push to GitHub:

```bash
# Make changes to your code
git add .
git commit -m "Update spirit personality"
git push
```

Render detects the push and redeploys automatically (takes 2-3 minutes).

## 💰 Cost Breakdown

**Render Free Tier:**
- Web Service: 750 hours/month (enough for ~25 days of 24/7 uptime)
- PostgreSQL: 100MB storage
- Spins down after 15 min inactivity

**Claude API:**
- Pay per use (Sonnet 4.5)
- Estimate: ~$0.01-0.05 per communion (depends on context size)
- Budget ~$5/month for moderate use

**Total: ~$5/month** (just for Claude API usage)

## 🌟 Next Steps

Once deployed and working:

1. **Test from phone** - Verify everything works on mobile
2. **Customize spirit personality** - Edit `claude_client.py` system prompt
3. **Adjust memory** - Change `MEMORY_DAYS` environment variable
4. **Add features**:
   - Store favorite locations
   - Share observations
   - Notification when conditions change
   - Multiple spirits for different locations

## 📞 Support

If you encounter issues:

1. Check Render logs
2. Check browser console
3. Verify environment variables are set
4. Ensure Claude API key has credits
5. Test `/health` endpoint

Happy communing with the spirits! 🌿✨
