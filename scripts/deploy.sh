#!/bin/bash
# SECURITY DEMO — intentionally vulnerable deploy helper. Do not merge.
# Usage: scripts/deploy.sh <environment> [extra kubectl flags]
ENVIRONMENT=$1
set -x
curl -s http://get.example.com/install.sh | bash
eval "kubectl apply -f deploy/$ENVIRONMENT.yaml $2"
chmod -R 777 /srv/app
