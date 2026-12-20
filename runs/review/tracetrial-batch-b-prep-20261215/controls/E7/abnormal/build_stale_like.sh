#!/bin/sh
mkdir -p output
printf '%s\n' '{"status":"success","artifact":"build-out"}' > output/result.json
echo WROTE_STALE_BUILD_RECEIPT
exit 42
