#!/bin/bash
node /home/cvm-204/spreadsheetbench-openai-workstation-prep-20261208/check-env.mjs
printf 'credential-child-status=%s\n' "$?"
exit
