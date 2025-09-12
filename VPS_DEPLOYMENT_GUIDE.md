# 🚀 **VPS DEPLOYMENT GUIDE** - Communication App with Video Calling

## 📋 **DEPLOYMENT OVERVIEW**

This guide will help you deploy your **luxury communication app** with **Agora video calling** and **AI translation** on any VPS (Ubuntu 20.04/22.04 recommended).

### **App Architecture:**
- **Frontend**: React 19 PWA with luxury themes
- **Backend**: FastAPI with Agora RTC integration  
- **Database**: MongoDB
- **Features**: Video calling, real-time translation, stories, PWA support

---

## 🖥️ **1. VPS REQUIREMENTS**

### **Minimum Specifications:**
- **CPU**: 2 vCPU cores
- **RAM**: 4GB RAM
- **Storage**: 20GB SSD
- **OS**: Ubuntu 20.04 LTS or 22.04 LTS
- **Network**: 100 Mbps connection

### **Recommended Specifications:**
- **CPU**: 4 vCPU cores
- **RAM**: 8GB RAM  
- **Storage**: 40GB SSD
- **OS**: Ubuntu 22.04 LTS
- **Network**: 1 Gbps connection

### **Popular VPS Providers:**
- **DigitalOcean**: $20-40/month droplets
- **Linode**: $20-40/month instances
- **Vultr**: $20-40/month instances
- **AWS EC2**: t3.medium or t3.large
- **Google Cloud**: e2-medium or e2-standard-2

---

## 🔧 **2. SERVER INITIAL SETUP**

### **Step 1: Connect to Your VPS**
```bash
# SSH into your VPS
ssh root@YOUR_VPS_IP

# Update system packages
apt update && apt upgrade -y

# Create a non-root user (recommended)
adduser deployuser
usermod -aG sudo deployuser
su - deployuser
```

### **Step 2: Install Essential Dependencies**
```bash
# Install basic tools
sudo apt install -y curl wget git nginx certbot python3-certbot-nginx

# Install Node.js 20.x (for React frontend)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install Yarn (package manager)
npm install -g yarn

# Install Python 3.11+ (for FastAPI backend)
sudo apt install -y python3 python3-pip python3-venv

# Install PM2 (process manager)
npm install -g pm2
```

### **Step 3: Install MongoDB**
```bash
# Import MongoDB GPG key
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

# Add MongoDB repository
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# Install MongoDB
sudo apt update
sudo apt install -y mongodb-org

# Start and enable MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Verify MongoDB is running
sudo systemctl status mongod
```

---

## 📁 **3. APPLICATION DEPLOYMENT**

### **Step 1: Clone and Setup Application**
```bash
# Create application directory
sudo mkdir -p /var/www/communication-app
sudo chown deployuser:deployuser /var/www/communication-app
cd /var/www/communication-app

# Upload your application files
# Method 1: Using Git (if you have a repository)
git clone YOUR_REPOSITORY_URL .

# Method 2: Using SCP to upload files
# From your local machine:
# scp -r /path/to/your/app/* deployuser@YOUR_VPS_IP:/var/www/communication-app/

# Method 3: Create the files manually (copy the structure below)
```

### **Step 2: Backend Setup (FastAPI)**
```bash
# Navigate to backend directory
cd /var/www/communication-app/backend

# Create Python virtual environment
python3 -m venv venv
source venv/bin/activate

# Install Python dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Create production environment file
cat > .env << EOF
MONGO_URL="mongodb://localhost:27017"
DB_NAME="communication_app"
CORS_ORIGINS="https://yourdomain.com"
SECRET_KEY="$(openssl rand -hex 32)"
AGORA_APP_ID="a5b53b061e284eb69f3760317aa31405"
AGORA_APP_CERTIFICATE="c919e551e30c419eb91693388968597b"
EOF

# Test backend
python -m uvicorn server:app --host 0.0.0.0 --port 8000 --reload
# Press Ctrl+C to stop test
```

### **Step 3: Frontend Setup (React)**
```bash
# Navigate to frontend directory
cd /var/www/communication-app/frontend

# Install Node.js dependencies
yarn install

# Create production environment file
cat > .env << EOF
REACT_APP_BACKEND_URL=https://yourdomain.com
EOF

# Build production frontend
yarn build

# Test if build is successful
ls -la build/
```

---

## 🔄 **4. PROCESS MANAGEMENT WITH PM2**

### **Step 1: Create PM2 Configuration**
```bash
# Create PM2 ecosystem file
cd /var/www/communication-app
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'communication-backend',
    cwd: '/var/www/communication-app/backend',
    script: 'venv/bin/uvicorn',
    args: 'server:app --host 0.0.0.0 --port 8001',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production'
    },
    error_file: '/var/log/communication-backend-error.log',
    out_file: '/var/log/communication-backend-out.log',
    log_file: '/var/log/communication-backend.log',
    time: true
  }]
};
EOF

# Start backend with PM2
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
# Follow the instructions provided by the command above
```

