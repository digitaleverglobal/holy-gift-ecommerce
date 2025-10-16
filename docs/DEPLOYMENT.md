# GitHub Actions Secrets Configuration

This document outlines the required secrets for the CI/CD pipeline deployment.

## Required Secrets

Configure these secrets in your GitHub repository settings under `Settings > Secrets and variables > Actions`.

### Production Environment

- `PROD_VPS_HOST` - Production server IP address or hostname
- `PROD_VPS_USER` - SSH username for production server
- `PROD_VPS_SSH_KEY` - Private SSH key for production server
- `PROD_VPS_PORT` - SSH port (usually 22)

### Staging Environment

- `STAGING_VPS_HOST` - Staging server IP address or hostname
- `STAGING_VPS_USER` - SSH username for staging server
- `STAGING_VPS_SSH_KEY` - Private SSH key for staging server
- `STAGING_VPS_PORT` - SSH port (usually 22)

### Development Environment

- `DEV_VPS_HOST` - Development server IP address or hostname
- `DEV_VPS_USER` - SSH username for development server
- `DEV_VPS_SSH_KEY` - Private SSH key for development server
- `DEV_VPS_PORT` - SSH port (usually 22)

### Optional Notifications

- `SLACK_WEBHOOK_URL` - Slack webhook URL for deployment notifications

## SSH Key Setup

1. Generate an SSH key pair on your local machine:

   ```bash
   ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/github_actions_key
   ```

2. Copy the public key to your server:

   ```bash
   ssh-copy-id -i ~/.ssh/github_actions_key.pub user@your-server.com
   ```

3. Add the private key content to the appropriate GitHub secret:
   ```bash
   cat ~/.ssh/github_actions_key
   ```

## Environment Setup

### Branch Mapping

- `main` branch → Production environment (port 3000)
- `staging` branch → Staging environment (port 3001)
- `develop` branch → Development environment (port 3002)

### Container Names

- Production: `holy-gift-prod`
- Staging: `holy-gift-staging`
- Development: `holy-gift-dev`

### Directory Structure on VPS

```
~/projects/holy-gift-ecommerce/
├── production/
├── staging/
└── development/
```

## Additional Package.json Scripts

Add these scripts to your `package.json` if they don't exist:

```json
{
  "scripts": {
    "type-check": "tsc --noEmit",
    "lint": "next lint",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  }
}
```

## Server Prerequisites

Ensure your VPS has:

- Docker installed and running
- SSH access configured
- Ports 3000-3002 open in firewall
- Sufficient disk space for Docker images

## Security Considerations

- Use separate SSH keys for each environment
- Regularly rotate SSH keys
- Monitor deployment logs
- Set up proper firewall rules
- Use non-root users where possible
- Enable fail2ban for SSH protection

## Troubleshooting

### Common Issues

1. **SSH Connection Failed**: Check SSH key format and server access
2. **Docker Permission Denied**: Ensure user is in docker group
3. **Port Already in Use**: Check if containers are already running
4. **Build Failures**: Verify package.json scripts exist

### Logs

View deployment logs in GitHub Actions tab or check container logs:

```bash
docker logs holy-gift-prod
```
