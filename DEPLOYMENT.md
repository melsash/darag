# DaraGame Quiz Platform - Deployment Guide

## Prerequisites

1. **Supabase Account**: Create an account at [supabase.com](https://supabase.com)
2. **Supabase CLI**: Install the Supabase CLI
3. **Node.js**: Version 18 or higher
4. **Git**: For version control

## Setup Instructions

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note down your project URL and API keys
3. Wait for the project to be fully provisioned

### 2. Install Supabase CLI

```bash
# Install via npm
npm install -g supabase

# Or install via other methods
# See: https://supabase.com/docs/guides/cli/getting-started
```

### 3. Initialize Supabase Project

```bash
# Navigate to your project directory
cd "DaraGame Quiz Platform"

# Initialize Supabase in your project
supabase init

# Link to your remote project
supabase link --project-ref YOUR_PROJECT_REF
```

### 4. Set Up Environment Variables

Create a `.env.local` file in your project root:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Optional: Custom domain
VITE_API_BASE_URL=https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-cada28c1
```

### 5. Deploy Edge Functions

```bash
# Deploy all functions
supabase functions deploy

# Or deploy specific function
supabase functions deploy make-server-cada28c1
```

### 6. Set Up Database Schema

Run the following SQL in your Supabase SQL editor:

```sql
-- Create KV store table
CREATE TABLE IF NOT EXISTS kv_store_cada28c1 (
  key TEXT NOT NULL PRIMARY KEY,
  value JSONB NOT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_kv_store_key ON kv_store_cada28c1(key);
CREATE INDEX IF NOT EXISTS idx_kv_store_value ON kv_store_cada28c1 USING GIN(value);

-- Enable Row Level Security
ALTER TABLE kv_store_cada28c1 ENABLE ROW LEVEL SECURITY;

-- Create policy for service role access
CREATE POLICY "Service role can access all data" ON kv_store_cada28c1
  FOR ALL USING (auth.role() = 'service_role');
```

### 7. Set Up Storage Bucket

```sql
-- Create storage bucket for quiz images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'make-cada28c1-quiz-images',
  'make-cada28c1-quiz-images',
  false,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
);

-- Create storage policy
CREATE POLICY "Authenticated users can upload images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'make-cada28c1-quiz-images' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "Anyone can view images" ON storage.objects
  FOR SELECT USING (bucket_id = 'make-cada28c1-quiz-images');
```

### 8. Configure CORS

In your Supabase dashboard:
1. Go to Settings > API
2. Add your frontend domain to the CORS origins
3. Example: `http://localhost:3000,https://yourdomain.com`

### 9. Deploy Frontend

#### Option A: Vercel (Recommended)

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Deploy:
```bash
vercel --prod
```

3. Set environment variables in Vercel dashboard

#### Option B: Netlify

1. Install Netlify CLI:
```bash
npm install -g netlify-cli
```

2. Build and deploy:
```bash
npm run build
netlify deploy --prod --dir=dist
```

3. Set environment variables in Netlify dashboard

#### Option C: Manual Deployment

1. Build the project:
```bash
npm run build
```

2. Upload the `dist` folder to your web server
3. Configure your web server to serve the files
4. Set up environment variables

## Environment Configuration

### Development

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_API_BASE_URL=https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-cada28c1
```

### Production

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_API_BASE_URL=https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-cada28c1
```

## Testing Deployment

### 1. Test API Endpoints

```bash
# Test health check
curl https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-cada28c1/health

# Test main endpoint
curl https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-cada28c1/
```

### 2. Test WebSocket Connection

```javascript
// Test WebSocket connection
const ws = new WebSocket('wss://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-cada28c1/ws');

ws.onopen = () => {
  console.log('WebSocket connected');
  ws.send(JSON.stringify({ type: 'ping' }));
};

ws.onmessage = (event) => {
  console.log('Message received:', JSON.parse(event.data));
};
```

### 3. Test Frontend

1. Open your deployed frontend URL
2. Try creating an account
3. Create a quiz
4. Start a game session
5. Test real-time features

## Monitoring and Maintenance

### 1. Supabase Dashboard

- Monitor function logs
- Check database performance
- Review storage usage
- Monitor authentication

### 2. Logs

```bash
# View function logs
supabase functions logs make-server-cada28c1

# View real-time logs
supabase functions logs make-server-cada28c1 --follow
```

### 3. Database Maintenance

```sql
-- Clean up old notifications (older than 30 days)
DELETE FROM kv_store_cada28c1 
WHERE key LIKE 'notification:%' 
AND value->>'createdAt' < NOW() - INTERVAL '30 days';

-- Clean up old analytics events (older than 90 days)
DELETE FROM kv_store_cada28c1 
WHERE key LIKE 'analytics:%' 
AND value->>'timestamp' < NOW() - INTERVAL '90 days';
```

## Troubleshooting

### Common Issues

1. **CORS Errors**
   - Check CORS configuration in Supabase
   - Verify frontend URL is in allowed origins

2. **Authentication Issues**
   - Verify API keys are correct
   - Check if user is properly authenticated

3. **WebSocket Connection Issues**
   - Check if WebSocket is supported by your hosting provider
   - Verify WebSocket URL is correct

4. **Function Deployment Issues**
   - Check function logs for errors
   - Verify all dependencies are included
   - Check environment variables

### Debug Mode

Enable debug mode in your frontend:

```javascript
// In your main.tsx or App.tsx
localStorage.setItem('debug', 'true');
```

### Performance Optimization

1. **Database Indexing**
   - Add indexes for frequently queried fields
   - Monitor query performance

2. **Caching**
   - Implement client-side caching
   - Use Supabase caching features

3. **Image Optimization**
   - Compress images before upload
   - Use appropriate image formats

## Security Considerations

1. **API Keys**
   - Never expose service role key in frontend
   - Use environment variables for all secrets

2. **Authentication**
   - Implement proper user authentication
   - Use Row Level Security policies

3. **Input Validation**
   - Validate all user inputs
   - Sanitize data before storage

4. **Rate Limiting**
   - Implement rate limiting for API calls
   - Monitor for abuse patterns

## Scaling

### Horizontal Scaling

- Supabase Edge Functions auto-scale
- Database can be scaled up as needed
- CDN for static assets

### Vertical Scaling

- Upgrade Supabase plan for more resources
- Optimize database queries
- Implement caching strategies

## Backup and Recovery

1. **Database Backups**
   - Supabase provides automatic backups
   - Configure backup retention policy

2. **Code Backups**
   - Use Git for version control
   - Tag releases for easy rollback

3. **Disaster Recovery**
   - Document recovery procedures
   - Test backup restoration

## Support

For deployment issues:

1. Check Supabase documentation
2. Review function logs
3. Test with minimal configuration
4. Contact Supabase support if needed

## Updates and Maintenance

### Regular Updates

1. **Dependencies**
   - Keep Supabase CLI updated
   - Update function dependencies

2. **Security Patches**
   - Apply security updates promptly
   - Monitor for vulnerabilities

3. **Feature Updates**
   - Deploy new features carefully
   - Test in staging environment first

### Monitoring

- Set up alerts for critical errors
- Monitor performance metrics
- Track user engagement
- Monitor resource usage