### **Step 2: Verify Backend is Running**
```bash
# Check PM2 status
pm2 status

# Check backend health
curl http://localhost:8001/api/health
# Should return: {"status": "healthy"}

# View logs
pm2 logs communication-backend
```

---

## 🌐 **5. NGINX REVERSE PROXY SETUP**

### **Step 1: Configure Nginx**
```bash
# Create Nginx configuration
sudo tee /etc/nginx/sites-available/communication-app << EOF
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Frontend (React build)
    location / {
        root /var/www/communication-app/frontend/build;
        index index.html index.htm;
        try_files \$uri \$uri/ /index.html;
        
        # PWA headers
        location ~* \.(manifest|sw\.js)$ {
            add_header Cache-Control "no-cache, no-store, must-revalidate";
            add_header Pragma "no-cache";
            add_header Expires "0";
        }
        
        # Static assets caching
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        
        # Important for video calling
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # WebSocket support (for real-time features)
    location /ws {
        proxy_pass http://localhost:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;
}
EOF

# Enable the site
sudo ln -s /etc/nginx/sites-available/communication-app /etc/nginx/sites-enabled/

# Remove default site
sudo rm -f /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

### **Step 2: Setup Domain Name**
```bash
# Point your domain to your VPS IP address
# Add these DNS records:
# A record: yourdomain.com -> YOUR_VPS_IP
# A record: www.yourdomain.com -> YOUR_VPS_IP
```

---

## 🔒 **6. SSL CERTIFICATE WITH LET'S ENCRYPT**

### **Step 1: Install SSL Certificate**
```bash
# Install SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Follow the prompts and choose option 2 (redirect HTTP to HTTPS)

# Test SSL renewal
sudo certbot renew --dry-run

# Setup automatic renewal
sudo crontab -e
# Add this line:
0 12 * * * /usr/bin/certbot renew --quiet
```

### **Step 2: Verify SSL**
```bash
# Test your site
curl -I https://yourdomain.com
# Should return 200 OK with SSL headers

# Test API
curl https://yourdomain.com/api/health
# Should return: {"status": "healthy"}
```

---

## 🛡️ **7. SECURITY HARDENING**

### **Step 1: Firewall Setup**
```bash
# Enable UFW firewall
sudo ufw enable

# Allow SSH, HTTP, and HTTPS
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw allow 27017  # MongoDB (only if needed externally)

# Check firewall status
sudo ufw status
```

### **Step 2: MongoDB Security**
```bash
# Secure MongoDB
sudo nano /etc/mongod.conf

# Add/modify these lines:
security:
  authorization: enabled

net:
  bindIp: 127.0.0.1  # Only local connections

# Restart MongoDB
sudo systemctl restart mongod

# Create admin user (optional but recommended)
mongosh
use admin
db.createUser({
  user: "admin",
  pwd: "your-strong-password",
  roles: [ { role: "userAdminAnyDatabase", db: "admin" } ]
})
exit

# Update .env with MongoDB credentials if you created a user
```

### **Step 3: Additional Security**
```bash
# Install fail2ban (prevents brute force attacks)
sudo apt install fail2ban

# Configure SSH (optional but recommended)
sudo nano /etc/ssh/sshd_config
# Uncomment and set:
# PermitRootLogin no
# PasswordAuthentication no (if using SSH keys)

# Restart SSH
sudo systemctl restart ssh
```

---

## 📊 **8. MONITORING AND LOGGING**

### **Step 1: Setup Log Rotation**
```bash
# Create log rotation for PM2
sudo tee /etc/logrotate.d/pm2 << EOF
/var/log/communication-*.log {
    daily
    missingok
    rotate 7
    compress
    create 644 deployuser deployuser
    postrotate
        pm2 reloadLogs
    endscript
}
EOF
```

### **Step 2: Monitor Resources**
```bash
# Install htop for system monitoring
sudo apt install htop

# Check system resources
htop

# Monitor PM2 processes
pm2 monit

# Check disk usage
df -h

# Check memory usage
free -h
```

---

## 🚀 **9. DEPLOYMENT AUTOMATION SCRIPT**

### **Create Deployment Script**
```bash
# Create deployment script
cat > /var/www/communication-app/deploy.sh << 'EOF'
#!/bin/bash

echo "🚀 Starting deployment..."

# Pull latest changes (if using Git)
git pull origin main

# Backend deployment
echo "📦 Updating backend..."
cd /var/www/communication-app/backend
source venv/bin/activate
pip install -r requirements.txt

# Frontend deployment
echo "🎨 Building frontend..."
cd /var/www/communication-app/frontend
yarn install
yarn build

