# AWS deployment

An HTTPS API Gateway HTTP API serves the game and its same-origin /api endpoint. A Node.js 24 Lambda function evaluates the same Cedar policies as the local version. Each globe lives in a private Amazon S3 object. Writes use the current object ETag so two friends joining or finishing at once cannot silently overwrite each other. A conflict triggers a fresh read, another permission check and a retry.

## Deploy from an authenticated shell

The AWS account needs permission to create CloudFormation stacks, a narrowly scoped Lambda execution role, HTTP API, S3 buckets, log group and Lambda. The stack creates an internet-facing app. Requests, storage, logs and traffic can incur charges. Check the target account and set an appropriate budget. The deployment uses the configured AWS region and falls back to Mumbai (ap-south-1).

With the prepared aws-release.zip file, upload it to AWS CloudShell and run the following.

```sh
unzip aws-release.zip -d missing-piece-release
bash missing-piece-release/deploy.sh
```

Alternatively build from this repository with Node.js 24, npm, zip, curl and the AWS CLI.

```sh
npm ci
npm test
npm run package:aws
npm run test:aws
AWS_REGION=ap-south-1 npm run deploy:aws
```

The script prints the website URL and checks its homepage. Open the returned address in two separate browsers, make a two-seat room, play through the reveal, reload and delete the test globe. Use the same stack name, account and region to update. Cloud rooms are separate from local SQLite rooms. Opening the app on another browser does not restore a seat.

## Data and limits

- The package contains compiled web assets, game logic, the Cedar runtime, its policy and the Lambda handler with the S3 SDK. It excludes local rooms and credentials.
- Only share the room invitation with the intended players. Use fictional data for public demos. Anyone with the invitation can claim an available seat. The operator can read S3 data. Cedar only controls access through the app.
- To fit a six-player response, each player can submit up to 800,000 characters of combined encoded media on AWS. Shorten the clip or remove a photo if needed. The API limits sustained request rates to 30 per second with a burst of 65. This is a small-group release. A broad public launch still needs misuse monitoring, stronger identity and account recovery, and an agreed retention policy.
- A CloudFormation stack deletion disables the site. The private rooms bucket is retained for recovery and can continue to incur charges. The separate private build bucket also persists. Keep both the original endpoint and room data for future wishes. Delete rooms from the app before retiring the service if their owners request deletion.
- The AWS integration test uses an in-memory S3 stand-in. A passing local test is not proof of a live deployment.
