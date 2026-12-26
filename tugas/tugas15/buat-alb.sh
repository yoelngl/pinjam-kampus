#!/bin/bash
# Tugas 15 no 1: 4 EC2 di 2 Availability Zone + Application Load Balancer
set -e
export AWS_PAGER='' AWS_DEFAULT_REGION=ap-southeast-1
T='{Key=proyek,Value=tugas-awan}'
VPC=$(aws ec2 describe-vpcs --filters Name=is-default,Values=true --query 'Vpcs[0].VpcId' --output text)
AMI=$(aws ssm get-parameter --name /aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id --query Parameter.Value --output text)
sub() { aws ec2 describe-subnets --filters Name=vpc-id,Values=$VPC Name=availability-zone,Values=$1 --query 'Subnets[0].SubnetId' --output text; }
NA=$(sub ap-southeast-1a); NB=$(sub ap-southeast-1b)
SL=$(aws ec2 create-security-group --group-name tugas15-alb --description "ALB, HTTP dari internet" --vpc-id $VPC --tag-specifications "ResourceType=security-group,Tags=[{Key=Name,Value=tugas15-alb},$T]" --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id $SL --ip-permissions "IpProtocol=tcp,FromPort=80,ToPort=80,IpRanges=[{CidrIp=0.0.0.0/0,Description='HTTP dari internet'}]" >/dev/null
SE=$(aws ec2 create-security-group --group-name tugas15-ec2 --description "EC2, HTTP hanya dari ALB" --vpc-id $VPC --tag-specifications "ResourceType=security-group,Tags=[{Key=Name,Value=tugas15-ec2},$T]" --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id $SE --ip-permissions "IpProtocol=tcp,FromPort=80,ToPort=80,UserIdGroupPairs=[{GroupId=$SL,Description='HTTP dari ALB'}]" >/dev/null
IDS=""
n=1; for S in $NA $NA $NB $NB; do
 ID=$(aws ec2 run-instances --image-id $AMI --instance-type t2.micro --subnet-id $S --security-group-ids $SE --user-data file://user-data.sh --metadata-options HttpTokens=required --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=tugas15-web-$n},$T]" "ResourceType=volume,Tags=[$T]" --query 'Instances[0].InstanceId' --output text)
 echo "tugas15-web-$n $ID"; IDS="$IDS $ID"; n=$((n+1)); done
aws ec2 wait instance-running --instance-ids $IDS
TG=$(aws elbv2 create-target-group --name tugas15-tg --protocol HTTP --port 80 --vpc-id $VPC --health-check-path / --health-check-interval-seconds 10 --healthy-threshold-count 2 --tags Key=proyek,Value=tugas-awan --query 'TargetGroups[0].TargetGroupArn' --output text)
aws elbv2 register-targets --target-group-arn $TG --targets $(for i in $IDS; do echo Id=$i; done)
LB=$(aws elbv2 create-load-balancer --name tugas15-alb --scheme internet-facing --type application --subnets $NA $NB --security-groups $SL --tags Key=proyek,Value=tugas-awan --query 'LoadBalancers[0].LoadBalancerArn' --output text)
aws elbv2 create-listener --load-balancer-arn $LB --protocol HTTP --port 80 --default-actions Type=forward,TargetGroupArn=$TG >/dev/null
aws ec2 describe-instances --instance-ids $IDS --query 'Reservations[].Instances[].[Tags[?Key==`Name`]|[0].Value,InstanceId,PrivateIpAddress,Placement.AvailabilityZone,State.Name]' --output text | sort
echo "SG $SL $SE"; echo "TG $TG"; echo "LB $LB"; aws elbv2 describe-load-balancers --load-balancer-arns $LB --query 'LoadBalancers[0].DNSName' --output text; echo FASE_B_OK
