# Resend Email Setup Guide

This guide will help you set up Resend for sending email notifications to hunters.

## Why Resend?

- ✅ **Modern & Developer-Friendly** - Simple API, great documentation
- ✅ **Generous Free Tier** - 100 emails/day, 3,000 emails/month
- ✅ **High Deliverability** - Built on AWS SES infrastructure
- ✅ **Easy Integration** - Just 3 steps to get started
- ✅ **React Email Support** - Can use React components for emails (optional)

## Setup Steps

### 1. Create Resend Account

1. Go to [resend.com](https://resend.com)
2. Sign up for a free account
3. Verify your email address

### 2. Add and Verify Your Domain

**Option A: Use Your Own Domain (Recommended for Production)**

1. Go to [Domains](https://resend.com/domains) in Resend dashboard
2. Click "Add Domain"
3. Enter your domain (e.g., `yourdomain.com`)
4. Add the DNS records shown to your domain provider:
   - **SPF Record** (TXT)
   - **DKIM Record** (TXT)
   - **DMARC Record** (TXT)
5. Wait for verification (usually 5-15 minutes)

**Option B: Use Resend's Test Domain (For Development)**

- You can use `onboarding@resend.dev` for testing
- Limited to sending to your own verified email addresses
- Good for development, but not for production

### 3. Get Your API Key

1. Go to [API Keys](https://resend.com/api-keys) in Resend dashboard
2. Click "Create API Key"
3. Give it a name (e.g., "Sales Manager Backend")
4. Select permissions: **Sending access**
5. Copy the API key (starts with `re_...`)

### 4. Configure Backend

1. **Install Resend package:**
   ```bash
   pip install resend
   ```

2. **Add to `.env` file:**
   ```env
   RESEND_API_KEY=re_your_api_key_here
   NOTIFICATION_FROM_EMAIL=notifications@yourdomain.com
   NOTIFICATION_FROM_NAME=Sales Manager
   ```

3. **Restart your backend server**

### 5. Test Email Sending

**Test with a lead assignment:**

```bash
# Assign a lead to a hunter via API
curl -X PUT "http://localhost:8000/api/leads/PRT-0001/assign" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "hunter_id": "HNT-001",
    "priority": "HIGH",
    "notes": "Test assignment"
  }'
```

The hunter should receive an email notification!

## Email Templates

The system sends beautifully formatted HTML emails with:

- **Gradient header** with notification title
- **Clear message** body
- **Action button** (when applicable) to view details
- **Professional footer** with sender info

### Example Email Types:

1. **Lead Assigned**
   - Subject: "New Lead Assigned: [Lead Name]"
   - Action: View Lead Details

2. **Order Approved**
   - Subject: "Order Approved: [Order ID]"
   - Action: View Order Details

3. **Order Rejected**
   - Subject: "Order Rejected: [Order ID]"
   - Includes rejection reason

## Monitoring & Logs

### Check Email Delivery

1. Go to [Logs](https://resend.com/logs) in Resend dashboard
2. See all sent emails, delivery status, and errors
3. Click on any email to see full details

### Backend Logs

The notification service logs email sending:

```
[EMAIL] Sent to hunter@example.com - ID: abc123xyz
[EMAIL] Skipped - RESEND_API_KEY not configured
[EMAIL] Failed to send to hunter@example.com: Invalid API key
```

## Troubleshooting

### Emails Not Sending

1. **Check API Key:**
   ```bash
   echo $RESEND_API_KEY
   ```
   Should start with `re_`

2. **Check Domain Verification:**
   - Go to Resend dashboard → Domains
   - Ensure status is "Verified" (green checkmark)

3. **Check User Email:**
   - Ensure hunter has valid email in database
   - Check `users` table → `email` column

4. **Check Logs:**
   - Look for `[EMAIL]` messages in backend console
   - Check Resend dashboard logs

### Emails Going to Spam

1. **Verify SPF/DKIM/DMARC records** are properly configured
2. **Use a verified domain** (not `onboarding@resend.dev`)
3. **Avoid spam trigger words** in email content
4. **Add unsubscribe link** (optional, for compliance)

### Rate Limits

**Free Tier Limits:**
- 100 emails per day
- 3,000 emails per month
- If exceeded, upgrade to paid plan ($20/month for 50k emails)

## Production Checklist

- [ ] Domain verified in Resend
- [ ] SPF, DKIM, DMARC records configured
- [ ] API key stored securely in environment variables
- [ ] Test emails sent successfully
- [ ] Monitoring set up in Resend dashboard
- [ ] Backup email service configured (optional)

## Advanced Features (Optional)

### React Email Templates

For more complex email designs:

```bash
npm install @react-email/components
```

Create email templates with React components and render them to HTML.

### Webhooks

Set up webhooks to track:
- Email delivered
- Email opened
- Email clicked
- Email bounced

Configure at: [Webhooks](https://resend.com/webhooks)

## Support

- **Resend Docs:** [resend.com/docs](https://resend.com/docs)
- **Resend Discord:** [discord.gg/resend](https://discord.gg/resend)
- **Email Support:** support@resend.com

## Cost Estimate

For a team with 10 hunters receiving ~5 notifications/day:

- **Daily:** 50 emails
- **Monthly:** ~1,500 emails
- **Cost:** FREE (under 3,000/month limit)

For larger teams, paid plans start at $20/month for 50,000 emails.
