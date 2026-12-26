#!/bin/bash
# Tugas 15 no 2: launch template + Auto Scaling group (desired 1, min 1, max 2)
set -e
export AWS_PAGER='' AWS_DEFAULT_REGION=ap-southeast-1
VPC=$(aws ec2 describe-vpcs --filters Name=is-default,Values=true --query 'Vpcs[0].VpcId' --output text)
AMI=$(aws ssm get-parameter --name /aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id --query Parameter.Value --output text)
SE=$(aws ec2 describe-security-groups --filters Name=group-name,Values=tugas15-ec2 --query 'SecurityGroups[0].GroupId' --output text)
TG=$(aws elbv2 describe-target-groups --names tugas15-tg --query 'TargetGroups[0].TargetGroupArn' --output text)
SUB=$(aws ec2 describe-subnets --filters Name=vpc-id,Values=$VPC Name=availability-zone,Values=ap-southeast-1a,ap-southeast-1b --query 'Subnets[].SubnetId' --output text | tr '\t' ',')
aws ec2 create-launch-template --launch-template-name tugas15-lt --version-description "apache2 Ubuntu 24.04" --tag-specifications 'ResourceType=launch-template,Tags=[{Key=proyek,Value=tugas-awan}]' \
 --launch-template-data "{\"ImageId\":\"$AMI\",\"InstanceType\":\"t2.micro\",\"SecurityGroupIds\":[\"$SE\"],\"UserData\":\"$(base64 -w0 user-data.sh)\",\"MetadataOptions\":{\"HttpTokens\":\"required\"},\"TagSpecifications\":[{\"ResourceType\":\"instance\",\"Tags\":[{\"Key\":\"Name\",\"Value\":\"tugas15-asg\"},{\"Key\":\"proyek\",\"Value\":\"tugas-awan\"}]}]}" --query 'LaunchTemplate.LaunchTemplateId' --output text
aws autoscaling create-auto-scaling-group --auto-scaling-group-name tugas15-asg --launch-template LaunchTemplateName=tugas15-lt,Version=1 --min-size 1 --desired-capacity 1 --max-size 2 --vpc-zone-identifier $SUB --target-group-arns $TG --health-check-type ELB --health-check-grace-period 180
echo FASE_C_OK
