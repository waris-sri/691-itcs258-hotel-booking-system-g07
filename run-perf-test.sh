#!/bin/bash

BASE_URL="http://localhost:3000"
ADMIN_EMAIL="admin1@mail.com" # You need to use your admin's email
PASSWORD="pass123" # You need to use your admin's password

echo "--- Performance Test with Autocannon ---"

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
echo "2. Running Autocannon (10s duration)..."
echo "Target: $BASE_URL/users"
echo ""

# Using npx to run autocannon without global install requirement
# -c 100: 100 concurrent connections
# -d 10: 10 seconds duration
npx autocannon -c 100 -d 10 -H "Authorization: Bearer $TOKEN" "$BASE_URL/users"

# 3. Run Autocannon
echo "=========================================================="
echo ""
echo ""
echo "Target: $BASE_URL/room"
echo ""

# Using npx to run autocannon without global install requirement
# -c 100: 100 concurrent connections
# -d 10: 10 seconds duration
npx autocannon -c 100 -d 10 -H "Authorization: Bearer $TOKEN" "$BASE_URL/room"

read -p "Press Enter to exit..."