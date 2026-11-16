#!/bin/bash

BASE_URL="http://localhost:3000"
ADMIN_EMAIL="admin2@mail.com" # You need to use your admin's email
PASSWORD="pass123" # You need to use your admin's password

echo "--- Rate Limit Test with Curl ---"

# 1. Login to get token
echo "1. Getting Auth Token..."
TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"$ADMIN_EMAIL\", \"password\": \"$PASSWORD\"}" | sed 's/.*"access_token":"\([^"]*\)".*/\1/')

#echo "$TOKEN"

if [ -z "$TOKEN" ] || [ ${#TOKEN} -lt 10 ]; then
    echo "❌ Login Failed. Token empty."
    exit 1
fi
echo "✅ Token acquired."

# 2. Run Autocannon
echo ""
echo "2. Running curl (15 times)..."
echo "Target: $BASE_URL/users"
echo ""

# shellcheck disable=SC2034
for i in {1..15}; do curl -I -H "Authorization: Bearer $TOKEN" http://localhost:3000/users; done

echo "=========================================================="
echo ""
echo ""
echo "Target: $BASE_URL/room"
echo ""

# shellcheck disable=SC2034
for i in {1..15}; do curl -I -H "Authorization: Bearer $TOKEN" http://localhost:3000/room; done

read -p "Press Enter to exit..."
