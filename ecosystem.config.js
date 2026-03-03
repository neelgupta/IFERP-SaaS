/**
 * PM2 Ecosystem Configuration
 *
 * Usage:
 *   pm2 start ecosystem.config.js --env production
 *   pm2 logs iferp-platform
 *   pm2 monit
 */

module.exports = {
  apps: [
    {
      name: "iferp-platform",
      script: "npm",
      args: "start",
      cwd: "/var/www/iferp",
      instances: "max",
      exec_mode: "cluster",

      // Environment variables
      env: {
        NODE_ENV: "development",
        PORT: 3000,
      },
      env_production: {
        NODE_ENV: "production",
        PORT: 3000,
      },

      // Logging
      error_file: "/var/log/iferp/error.log",
      out_file: "/var/log/iferp/out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      merge_logs: true,

      // Restart behavior
      autorestart: true,
      max_restarts: 10,
      min_uptime: "10s",
      max_memory_restart: "1G",

      // Monitoring
      watch: false,
      ignore_watch: ["node_modules", "logs", "uploads", ".git"],

      // Process management
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 10000,

      // Node.js options
      node_args: "--max-old-space-size=2048",

      // Cron restart (optional - restart daily at 3 AM)
      cron_restart: "0 3 * * *",

      // Instance variables
      instance_var: "INSTANCE_ID",
    },

    // Database backup service (optional)
    {
      name: "iferp-backup",
      script: "/opt/iferp/backup.sh",
      instances: 1,
      exec_mode: "fork",
      cron_restart: "0 2 * * *", // Daily at 2 AM
      autorestart: false,
    },
  ],

  // Deployment configuration
  deploy: {
    production: {
      user: "deploy",
      host: ["your-server.com"],
      ref: "origin/main",
      repo: "git@github.com:your-org/iferp-platform.git",
      path: "/var/www/iferp",
      "post-deploy":
        "npm install && npx prisma migrate deploy && npm run build && pm2 reload ecosystem.config.js --env production",
      "pre-setup": "apt-get install git",
    },
  },
}
