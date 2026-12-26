#!/bin/bash
# Tugas 11 dan 14: security group dan EC2
set -e
export AWS_PAGER='' AWS_DEFAULT_REGION=ap-southeast-1
VPC=$(aws ec2 describe-vpcs --filters Name=is-default,Values=true --query 'Vpcs[0].VpcId' --output text)
AMI=$(aws ssm get-parameter --name /aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id --query Parameter.Value --output text)
PL=$(aws ec2 describe-managed-prefix-lists --filters Name=prefix-list-name,Values=com.amazonaws.ap-southeast-1.ec2-instance-connect --query 'PrefixLists[0].PrefixListId' --output text)
sg() { # nama deskripsi port_publik
  local id; id=$(aws ec2 create-security-group --group-name $1 --description "$2" --vpc-id $VPC --tag-specifications "ResourceType=security-group,Tags=[{Key=Name,Value=$1},{Key=proyek,Value=tugas-awan}]" --query GroupId --output text)
  aws ec2 authorize-security-group-ingress --group-id $id --ip-permissions "IpProtocol=tcp,FromPort=22,ToPort=22,PrefixListIds=[{PrefixListId=$PL,Description='EC2 Instance Connect'}]" >/dev/null
  [ -n "$3" ] && aws ec2 authorize-security-group-ingress --group-id $id --ip-permissions "IpProtocol=tcp,FromPort=$3,ToPort=$3,IpRanges=[{CidrIp=0.0.0.0/0,Description='akses publik'}]" >/dev/null
  echo $id; }
ec2() { # nama sg userdata
  aws ec2 run-instances --image-id $AMI --instance-type t2.micro --security-group-ids $2 --user-data file://$3 --metadata-options HttpTokens=required \
   --block-device-mappings 'DeviceName=/dev/sda1,Ebs={VolumeSize=8,VolumeType=gp3,DeleteOnTermination=true}' \
   --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=$1},{Key=proyek,Value=tugas-awan}]" "ResourceType=volume,Tags=[{Key=proyek,Value=tugas-awan}]" --query 'Instances[0].InstanceId' --output text; }
S11=$(sg tugas11-ssh "Tugas 11 SSH" ""); SA=$(sg tugas14-apache "Tugas 14 apache" 80); SF=$(sg tugas14-frontend "Tugas 14 front-end" 80); SB=$(sg tugas14-backend "Tugas 14 back-end" 8000)
{ echo '#!/bin/bash'; echo "base64 -d > /home/ubuntu/cek-server.sh <<'B'"; base64 ../tugas11/cek-server.sh; echo B; echo 'chown ubuntu:ubuntu /home/ubuntu/cek-server.sh; chmod +x /home/ubuntu/cek-server.sh; timedatectl set-timezone Asia/Jakarta'; } > t11ud.sh
I11=$(ec2 tugas11-linux $S11 t11ud.sh); IA=$(ec2 tugas14-apache $SA apache.sh); IB=$(ec2 tugas14-backend $SB backend.sh)
aws ec2 wait instance-running --instance-ids $I11 $IA $IB
DB=$(aws ec2 describe-instances --instance-ids $IB --query 'Reservations[0].Instances[0].PublicDnsName' --output text)
sed "s/GANTI_DENGAN_PUBLIC_DNS_BACKEND/$DB/" frontend.sh > fe.sh
IF=$(ec2 tugas14-frontend $SF fe.sh)
aws ec2 wait instance-running --instance-ids $IF
aws ec2 describe-instances --filters Name=tag:proyek,Values=tugas-awan --query 'Reservations[].Instances[].[Tags[?Key==`Name`]|[0].Value,InstanceId,PublicDnsName,PrivateIpAddress,Placement.AvailabilityZone,State.Name]' --output text
echo "SG $S11 $SA $SF $SB"; echo FASE_A_OK
