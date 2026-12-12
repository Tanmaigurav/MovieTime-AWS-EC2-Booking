MOVIETIME - AWS EC2 MOVIE TICKET BOOKING PROJECT
================================================

PROJECT CONTENTS
----------------
- home.html: Main movie booking website (served automatically at /).
- server.js: Node.js and Express application and booking API.
- public/posters/: Ten local movie poster images.
- data/movies.json: Movie details and prices.
- data/seed-movies.json: Initial movie data.
- data/bookings.json: Saved booking records.
- .env.example: Example environment configuration.
- EC2_URL.txt: Website, health-check, and API URL templates for EC2.
- package.json and package-lock.json: Node.js dependencies.

BOOKING FLOW
------------
1. Open the website and select a movie.
2. Enter your name, email address, mobile number, and ticket quantity.
3. Select Confirm Booking.
4. The server validates the details and saves the booking in data/bookings.json.
5. The server attempts to publish a booking notification to the configured Amazon SNS topic.
6. Confirmed SNS subscribers can receive the notification.

IMPORTANT: SNS notifications require AWS configuration. Extracting the ZIP alone does not enable SNS.

1. CREATE AN SNS TOPIC
----------------------
1. Sign in to the AWS Management Console.
2. Open Amazon SNS > Topics > Create topic.
3. Select Standard and create a topic, for example MovieTimeBookingNotifications.
4. Copy the topic ARN.
5. Open the topic and create a subscription.
6. For email notifications, select Email and enter your email address.
7. Open the confirmation email and select Confirm subscription.

SMS delivery depends on AWS account settings, region availability, and SMS spending limits.

2. ATTACH AN IAM ROLE TO EC2
----------------------------
Attach an IAM role to the EC2 instance. Give that role permission to publish to your SNS topic.
Replace the example ARN with your actual topic ARN.

IAM policy example:
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "sns:Publish",
      "Resource": "arn:aws:sns:ap-south-1:YOUR_ACCOUNT_ID:MovieTimeBookingNotifications"
    }
  ]
}

Do not place AWS access keys or secret keys in the application or in the .env file. Use the EC2 IAM role.

3. LAUNCH AND CONFIGURE THE EC2 INSTANCE
----------------------------------------
1. Launch an EC2 instance with a supported Node.js version (Node.js 18 or later recommended).
2. Attach the IAM role described above.
3. In the EC2 security group, allow inbound TCP traffic on port 3000 from your intended client IP range.
4. Connect to the instance using SSH.
5. Install Node.js and npm if they are not already installed.
6. Upload this ZIP file to the instance and extract it.

Example commands (Amazon Linux):

sudo dnf install -y unzip
unzip MovieTime_AWS_Important_Files.zip
cd aws_movie_booking

If unzip is not installed, install it using the package manager available on your Linux distribution.

4. INSTALL AND START THE APPLICATION
-------------------------------------
From inside the aws_movie_booking directory, run:

npm install
cp .env.example .env
nano .env

Set the values in .env. Example:

PORT=3000
AWS_REGION=ap-south-1
SNS_TOPIC_ARN=arn:aws:sns:ap-south-1:YOUR_ACCOUNT_ID:MovieTimeBookingNotifications

Save the file and start the application:

npm start

Keep the process running while testing. For a production deployment, use a process manager such as systemd or PM2.

5. TEST THE WEBSITE
-------------------
Open this address in a browser:

http://44.195.84.243:3000

The EC2 Public IPv4 address provided for this project is 44.195.84.243. The URLs below are configured with that address. If the instance public IP changes, update the URLs in README.txt and EC2_URL.txt. See EC2_URL.txt for the complete URL list.

Useful checks:
- Website: http://44.195.84.243:3000
- Health check: http://44.195.84.243:3000/api/health
- Movie list API: http://44.195.84.243:3000/api/movies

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