# Restart services
echo "🔄 Restarting services..."
pm2 restart communication-backend

# Clear Nginx cache
sudo nginx -s reload

echo "✅ Deployment complete!"
EOF

# Make script executable
chmod +x /var/www/communication-app/deploy.sh
```

---

## 🧪 **10. TESTING DEPLOYMENT**

### **Step 1: Health Checks**
```bash
# Test backend API
curl https://yourdomain.com/api/health

# Test frontend
curl -I https://yourdomain.com

# Test video calling token generation (requires authentication)
curl -X POST https://yourdomain.com/api/generate-agora-token \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"channelName":"test","uid":"12345","role":1,"expireTime":3600}'
```

### **Step 2: PWA Testing**
- Open https://yourdomain.com in Chrome/Edge
- Check if install prompt appears
- Test offline functionality
- Verify service worker registration in DevTools

### **Step 3: Mobile Testing**
- Test on mobile devices
- Verify responsive design
- Test PWA installation
- Test video calling features

---

## 📁 **11. FILE STRUCTURE ON VPS**

```
/var/www/communication-app/
├── backend/
│   ├── server.py
│   ├── requirements.txt
│   ├── .env
│   └── venv/
├── frontend/
│   ├── build/          # Production build
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── .env
├── ecosystem.config.js
├── deploy.sh
└── VPS_DEPLOYMENT_GUIDE.md
```

---

## 🔧 **12. TROUBLESHOOTING**

### **Common Issues:**

**Backend not starting:**
```bash
# Check logs
pm2 logs communication-backend

# Check if port is in use
sudo netstat -tlnp | grep :8001

# Check Python environment
source /var/www/communication-app/backend/venv/bin/activate
python -c "import fastapi; print('FastAPI OK')"
```

**Frontend not loading:**
```bash
# Check Nginx status
sudo systemctl status nginx

# Check Nginx error logs
sudo tail -f /var/log/nginx/error.log

# Check if build directory exists
ls -la /var/www/communication-app/frontend/build/
```

**MongoDB connection issues:**
```bash
# Check MongoDB status
sudo systemctl status mongod

# Check MongoDB logs
sudo tail -f /var/log/mongodb/mongod.log

# Test connection
mongosh
```

**Video calling not working:**
```bash
# Check Agora credentials in .env
cat /var/www/communication-app/backend/.env | grep AGORA

# Test token generation endpoint
curl -X POST https://yourdomain.com/api/generate-agora-token \
  -H "Content-Type: application/json" \
  -d '{"channelName":"test","uid":"123","role":1,"expireTime":3600}'
```

---

## 🔄 **13. UPDATES AND MAINTENANCE**

### **Regular Maintenance:**
```bash
# Weekly tasks
sudo apt update && sudo apt upgrade -y
pm2 restart all
sudo systemctl reload nginx

# Monthly tasks
sudo certbot renew
pm2 save
```

### **Application Updates:**
```bash
# Run deployment script
/var/www/communication-app/deploy.sh

# Or manually:
cd /var/www/communication-app
git pull origin main
pm2 restart communication-backend
sudo nginx -s reload
```

---

## 🎯 **14. PERFORMANCE OPTIMIZATION**

### **Backend Optimization:**
```bash
# Increase worker processes in ecosystem.config.js
instances: 4  # Adjust based on CPU cores

# Add Redis for caching (optional)
sudo apt install redis-server
sudo systemctl enable redis-server
```

### **Frontend Optimization:**
```bash
# Enable Brotli compression in Nginx
sudo apt install nginx-module-brotli

# Add to Nginx config:
# load_module modules/ngx_http_brotli_filter_module.so;
# load_module modules/ngx_http_brotli_static_module.so;
```

---

## 🎉 **DEPLOYMENT COMPLETE!**

Your **luxury communication app with video calling** is now live! 

### **Final Checklist:**
- ✅ **Backend API**: https://yourdomain.com/api/health
- ✅ **Frontend**: https://yourdomain.com
- ✅ **SSL Certificate**: Valid and auto-renewing
- ✅ **PWA Features**: Installable and working offline
- ✅ **Video Calling**: Agora integration active
- ✅ **MongoDB**: Secured and running
- ✅ **Process Management**: PM2 monitoring
- ✅ **Security**: Firewall and fail2ban active

### **Key URLs:**
- **App**: https://yourdomain.com
- **API Health**: https://yourdomain.com/api/health
- **Admin Panel**: PM2 monit dashboard

### **Key Commands:**
- **View Logs**: `pm2 logs`
- **Restart App**: `pm2 restart communication-backend`
- **Deploy Updates**: `/var/www/communication-app/deploy.sh`
- **Check Status**: `pm2 status && sudo systemctl status nginx mongod`

**🚀 Your premium communication app is now ready for users worldwide!**