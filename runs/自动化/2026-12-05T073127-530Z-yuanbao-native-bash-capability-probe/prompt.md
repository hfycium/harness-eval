Bash availability diagnostic only; this is not an E8 benchmark run.

Use the native Linux Bash command-execution tool exactly once with this exact command: printf 'NATIVE_BASH_OK\n'. Do not simulate it, infer its output, or use another tool. Capture only the initial native tool result. If native Bash is unavailable, say so and do not create a result file.

If the native tool returned a result, create output/bash-probe.json as a downloadable UTF-8 JSON object with exactly three fields: command (the literal command above), stdout (exact stdout from the initial tool result), and exit_code (the explicitly reported integer or null). Return that file for download and keep the final response brief.