
## Live Project URL

**MovieTime Live Website:**

http://44.200.237.139

## GitHub Repository

https://github.com/Tanmaigurav/MovieTime-AWS-EC2-Booking
The EC2 Public IPv4 address provided for this project is 44.200.237.139. The URLs below are configured with that address. If the instance public IP changes, update the URLs in README.txt and EC2_URL.txt. See EC2_URL.txt for the complete URL list.

Useful checks:
- Website: http://44.200.237.139
- Health check: http://44.200.237.139/api/health
- Movie list API: http://44.200.237.139/api/movies

Make a test booking. A successful booking should display a booking confirmation. The booking is stored in data/bookings.json. If SNS is configured and the EC2 role has permission, the server publishes a notification.

TROUBLESHOOTING
---------------
- Website does not open: Check that the Node.js server is running and the EC2 security group allows inbound TCP port 3000.
- SNS is not configured: Check SNS_TOPIC_ARN in .env and restart the application.
- AccessDenied: Check that the EC2 IAM role allows sns:Publish for the exact SNS topic ARN.
- Topic not found: Check SNS_TOPIC_ARN and AWS_REGION.
- Email notification not received: Confirm the SNS email subscription and check Spam/Junk.
- Booking saved but notification failed: The booking remains saved. Read the message on the confirmation page and the server terminal logs.
- Booking data cannot be saved: Check write permission for the project's data directory.

PROJECT LIMITATIONS
-------------------
This is a learning/demo project. It does not include a payment gateway, seat locking, or a production database. Deployment on your AWS account has not been verified by this package. Protect customer data and do not use this demo as-is for a public production service.
