#!/usr/bin/env bash
# Deploy only the packaged code. No database, browser profiles or credentials are bundled.
set -euo pipefail
cd "$(dirname "$0")"
if [[ ! -f game.zip ]]; then cd ../.build; fi
test -s game.zip
export AWS_PAGER=""
region=${AWS_REGION:-${AWS_DEFAULT_REGION:-ap-south-1}}
stack=${STACK_NAME:-missing-piece}
account=$(aws sts get-caller-identity --query Account --output text --region "$region")
bucket="missing-piece-builds-$account-$region"
if ! aws s3api head-bucket --bucket "$bucket" --expected-bucket-owner "$account" --region "$region" 2>/dev/null; then
 aws s3 mb "s3://$bucket" --region "$region"
 aws s3api put-public-access-block --bucket "$bucket" --region "$region" --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
fi
key="$stack/$(date -u +%Y%m%dT%H%M%SZ)-$RANDOM.zip"
aws s3 cp game.zip "s3://$bucket/$key" --region "$region" --only-show-errors
aws cloudformation deploy --template-file stack.yaml --stack-name "$stack" --capabilities CAPABILITY_IAM --parameter-overrides BundleBucket="$bucket" BundleKey="$key" --region "$region" --no-fail-on-empty-changeset
site=$(aws cloudformation describe-stacks --region "$region" --stack-name "$stack" --query 'Stacks[0].Outputs[?OutputKey==`Website`].OutputValue' --output text)
echo "$site"
curl --retry 5 --retry-all-errors -fsS "$site/" | grep -q 'The Missing Piece'
echo 'HTTPS home page verified.'
